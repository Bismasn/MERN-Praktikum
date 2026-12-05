import { useCallback, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMeta } from "./api/transactions.js";
import { TransactionForm } from "./components/TransactionForm.jsx";

// VERSI PERTEMUAN 6: baru ada form. Tabel ditambahkan di Pertemuan 7.
export function App() {
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const metaQuery = useQuery({ queryKey: ["meta"], queryFn: getMeta });
  const categories = metaQuery.data?.categories ?? [];

  const notify = useCallback((message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Transaksi</h1>
        <p className="muted">Kelola dan cari data transaksi</p>
      </header>

      <TransactionForm
        categories={categories}
        editing={null}
        onDone={() => {}}
        onNotify={notify}
      />

      <section className="card">
        <p className="muted">
          Tabel data akan dibuat di Pertemuan 7. Untuk sementara, cek data baru
          lewat MongoDB Compass atau buka
          http://localhost:4001/api/v1/transactions di browser.
        </p>
      </section>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
