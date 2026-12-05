import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createTransaction,
  updateTransaction,
  getCustomer,
} from "../api/transactions.js";
import { todayIso } from "../utils/format.js";

const emptyForm = () => ({
  customer_id: "",
  customer_name: "",
  amount: "",
  category: "",
  date: todayIso(),
});

// Validasi di sisi browser (backend tetap memvalidasi ulang)
function validate(form) {
  const errors = {};
  if (!/^C\d{4}$/.test(form.customer_id))
    errors.customer_id = "Format: C + 4 angka, contoh C0186";
  if (!form.customer_name.trim()) errors.customer_name = "Wajib diisi";
  if (form.amount === "" || Number(form.amount) < 0)
    errors.amount = "Isi angka 0 atau lebih";
  // tambahkan kondisi ini supaya membatasi maks amount hari ini
  else if (Number(form.amount) > 100_000_000)
    errors.amount = "Amount Maksimal 100.000.000";
  if (!form.category) errors.category = "Pilih kategori";
  if (!form.date) errors.date = "Wajib diisi";
  // tambahkan kondisi ini supaya membatasi maks tanggal hari ini
  else if (form.date > todayIso())
    errors.date = "Tanggal tidak boleh lebih dari hari ini";
  return errors;
}

export function TransactionForm({ categories, editing, onDone, onNotify }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const isEdit = Boolean(editing);

  // Saat tombol Edit di tabel diklik, isi form dengan data transaksi tersebut
  useEffect(() => {
    setErrors({});
    if (editing) {
      setForm({
        customer_id: editing.customer_id,
        customer_name: editing.customer_name,
        amount: String(editing.amount),
        category: editing.category,
        date: editing.date,
      });
    } else {
      setForm(emptyForm());
    }
  }, [editing]);

  const setField = (field) => (e) => {
    const value =
      field === "customer_id" ? e.target.value.toUpperCase() : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  // Auto-isi nama customer jika Customer ID sudah pernah dipakai
  const fillCustomerName = async () => {
    if (!/^C\d{4}$/.test(form.customer_id) || form.customer_name) return;
    try {
      const customer = await getCustomer(form.customer_id);
      setForm((f) =>
        f.customer_name ? f : { ...f, customer_name: customer.customer_name },
      );
    } catch {
      // Customer baru: biarkan user mengisi nama sendiri
    }
  };

  const saveMutation = useMutation({
    mutationFn: (data) =>
      isEdit ? updateTransaction(editing._id, data) : createTransaction(data),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      onNotify(
        isEdit
          ? `Transaksi ${saved.transaction_id} berhasil diubah`
          : `Transaksi ${saved.transaction_id} berhasil ditambahkan`,
      );
      setForm(emptyForm());
      onDone();
    },
    onError: (err) => {
      if (err.fields) setErrors(err.fields);
      onNotify(err.message, "error");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    saveMutation.mutate({
      ...form,
      customer_name: form.customer_name.trim(),
      amount: Number(form.amount),
    });
  };

  const handleCancel = () => {
    setForm(emptyForm());
    setErrors({});
    onDone();
  };

  const fieldProps = (field) => ({
    id: `f-${field}`,
    value: form[field],
    onChange: setField(field),
    "aria-invalid": Boolean(errors[field]),
    className: errors[field] ? "invalid" : undefined,
  });

  return (
    <section className={`card form-card${isEdit ? " editing" : ""}`}>
      <div className="card-head">
        <h2>
          {isEdit
            ? `Edit Transaksi ${editing.transaction_id}`
            : "Tambah Transaksi"}
        </h2>
        {!isEdit && (
          <span className="muted">Transaction ID dibuat otomatis</span>
        )}
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="f-customer_id">Customer ID</label>
            <input
              {...fieldProps("customer_id")}
              placeholder="C0186"
              maxLength={5}
              onBlur={fillCustomerName}
            />
            <small className="error">{errors.customer_id}</small>
          </div>
          <div className="field">
            <label htmlFor="f-customer_name">Nama Customer</label>
            <input
              {...fieldProps("customer_name")}
              placeholder="Customer 186"
            />
            <small className="error">{errors.customer_name}</small>
          </div>
          <div className="field">
            <label htmlFor="f-amount">Amount</label>
            <input
              {...fieldProps("amount")}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
            />
            <small className="error">{errors.amount}</small>
          </div>
          <div className="field">
            <label htmlFor="f-category">Kategori</label>
            <select {...fieldProps("category")}>
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <small className="error">{errors.category}</small>
          </div>
          <div className="field">
            <label htmlFor="f-date">Tanggal</label>
            <input {...fieldProps("date")} type="date" />
            <small className="error">{errors.date}</small>
          </div>
        </div>
        <div className="form-actions">
          {isEdit && (
            <button type="button" className="btn" onClick={handleCancel}>
              Batal
            </button>
          )}
          <button
            type="submit"
            className="btn primary"
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan"
                : "Tambah Transaksi"}
          </button>
        </div>
      </form>
    </section>
  );
}

TransactionForm.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  editing: PropTypes.object,
  onDone: PropTypes.func.isRequired,
  onNotify: PropTypes.func.isRequired,
};
