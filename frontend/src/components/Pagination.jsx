import { useState } from "react";
import PropTypes from "prop-types";
import { formatInteger } from "../utils/format.js";

const PAGE_SIZES = [10, 25, 50, 100];

// Nomor halaman yang ditampilkan: 1 … 4 5 [6] 7 8 … 40000
function pageWindow(page, totalPages) {
  const pages = new Set([1, totalPages]);
  for (let p = page - 2; p <= page + 2; p++) {
    if (p >= 1 && p <= totalPages) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push(`gap-${p}`);
    result.push(p);
  });
  return result;
}

export function Pagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const [jump, setJump] = useState("");

  const handleJump = (e) => {
    e.preventDefault();
    const target = parseInt(jump);
    if (target >= 1 && target <= totalPages) onPageChange(target);
    setJump("");
  };

  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <label className="page-size">
        Baris per halaman
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
        >
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <div className="pages">
        <button
          className="btn icon"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          aria-label="Halaman pertama"
        >
          «
        </button>
        <button
          className="btn icon"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
        >
          ‹
        </button>
        {pageWindow(page, totalPages).map((p) =>
          typeof p === "string" ? (
            <span key={p} className="gap">
              …
            </span>
          ) : (
            <button
              key={p}
              className={`btn page${p === page ? " active" : ""}`}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
            >
              {formatInteger(p)}
            </button>
          ),
        )}
        <button
          className="btn icon"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
        >
          ›
        </button>
        <button
          className="btn icon"
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages}
          aria-label="Halaman terakhir"
        >
          »
        </button>
      </div>

      <form className="jump" onSubmit={handleJump}>
        <label>
          Ke halaman
          <input
            type="number"
            min="1"
            max={totalPages}
            value={jump}
            onChange={(e) => setJump(e.target.value)}
            placeholder={String(page)}
          />
        </label>
        <button type="submit" className="btn">
          Go
        </button>
      </form>
    </nav>
  );
}

Pagination.propTypes = {
  page: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  pageSize: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
  onPageSizeChange: PropTypes.func.isRequired,
};
