const BASE = import.meta.env.VITE_BACKEND_URL;

// Error yang membawa pesan per-field dari backend (validasi)
export class ApiError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new ApiError(
      body.error ?? `Request gagal (${res.status})`,
      body.fields,
    );
  return body;
}

// Buang parameter kosong agar URL tetap bersih
function toQueryString(params) {
  const clean = Object.entries(params).filter(
    ([, v]) => v !== "" && v !== undefined && v !== null,
  );
  return new URLSearchParams(clean).toString();
}

export const getMeta = () => request("/meta");

export const getTransactions = (params) =>
  request(`/transactions?${toQueryString(params)}`);

export const createTransaction = (data) =>
  request("/transactions", { method: "POST", body: JSON.stringify(data) });

export const updateTransaction = (id, data) =>
  request(`/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const deleteTransaction = (id) =>
  request(`/transactions/${id}`, { method: "DELETE" });

export const getCustomer = (customerId) =>
  request(`/customers/${encodeURIComponent(customerId)}`);
