// VERSI PERTEMUAN 4: baru 1 index, agar transaction_id tidak bisa kembar.
// Index lainnya ditambahkan di Pertemuan 5.
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { initDatabase } from "../db/init.js";
import { Transaction } from "../db/models/transaction.js";

const indexes = [
  [{ transaction_id: 1 }, { unique: true, name: "transaction_id_unique" }],
];

await initDatabase();
for (const [keys, options] of indexes) {
  const start = Date.now();
  await Transaction.collection.createIndex(keys, options);
  console.log(`index ${options.name} siap (${Date.now() - start} ms)`);
}
await mongoose.disconnect();
