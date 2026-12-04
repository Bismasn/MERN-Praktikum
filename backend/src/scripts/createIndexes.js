// VERSI PERTEMUAN 4: baru 1 index, agar transaction_id tidak bisa kembar.
// Index lainnya ditambahkan di Pertemuan 5.
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { initDatabase } from "../db/init.js";
import { Transaction } from "../db/models/transaction.js";

const indexes = [
  // Unik: tidak boleh ada dua transaksi dengan ID sama
  [{ transaction_id: 1 }, { unique: true, name: "transaction_id_unique" }],
  // { field, _id }: _id sebagai "pemecah seri" agar urutan stabil saat nilai field sama
  [{ customer_id: 1, _id: 1 }, { name: "customer_id_sort" }],
  [{ customer_name: 1, _id: 1 }, { name: "customer_name_sort" }],
  [{ amount: 1, _id: 1 }, { name: "amount_sort" }],
  [{ category: 1, _id: 1 }, { name: "category_sort" }],
  [{ date: 1, _id: 1 }, { name: "date_sort" }],
  // Index gabungan untuk kombinasi filter kategori + rentang amount/tanggal
  [{ category: 1, amount: 1, _id: 1 }, { name: "category_amount" }],
  [{ category: 1, date: 1, _id: 1 }, { name: "category_date" }],
];

await initDatabase();
for (const [keys, options] of indexes) {
  const start = Date.now();
  await Transaction.collection.createIndex(keys, options);
  console.log(`index ${options.name} siap (${Date.now() - start} ms)`);
}
await mongoose.disconnect();
