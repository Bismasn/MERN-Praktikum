import mongoose from "mongoose";
import { CATEGORIES } from "../db/models/transaction.js";
import {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getCustomerName,
  // getCategorySummary,
} from "../services/transactions.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

// Ubah error validasi Mongoose menjadi pesan yang mudah dibaca frontend
function handleError(res, err, action) {
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      error: "Data tidak valid",
      fields: Object.fromEntries(
        Object.entries(err.errors).map(([field, e]) => [field, e.message]),
      ),
    });
  }
  console.error(`error ${action}`, err);
  return res.status(500).json({ error: `Gagal ${action}` });
}

export function transactionRoutes(app) {
  // Daftar kategori untuk dropdown
  app.get("/api/v1/meta", (req, res) => {
    res.json({ categories: CATEGORIES });
  });

  // GET /api/v1/transactions?q=&category=&dateFrom=&dateTo=&amountMin=&amountMax=
  //                          &sortBy=&sortOrder=&page=&pageSize=
  app.get("/api/v1/transactions", async (req, res) => {
    try {
      return res.json(await listTransactions(req.query));
    } catch (err) {
      return handleError(res, err, "mengambil data transaksi");
    }
  });

  app.get("/api/v1/transactions", async (req, res) => {
    try {
      // TAMBAH customerId di sini
      const {
        q,
        category,
        dateFrom,
        dateTo,
        amountMin,
        amountMax,
        sortBy,
        sortOrder,
        page,
        pageSize,
        customerId, // <-- BARU
      } = req.query;

      return res.json(
        await listTransactions({
          q,
          category,
          dateFrom,
          dateTo,
          amountMin,
          amountMax,
          sortBy,
          sortOrder,
          page,
          pageSize,
          customerId, // <-- BARU
        }),
      );
    } catch (err) {
      return handleError(res, err, "mengambil data transaksi");
    }
  });

  app.get("/api/v1/transactions/:id", async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).end();
    try {
      const transaction = await getTransactionById(req.params.id);
      if (!transaction) return res.status(404).end();
      return res.json(transaction);
    } catch (err) {
      return handleError(res, err, "mengambil transaksi");
    }
  });

  app.post("/api/v1/transactions", async (req, res) => {
    try {
      return res.status(201).json(await createTransaction(req.body));
    } catch (err) {
      return handleError(res, err, "menyimpan transaksi");
    }
  });

  app.patch("/api/v1/transactions/:id", async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).end();
    try {
      const transaction = await updateTransaction(req.params.id, req.body);
      if (!transaction) return res.status(404).end();
      return res.json(transaction);
    } catch (err) {
      return handleError(res, err, "mengubah transaksi");
    }
  });

  app.delete("/api/v1/transactions/:id", async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).end();
    try {
      const { deletedCount } = await deleteTransaction(req.params.id);
      if (deletedCount === 0) return res.status(404).end();
      return res.status(204).end();
    } catch (err) {
      return handleError(res, err, "menghapus transaksi");
    }
  });
  // GET /api/v1/customers/C0186 -> { customer_name: 'Customer 186' }
  app.get("/api/v1/customers/:customerId", async (req, res) => {
    try {
      const name = await getCustomerName(req.params.customerId);
      if (!name) return res.status(404).end();
      return res.json({
        customer_id: req.params.customerId,
        customer_name: name,
      });
    } catch (err) {
      return handleError(res, err, "mencari customer");
    }
  });
  // GET /api/v1/stats/categories
  // app.get("/api/v1/stats/categories", async (req, res) => {
  //   try {
  //     const result = await getCategorySummary();
  //     return res.status(200).json({ success: true, data: result });
  //   } catch (err) {
  //     return res.status(500).json({ success: false, error: err.message });
  //   }
  // });
}
