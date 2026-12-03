import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Sockets the isolate must own before the first request exists. workerd ties
 * every socket and promise continuation to the context that created it, so a
 * socket opened during a request belongs to that request and fails as soon as
 * a different request uses it ("Cannot perform I/O on behalf of a different
 * request"). `scripts/patch-cf-worker.mjs` therefore awaits the module-scope
 * connection during isolate init and pre-opens exactly `poolSize` sockets
 * there; the pool must never grow afterwards (`maxPoolSize` below), so the
 * patch reads this number from the cache rather than hardcoding it.
 */
const POOL_SIZE = 5;

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  poolSize: number;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
  poolSize: POOL_SIZE,
};
cached.poolSize = POOL_SIZE;

global.mongooseCache = cached;

const CONNECT_OPTIONS = {
  bufferCommands: false,
  // Bound the wait: mongoose defaults to 30s, which races workerd's ~30s
  // watchdog and surfaces as "code had hung". A cold connect measures ~10s,
  // so 20s clears that with margin while still failing first.
  serverSelectionTimeoutMS: 20_000,
  connectTimeoutMS: 20_000,
  // The pool is complete and idle before request #1 (the isolate-init patch
  // awaits the connection and pre-opens POOL_SIZE sockets). Any socket created
  // later would be owned by whichever request was running at the time.
  maxPoolSize: POOL_SIZE,
  // Never recycle an idle socket: its replacement would be created inside a
  // request context and inherit the same cross-request fate.
  maxIdleTimeMS: 0,
} as const;

/**
 * Starts a connection and parks the promise on the module-level cache.
 *
 * This must never be called from inside a request handler. workerd ties every
 * I/O object to the request that created it; once that request ends, its
 * continuations are dropped, so later callers awaiting the same cached promise
 * hang until the runtime cancels them ("Promise will never complete."). The
 * connection is therefore always started while the isolate is loading, where no
 * request owns it, and restarted from a module-scope timer for the same reason.
 *
 * `scripts/patch-cf-worker.mjs` goes one step further: it awaits
 * `global.mongooseCache.promise` during isolate init so the sockets themselves
 * are created before any request exists, then pre-opens the rest of the pool.
 */
function startConnection(): Promise<typeof mongoose> {
  // The module can be evaluated several times per process (one per bundle
  // entry during `next build`); never start a second concurrent connect on
  // the shared mongoose instance, which would clobber `cached.promise`.
  if (cached.promise) return cached.promise;
  if (cached.conn && mongoose.connection.readyState === 1) {
    return Promise.resolve(cached.conn);
  }

  const promise = mongoose
    .connect(MONGODB_URI!, CONNECT_OPTIONS)
    .then(
      (conn) => {
        cached.conn = conn;
        cached.promise = null;
        return conn;
      },
      (error) => {
        cached.promise = null;
        throw error;
      },
    );

  cached.promise = promise;
  // The starter is fire-and-forget, so swallow the rejection here; callers that
  // await `cached.promise` still observe it.
  promise.catch(() => undefined);

  return promise;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

if (MONGODB_URI && !cached.promise) {
  startConnection();

  // Reconnect from the isolate's own context, not from whichever request first
  // notices the socket died.
  const timer = setInterval(() => {
    if (mongoose.connection.readyState === 1 || cached.promise) return;
    cached.conn = null;
    startConnection();
  }, 2_000);

  // Never hold a Node build process open (workerd has no `unref`).
  if (typeof (timer as { unref?: () => void }).unref === "function") {
    (timer as { unref: () => void }).unref();
  }
}

export async function connectToDatabase() {
  // workerd can drop the socket between requests, so a cached handle may point
  // at a dead connection; reconnect instead of returning it forever.
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // Wait for the module-scope starter (or the reconnect timer) to produce a
  // connection. `cached.promise` is cleared the instant it settles, so re-check
  // the connection itself on every pass — otherwise a connect that completes
  // while we sleep leaves us waiting on a promise that no longer exists.
  // Matches the 20s connect budget above.
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (cached.conn && mongoose.connection.readyState === 1) {
      return cached.conn;
    }
    if (cached.promise) {
      return cached.promise;
    }
    await delay(100);
  }

  throw new Error("Database connection is not available.");
}

export function isDatabaseConfigured() {
  return Boolean(process.env.MONGODB_URI);
}
