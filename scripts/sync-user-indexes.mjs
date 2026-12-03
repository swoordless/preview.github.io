/**
 * Google OAuth user index migration.
 *
 * A Google account is identified by its stable provider id (`sub`), not by
 * email. The unique sparse index on (oauthProvider, oauthProviderId) is what
 * stops one Google identity from becoming two accounts when its email changes.
 * Mongoose creates indexes implicitly, but relying on that is fragile in
 * serverless builds, so this script makes the index explicit and refuses to
 * touch conflicting data.
 *
 *   npm run db:indexes:users       # uses .env.local
 *   MONGODB_URI=... node scripts/sync-user-indexes.mjs
 */

import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

const INDEX_NAME = "oauthProvider_1_oauthProviderId_1";
const INDEX_KEYS = { oauthProvider: 1, oauthProviderId: 1 };
const INDEX_OPTIONS = { name: INDEX_NAME, unique: true, sparse: true };

const connection = await mongoose.createConnection(uri).asPromise();
const users = connection.db.collection("users");

try {
  const indexes = await users.indexes();
  const existing = indexes.find((index) => index.name === INDEX_NAME);

  console.log(`users: ${await users.countDocuments()}`);
  console.log(`${INDEX_NAME}: ${existing ? JSON.stringify(existing) : "missing"}`);

  const duplicates = await users
    .aggregate([
      {
        $match: {
          oauthProvider: { $type: "string" },
          oauthProviderId: { $type: "string" },
        },
      },
      {
        $group: {
          _id: { provider: "$oauthProvider", id: "$oauthProviderId" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();

  if (duplicates.length > 0) {
    throw new Error(
      `Refusing to sync ${INDEX_NAME}: ${duplicates.length} duplicate Google identity value(s).`,
    );
  }

  if (!existing) {
    await users.createIndex(INDEX_KEYS, INDEX_OPTIONS);
    console.log(`${INDEX_NAME} created as unique + sparse.`);
  } else if (existing.unique && existing.sparse) {
    console.log(`Nothing to migrate: ${INDEX_NAME} is already unique and sparse.`);
  } else {
    await users.dropIndex(INDEX_NAME);
    await users.createIndex(INDEX_KEYS, INDEX_OPTIONS);
    console.log(`${INDEX_NAME} recreated as unique + sparse.`);
  }

  console.log(
    "users indexes:",
    (await users.indexes()).map((index) => index.name).join(", "),
  );
} finally {
  await connection.close();
}
