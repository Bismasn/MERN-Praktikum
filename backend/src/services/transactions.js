import { Transaction } from "../db/models/transaction.js";
// VERSI PERTEMUAN 4: daftar transaksi masih sederhana (20 data terbaru).
// Search, filter, sorting, dan pagination ditambahkan di Pertemuan 5.
export async function listTransactions() {
  const start = Date.now();
  const data = await Transaction.find().sort({ _id: -1 }).limit(20).lean();
  const total = await Transaction.estimatedDocumentCount();
  return { data, total, tookMs: Date.now() - start };
}
export async function getTransactionById(id) {
  return await Transaction.findById(id).lean();
}

// Nomor transaksi berikutnya = nomor terbesar + 1
async function nextTransactionId() {
  const last = await Transaction.findOne({}, { transaction_id: 1 })
    .sort({ _id: -1 })
    .lean();
  const lastNumber = last ? parseInt(last.transaction_id.slice(1)) || 0 : 0;
  return `T${String(lastNumber + 1).padStart(4, "0")}`;
}

export async function createTransaction({
  customer_id,
  customer_name,
  amount,
  category,
  date,
}) {
  // Coba ulang jika dua orang menyimpan bersamaan dan nomornya bentrok
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const transaction = new Transaction({
        transaction_id: await nextTransactionId(),
        customer_id,
        customer_name,
        amount,
        category,
        date,
      });
      return (await transaction.save()).toObject();
    } catch (err) {
      const isDuplicate = err.code === 11000 && err.keyPattern?.transaction_id;
      if (!isDuplicate || attempt === 2) throw err;
    }
  }
}

// transaction_id tidak bisa diubah
export async function updateTransaction(
  id,
  { customer_id, customer_name, amount, category, date },
) {
  return await Transaction.findByIdAndUpdate(
    id,
    { $set: { customer_id, customer_name, amount, category, date } },
    { new: true, runValidators: true, omitUndefined: true },
  ).lean();
}

export async function deleteTransaction(id) {
  return await Transaction.deleteOne({ _id: id });
}

// Mencari nama customer dari transaksi lain dengan customer_id yang sama
export async function getCustomerName(customerId) {
  const found = await Transaction.findOne(
    { customer_id: customerId },
    { customer_name: 1 },
  ).lean();
  return found ? found.customer_name : null;
}

export async function getCategorySummary() {
  // Aggregation: jumlah & total amount per kategori
  return await Transaction.aggregate([
    {
      $group: {
        _id: "$category",
        jumlah: { $sum: 1 },
        total: { $sum: "$amount" },
      },
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        jumlah: 1,
        total: { $round: ["$total", 2] },
      },
    },
    { $sort: { category: 1 } },
  ]);
}
