/**
 * Post-build patch for `.open-next/worker.js`.
 *
 * `@opennextjs/cloudflare` copies its worker template verbatim on every build,
 * and that template lazy-imports the server bundle inside the fetch handler:
 *
 *     const { handler } = await import("./server-functions/default/handler.mjs");
 *
 * The consequence: the FIRST request owns the evaluation of `handler.mjs`,
 * including mongoose's module-scope connection starter in
 * `src/lib/db/mongoose.ts`. workerd ties promise continuations and timers to
 * the request that created them — when request #1 ends, the pooled MongoDB
 * connection and its 2s reconnect interval are cancelled with it. Sequential
 * traffic limps along (the connection is already up), but under concurrent
 * load the shared starter dies mid-flight and every waiter exhausts its 20s
 * budget with "Database connection is not available."
 *
 * This patch evaluates `handler.mjs` at isolate scope instead, AFTER seeding
 * `process.env` from the build-time Next env file:
 *
 * - `populateProcessEnv()` (OpenNext's init) only runs on the first request,
 *   which is too late: `mongoose.ts` reads `process.env.MONGODB_URI` at module
 *   scope, so an unseeded isolate-scope evaluation would never connect.
 * - `next-env.mjs` carries the same `.env.*` values OpenNext itself inlines
 *   (including `.env.local`), so seeding with `??=` reproduces the state the
 *   first request would have produced. `populateProcessEnv()` still runs
 *   afterwards and overwrites with platform bindings, exactly as before.
 *
 * The connection promise and reconnect interval are then created while the
 * isolate loads, where no request owns them — which is what the doc comment in
 * `mongoose.ts` already requires.
 *
 * The patch then goes further and AWAITS the connection plus pre-opens the
 * whole pool (mongoose `maxPoolSize`, reported as `poolSize` on the global
 * cache) before the first request exists. workerd ties sockets to the context
 * that created them: a socket opened while request #1 runs belongs to request
 * #1 and fails with "Cannot perform I/O on behalf of a different request" the
 * moment any later request writes to it, which is exactly the burst failure
 * this avoids.
 *
 * Run automatically by `npm run cf:build`. `opennextjs-cloudflare deploy` does
 * NOT rebuild, so the patched output survives deploys. The script is
 * idempotent and fails loudly if the upstream template changes shape, so a
 * future adapter upgrade can never silently reintroduce the lazy import.
 *
 * NOTE: run `npm run cf:build` (not a bare `opennextjs-cloudflare build`)
 * before starting `wrangler dev` or deploying.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const workerPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  ".open-next",
  "worker.js",
);
const MARKER = "FOLDREN_ISOLATE_INIT";
const HANDLER_SPECIFIER = '"./server-functions/default/handler.mjs"';
const EXPORT_ANCHOR = "export default {";

if (!fs.existsSync(workerPath)) {
  console.error(
    `[patch-cf-worker] ${workerPath} not found — run \`opennextjs-cloudflare build\` first.`,
  );
  process.exit(1);
}

const source = fs.readFileSync(workerPath, "utf8");

if (source.includes(MARKER)) {
  console.log("[patch-cf-worker] already patched, nothing to do.");
  process.exit(0);
}

// The template must contain exactly one reference to the server bundle: the
// lazy import inside fetch. Zero means upstream renamed/moved it; two means it
// is now also loaded statically somewhere (which would evaluate mongoose
// before our env seeding). Either way, refuse to patch blind.
const specifierCount = source.split(HANDLER_SPECIFIER).length - 1;
if (specifierCount !== 1) {
  console.error(
    `[patch-cf-worker] expected exactly 1 occurrence of ${HANDLER_SPECIFIER} ` +
      `in the worker template, found ${specifierCount}. ` +
      "The @opennextjs/cloudflare worker template has changed — review " +
      "node_modules/@opennextjs/cloudflare/dist/cli/templates/worker.js and " +
      "update this patch before building.",
  );
  process.exit(1);
}

if (!source.includes(`await import(${HANDLER_SPECIFIER})`)) {
  console.error(
    "[patch-cf-worker] the server bundle is no longer lazy-imported with " +
      `\`await import(${HANDLER_SPECIFIER})\` — the worker template has ` +
      "changed; review it and update this patch.",
  );
  process.exit(1);
}

const exportCount = source.split(EXPORT_ANCHOR).length - 1;
if (exportCount !== 1) {
  console.error(
    `[patch-cf-worker] expected exactly 1 occurrence of \`${EXPORT_ANCHOR}\`, ` +
      `found ${exportCount} — cannot locate a safe insertion point.`,
  );
  process.exit(1);
}

const block = `// <${MARKER}>
// Evaluate the server bundle while the isolate loads, not inside the first
// request. Seeded from the build-time env file first because mongoose reads
// process.env.MONGODB_URI at module scope and OpenNext only populates
// process.env on the first request. See scripts/patch-cf-worker.mjs.
// @ts-expect-error: Will be resolved by wrangler build
import { production as foldrenBuildEnv } from "./cloudflare/next-env.mjs";
import process from "node:process";
for (const foldrenKey in foldrenBuildEnv) {
    process.env[foldrenKey] ??= foldrenBuildEnv[foldrenKey];
}
await import(${HANDLER_SPECIFIER});
// Await the connection mongoose.ts started at module scope, then pre-open its
// entire pool (size reported as poolSize on the cache). workerd ties sockets
// and promise continuations to the context that created them: sockets opened
// later belong to whichever request was running and break every request after
// it ("Cannot perform I/O on behalf of a different request"). Doing all of
// this before the first request exists is what makes pooling legal here.
// NOTE: the app bundle is webpack-split, so importing handler.mjs does NOT
// evaluate the mongoose chunk — it stays in a lazily-required module until the
// first request touches a route that imports it. The cache is therefore usually
// absent here. Throwing at isolate scope made every deploy fail validation
// (error 10021), so this is a warning: the isolate still boots, and the
// connection is started by mongoose.ts whenever the chunk does evaluate.
const foldrenCache = globalThis.mongooseCache;
if (process.env.MONGODB_URI && !foldrenCache) {
    console.warn(
        "[foldren] isolate-init pre-warm skipped: the mongoose chunk is still " +
            "lazy in the webpack bundle, so the pool will be opened by the first " +
            "request that needs the database.",
    );
}
if (foldrenCache && foldrenCache.promise) {
    try {
        await foldrenCache.promise;
    } catch (foldrenConnectError) {
        console.error(
            "[foldren] isolate-init MongoDB connect failed:",
            foldrenConnectError,
        );
    }
}
const foldrenDb =
    foldrenCache && foldrenCache.conn
        ? foldrenCache.conn.connection.db
        : undefined;
if (foldrenDb) {
    const foldrenPoolSize = foldrenCache.poolSize || 1;
    await Promise.all(
        Array.from({ length: foldrenPoolSize }, () =>
            foldrenDb.admin().command({ ping: 1 }),
        ),
    );
}
// </${MARKER}>
`;

const patched = source.replace(EXPORT_ANCHOR, `${block}${EXPORT_ANCHOR}`);
fs.writeFileSync(workerPath, patched);
console.log(
  `[patch-cf-worker] patched ${workerPath} — handler.mjs now loads at isolate scope.`,
);
