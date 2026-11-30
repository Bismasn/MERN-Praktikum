import express from "express";
import cors from "cors";
import { Transaction } from "./db/models/transaction.js";
import { transactionRoutes } from "./routes/transactions.js";

const app = express();
app.use(cors());
app.use(express.json());

// Uji coba 1: server hidup atau tidak
app.get("/api/v1/ping", (req, res) => {
  res.json({ message: "kuhakuzr", waktu: new Date().toISOString() });
});

// Uji coba 2: ambil 5 transaksi dari database
// (sementara langsung memakai model; di Pertemuan 4 dipindah ke service)
app.get("/api/v1/sample", async (req, res) => {
  const data = await Transaction.find().limit(5).lean();
  res.json(data);
});

// 1) GET /api/v1/hitung
app.get("/api/v1/hitung", async (req, res) => {
  try {
    const total = await Transaction.collection.estimatedDocumentCount();
    res.json({ total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2) GET /api/v1/termahal
app.get("/api/v1/termahal", async (req, res) => {
  try {
    const transaksi = await Transaction.find().sort({ amount: -1 }).limit(1);
    if (!transaksi.length) {
      return res.status(404).json({ error: "Tidak ada transaksi ditemukan" });
    }
    res.json(transaksi[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
transactionRoutes(app);

export { app };
