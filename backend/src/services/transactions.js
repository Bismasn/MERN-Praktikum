import { Transaction } from "../db/models/transaction.js";

// Kolom yang boleh dipakai untuk sorting
const SORT_FIELDS = [
  "transaction_id",
  "customer_id",
  "customer_name",
  "amount",
  "category",
  "date",
];
const MAX_PAGE_SIZE = 100;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Mengubah kata kunci pencarian menjadi query MongoDB.
// Pencarian berbasis AWALAN ("^...") agar bisa memakai index (cepat di 1 juta data).
// Contoh: "t12"  -> transaction_id diawali "T12"
//         "c018" -> customer_id diawali "C018"
//         "cust" -> customer_name diawali "Cust"
//         "186"  -> T186..., C0186 (nomor customer), atau "Customer 186..."
function buildSearchFilter(q) {
  const term = q.trim();
  if (!term) return null;

  const upper = escapeRegex(term.toUpperCase());
  const capitalized = escapeRegex(term.charAt(0).toUpperCase() + term.slice(1));
  const conditions = [
    { transaction_id: { $regex: `^${upper}` } },
    { customer_id: { $regex: `^${upper}` } },
    { customer_name: { $regex: `^${capitalized}` } },
  ];

  // Hanya angka: cari juga sebagai nomor transaksi/customer/nama customer.
  // Semua pola memakai awalan PASTI (tanpa *, ?, dsb.) supaya index bisa dipakai.
  if (/^\d+$/.test(term)) {
    conditions.push({ transaction_id: { $regex: `^T${term}` } });
    if (term.length < 4) {
      // Nomor di bawah 10000 disimpan dengan nol di depan: 186 -> T0186, C0186
      const padded = term.padStart(4, "0");
      conditions.push({ transaction_id: `T${padded}` });
      conditions.push({ customer_id: `C${padded}` });
    }
    conditions.push({ customer_name: { $regex: `^Customer ${term}` } });
  }
  return { $or: conditions };
}

export function buildFilter({
  q,
  category,
  dateFrom,
  dateTo,
  amountMin,
  amountMax,
  customerId,
} = {}) {
  const filter = {};
  if (q) {
    const searchFilter = buildSearchFilter(q);
    if (searchFilter) {
      Object.assign(filter, searchFilter);
    }
  }
  if (category) filter.category = category;
  if (dateFrom || dateTo) {
    filter.date = {};
    // Tanggal berformat YYYY-MM-DD, jadi perbandingan teks = perbandingan tanggal
    if (dateFrom) filter.date.$gte = dateFrom;
    if (dateTo) filter.date.$lte = dateTo;
  }
  // Sekalian aktifkan filter amountMin & amountMax jika diisi
  if (amountMin !== undefined && amountMin !== "") {
    filter.amount = { ...filter.amount, $gte: Number(amountMin) };
  }
  if (amountMax !== undefined && amountMax !== "") {
    filter.amount = { ...filter.amount, $lte: Number(amountMax) };
  }
  if (customerId && customerId.trim()) {
    filter.customer_id = customerId.trim().toUpperCase();
  }
  return filter;
}

function buildSort(sortBy, sortOrder) {
  const dir = sortOrder === "asc" ? 1 : -1;
  // transaction_id disimpan sebagai teks dengan panjang berbeda ("T9999" vs "T10000"),
  // sehingga urutan teksnya salah. Urutan _id sama dengan urutan nomor transaksi,
  // jadi _id dipakai sebagai gantinya.
  if (sortBy === "transaction_id") return { _id: dir };
  return { [sortBy]: dir, _id: dir };
}

export async function listTransactions({
  page = 1,
  pageSize = 25,
  sortBy = "transaction_id",
  sortOrder = "desc",
  ...filters
} = {}) {
  const start = Date.now();
  const safeSortBy = SORT_FIELDS.includes(sortBy) ? sortBy : "transaction_id";
  const safePageSize = Math.min(
    Math.max(parseInt(pageSize) || 25, 1),
    MAX_PAGE_SIZE,
  );
  const safePage = Math.max(parseInt(page) || 1, 1);

  const filter = buildFilter(filters);
  const hasFilter = Object.keys(filter).length > 0;

  // Tanpa filter: pakai estimasi dari metadata collection (instan).
  // Dengan filter: hitung jumlah yang cocok (memakai index).
  const total = hasFilter
    ? await Transaction.countDocuments(filter)
    : await Transaction.estimatedDocumentCount();
  const totalPages = Math.max(Math.ceil(total / safePageSize), 1);
  const currentPage = Math.min(safePage, totalPages);

  // skip() harus melewati data satu per satu, jadi skip besar = lambat.
  // Untuk halaman di paruh belakang, baca dari arah sebaliknya (skip lebih kecil),
  // lalu balik lagi urutannya. Contoh: halaman terakhir = skip 0 dari belakang.
  const skip = (currentPage - 1) * safePageSize;
  const fromEnd = skip > total / 2;
  const reverseOrder = sortOrder === "asc" ? "desc" : "asc";
  const query = Transaction.find(filter)
    .sort(buildSort(safeSortBy, fromEnd ? reverseOrder : sortOrder))
    .lean();
  let data;
  if (fromEnd) {
    const endSkip = Math.max(total - skip - safePageSize, 0);
    const limit = Math.min(safePageSize, total - skip);
    data = (await query.skip(endSkip).limit(limit)).reverse();
  } else {
    data = await query.skip(skip).limit(safePageSize);
  }

  return {
    data,
    total,
    page: currentPage,
    pageSize: safePageSize,
    totalPages,
    sortBy: safeSortBy,
    sortOrder: sortOrder === "asc" ? "asc" : "desc",
    tookMs: Date.now() - start,
  };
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

// Mencari nama customer dari transaksi lain dengan customer_id yang sama (untuk auto-isi form)
export async function getCustomerName(customerId) {
  const found = await Transaction.findOne(
    { customer_id: customerId },
    { customer_name: 1 },
  ).lean();
  return found ? found.customer_name : null;
}
