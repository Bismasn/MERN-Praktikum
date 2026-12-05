import PropTypes from "prop-types";
import { emptyFilters } from "../utils/filters.js";

export function Filters({ categories, value, onChange }) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value });
  const activeCount = Object.entries(value).filter(
    ([k, v]) => k !== "q" && v !== "",
  ).length;
  const isDirty = Object.values(value).some((v) => v !== "");

  return (
    <div className="filters">
      <div className="search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M10.5 4a6.5 6.5 0 0 1 5.17 10.44l4.45 4.45-1.41 1.41-4.45-4.45A6.5 6.5 0 1 1 
10.5 4Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"
          />
        </svg>
        <input
          type="search"
          aria-label="Cari transaksi"
          placeholder="Cari Transaction ID, Customer ID, atau nama customer..."
          value={value.q}
          onChange={set("q")}
        />
      </div>
      <div className="filter-row">
        <label>
          Kategori
          <select value={value.category} onChange={set("category")}>
            <option value="">Semua</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dari tanggal
          <input
            type="date"
            value={value.dateFrom}
            onChange={set("dateFrom")}
          />
        </label>
        <label>
          Sampai tanggal
          <input type="date" value={value.dateTo} onChange={set("dateTo")} />
        </label>
        <label>
          Amount min
          <input
            type="number"
            min="0"
            placeholder="0"
            value={value.amountMin}
            onChange={set("amountMin")}
          />
        </label>
        <label>
          Amount max
          <input
            type="number"
            min="0"
            placeholder="∞"
            value={value.amountMax}
            onChange={set("amountMax")}
          />
        </label>
        <button
          type="button"
          className="btn"
          disabled={!isDirty}
          onClick={() => onChange(emptyFilters)}
        >
          Reset{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
      </div>
    </div>
  );
}

Filters.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  value: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
};
