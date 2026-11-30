import mongoose, { Schema } from "mongoose";

export const CATEGORIES = ["Clothing", "Electronics", "Entertainment", "Food"];

const transactionSchema = new Schema(
  {
    // Dibuat otomatis oleh server (T1000001, T1000002, ...)
    transaction_id: { type: String, required: true },
    customer_id: {
      type: String,
      required: [true, "Customer ID wajib diisi"],
      match: [
        /^C\d{4}$/,
        "Customer ID harus berformat C diikuti 4 angka, contoh: C0186",
      ],
    },
    customer_name: {
      type: String,
      required: [true, "Nama customer wajib diisi"],
      trim: true,
      maxlength: [100, "Nama customer maksimal 100 karakter"],
    },
    amount: {
      type: Number,
      required: [true, "Amount wajib diisi"],
      min: [0, "Amount tidak boleh negatif"],
    },
    category: {
      type: String,
      required: [true, "Kategori wajib diisi"],
      enum: { values: CATEGORIES, message: "Kategori tidak dikenal" },
    },
    // Disimpan sebagai teks "YYYY-MM-DD", sama seperti 1 juta data yang sudah ada
    date: {
      type: String,
      required: [true, "Tanggal wajib diisi"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD"],
    },
  },
  {
    // Data lama tidak punya field __v, jadi tidak dipakai
    versionKey: false, // Index dibuat lewat script khusus (npm run create-indexes), bukan otomatis
    autoIndex: false,
  },
);

// Argumen ke-3: nama collection yang sudah ada di database
export const Transaction = mongoose.model(
  "Transaction",
  transactionSchema,
  "transaction",
);
