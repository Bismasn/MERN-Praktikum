import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { getTransactions, deleteTransaction } from "../api/transactions.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { formatAmount, formatDate, formatInteger } from "../utils/format.js";
import { Filters } from "./Filters.jsx";
import { emptyFilters } from "../utils/filters.js";
import { Pagination } from "./Pagination.jsx";

export function TransactionTable({ categories, editingId, onEdit, onNotify }) {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  // Format sorting milik TanStack Table: [{ id: 'kolom', desc: true }]
  const [sorting, setSorting] = useState([
    { id: "transaction_id", desc: true },
  ]);

  // Kata kunci & filter angka ditunda sampai user berhenti mengetik
  const debouncedFilters = useDebounce(filters);

  const params = {
    ...debouncedFilters,
    page,
    pageSize,
    sortBy: sorting[0]?.id ?? "transaction_id",
    sortOrder: sorting[0]?.desc === false ? "asc" : "desc",
  };

  const query = useQuery({
    queryKey: ["transactions", params],
    queryFn: () => getTransactions(params),
    // Tetap tampilkan data lama selama data halaman baru dimuat (tidak "berkedip")
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (row) => deleteTransaction(row._id),
    onSuccess: (_, row) => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      onNotify(`Transaksi ${row.transaction_id} berhasil dihapus`);
    },
    onError: (err) => onNotify(err.message, "error"),
  });

  const handleDelete = (row) => {
    if (
      window.confirm(
        `Hapus transaksi ${row.transaction_id} (${row.customer_name})?`,
      )
    ) {
      deleteMutation.mutate(row);
    }
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: "transaction_id",
        header: "Transaction ID",
        cell: (info) => <span className="mono">{info.getValue()}</span>,
      },
      {
        accessorKey: "date",
        header: "Tanggal",
        cell: (info) => formatDate(info.getValue()),
      },
      {
        accessorKey: "customer_id",
        header: "Customer ID",
        cell: (info) => <span className="mono">{info.getValue()}</span>,
      },
      { accessorKey: "customer_name", header: "Nama Customer" },
      {
        accessorKey: "category",
        header: "Kategori",
        cell: (info) => (
          <span className={`badge cat-${info.getValue().toLowerCase()}`}>
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        meta: { align: "right" },
        cell: (info) => (
          <span className="num">{formatAmount(info.getValue())}</span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="row-actions">
            <button className="btn small" onClick={() => onEdit(row.original)}>
              Edit
            </button>
            <button
              className="btn small danger"
              onClick={() => handleDelete(row.original)}
              disabled={deleteMutation.isPending}
            >
              Hapus
            </button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onEdit, deleteMutation.isPending],
  );

  const result = query.data;
  const table = useReactTable({
    data: result?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row._id,
    // Sorting & pagination dikerjakan di SERVER (bukan di browser),
    // karena tidak mungkin mengirim 1 juta baris ke browser
    manualSorting: true,
    manualPagination: true,
    pageCount: result?.totalPages ?? -1,
    state: { sorting },
    enableSortingRemoval: false,
    sortDescFirst: false,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPage(1);
    },
  });

  const changeFilters = (next) => {
    setFilters(next);
    setPage(1);
  };

  const from =
    result && result.total > 0 ? (result.page - 1) * result.pageSize + 1 : 0;
  const to = result ? Math.min(result.page * result.pageSize, result.total) : 0;
  const isUpdating = query.isFetching && !query.isLoading;

  return (
    <section className="card">
      <div className="card-head">
        <h2>Data Transaksi</h2>
        {result && (
          <span className="muted">
            {formatInteger(result.total)} transaksi · {result.tookMs} ms
          </span>
        )}
      </div>

      <Filters
        categories={categories}
        value={filters}
        onChange={changeFilters}
      />

      <div className={`table-wrap${isUpdating ? " updating" : ""}`}>
        <table>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const align = header.column.columnDef.meta?.align;
                  return (
                    <th
                      key={header.id}
                      className={align === "right" ? "right" : undefined}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      {canSort ? (
                        <button
                          className={`sort${sorted ? " active" : ""}`}
                          onClick={header.column.getToggleSortingHandler()}
                          title="Klik untuk mengurutkan"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          <span className="arrow" aria-hidden="true">
                            {sorted === "asc"
                              ? "▲"
                              : sorted === "desc"
                                ? "▼"
                                : "↕"}
                          </span>
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {query.isLoading && (
              <tr>
                <td colSpan={columns.length} className="state">
                  Memuat data...
                </td>
              </tr>
            )}
            {query.isError && (
              <tr>
                <td colSpan={columns.length} className="state error">
                  Gagal memuat data: {query.error.message}. Pastikan backend
                  berjalan.
                </td>
              </tr>
            )}
            {result && result.data.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="state">
                  Tidak ada transaksi yang cocok dengan pencarian/filter.
                </td>
              </tr>
            )}
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={
                  row.original._id === editingId ? "selected" : undefined
                }
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={
                      cell.column.columnDef.meta?.align === "right"
                        ? "right"
                        : undefined
                    }
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {result && (
        <div className="table-foot">
          <span className="muted">
            Menampilkan {formatInteger(from)}–{formatInteger(to)} dari{" "}
            {formatInteger(result.total)}
          </span>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </div>
      )}
    </section>
  );
}

TransactionTable.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  editingId: PropTypes.string,
  onEdit: PropTypes.func.isRequired,
  onNotify: PropTypes.func.isRequired,
};
