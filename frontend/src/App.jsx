import { useCallback, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMeta } from "./api/transactions.js";
import { TransactionForm } from "./components/TransactionForm.jsx";
import { TransactionTable } from "./components/TransactionTable.jsx";

export function App() {
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const formRef = useRef(null);

  const metaQuery = useQuery({ queryKey: ["meta"], queryFn: getMeta });
  const categories = metaQuery.data?.categories ?? [];

  const notify = useCallback((message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Klik Edit di tabel: isi form di atas, lalu gulir ke form
  const handleEdit = useCallback((row) => {
    setEditing(row);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Transaksi</h1>
        <p className="muted">Kelola dan cari data transaksi</p>
      </header>

      <div ref={formRef}>
        <TransactionForm
          categories={categories}
          editing={editing}
          onDone={() => setEditing(null)}
          onNotify={notify}
        />
      </div>

      <TransactionTable
        categories={categories}
        editingId={editing?._id}
        onEdit={handleEdit}
        onNotify={notify}
      />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
