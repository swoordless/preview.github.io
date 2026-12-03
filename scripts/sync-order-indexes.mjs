/**
 * Payment-provider index migration.
 *
 * Orders used to be PayPal-only, so `paypalOrderId` was a required, unique
 * field. Orders paid by Stripe have no PayPal id, which means the field has to
 * become optional and its index sparse — otherwise the second card order fails
 * with a duplicate-key error on `null`.
 *
 * Mongoose will not change an index that already exists, so this script does it
 * explicitly. It refuses to run when it would lose data.
 *
 *   npm run db:indexes            # uses .env.local
 *   MONGODB_URI=... node scripts/sync-order-indexes.mjs
 */

import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

const connection = await mongoose.createConnection(uri).asPromise();
const orders = connection.db.collection("orders");

try {
  const indexes = await orders.indexes();
  const paypalIndex = indexes.find((index) => index.name === "paypalOrderId_1");
  const orderCount = await orders.countDocuments();

  console.log(`orders: ${orderCount}`);
  console.log(
    `paypalOrderId_1: ${paypalIndex ? JSON.stringify(paypalIndex) : "missing"}`,
  );

  if (!paypalIndex) {
    console.log("Nothing to migrate: the index does not exist yet.");
  } else if (paypalIndex.unique && paypalIndex.sparse) {
    console.log("Nothing to migrate: the index is already unique and sparse.");
  } else {
    const duplicates = await orders
      .aggregate([
        { $match: { paypalOrderId: { $type: "string" } } },
        { $group: { _id: "$paypalOrderId", count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
      ])
      .toArray();

    if (duplicates.length > 0) {
      throw new Error(
        `Refusing to drop the index: ${duplicates.length} duplicated paypalOrderId value(s).`,
      );
    }

    await orders.dropIndex("paypalOrderId_1");
    await orders.createIndex(
      { paypalOrderId: 1 },
      { name: "paypalOrderId_1", unique: true, sparse: true },
    );
    console.log("paypalOrderId_1 recreated as unique + sparse.");
  }

  await orders.createIndex(
    { stripePaymentIntentId: 1 },
    { name: "stripePaymentIntentId_1", unique: true, sparse: true },
  );
  await orders.createIndex(
    { paymentReference: 1 },
    { name: "paymentReference_1", sparse: true },
  );

  console.log(
    "orders indexes:",
    (await orders.indexes()).map((index) => index.name).join(", "),
  );
} finally {
  await connection.close();
}
