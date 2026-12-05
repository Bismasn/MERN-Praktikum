const numberFormat = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const integerFormat = new Intl.NumberFormat("id-ID");
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const formatAmount = (value) => numberFormat.format(value);
export const formatInteger = (value) => integerFormat.format(value);

// "2023-01-21" -> "21 Jan 2023" (diurai manual agar tidak terpengaruh zona waktu)
export function formatDate(value) {
  const [y, m, d] = String(value).split("-");
  if (!y || !m || !d) return value;
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

export function todayIso() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
