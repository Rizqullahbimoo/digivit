"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, Ellipsis, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./dropdown-menu";
import { Input } from "./field";
import { Skeleton } from "./state";

/**
 * Tabel data (prompt desain 4.5).
 * Desktop (≥1024px): tabel dengan header sticky, sorting, pencarian, paginasi, menu aksi baris.
 * Mobile/tablet: list card — informasi penting dulu, aksi lewat menu. Tidak memaksakan tabel.
 */
export type Column<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Nilai untuk sorting; kolom tanpa sortValue tidak bisa diurutkan. */
  sortValue?: (row: T) => string | number;
  align?: "left" | "right";
  className?: string;
};

type SortState = { id: string; dir: "asc" | "desc" } | null;

export type DataTableProps<T> = {
  caption: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Teks yang dicari untuk tiap baris. Bila tidak diisi, kotak pencarian disembunyikan. */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  /** Elemen filter tambahan di samping pencarian. */
  toolbar?: ReactNode;
  /** Isi menu aksi baris (DropdownMenuItem). */
  rowActions?: (row: T) => ReactNode;
  /** Tampilan card di mobile. */
  mobileCard: (row: T) => ReactNode;
  pageSize?: number;
  loading?: boolean;
  /** Ditampilkan bila tidak ada data sama sekali. */
  empty: ReactNode;
  /** Ditampilkan bila pencarian tidak menemukan hasil. */
  noResults?: (query: string) => ReactNode;
  /** Ditampilkan menggantikan tabel bila pemuatan gagal. */
  error?: ReactNode;
};

export function DataTable<T>({
  caption,
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Cari…",
  toolbar,
  rowActions,
  mobileCard,
  pageSize = 5,
  loading = false,
  empty,
  noResults,
  error,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = q && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows;
    if (sort) {
      const col = columns.find((c) => c.id === sort.id);
      if (col?.sortValue) {
        const get = col.sortValue;
        out = [...out].sort((a, b) => {
          const va = get(a);
          const vb = get(b);
          const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "id");
          return sort.dir === "asc" ? cmp : -cmp;
        });
      }
    }
    return out;
  }, [rows, query, sort, columns, searchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const from = filtered.length === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, filtered.length);

  function toggleSort(id: string) {
    setSort((s) => (s?.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : null));
    setPage(1);
  }

  const showToolbar = Boolean(searchText || toolbar);

  return (
    <div className="flex flex-col gap-4">
      {showToolbar ? (
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          {searchText ? (
            <div className="md:w-80">
              <label className="sr-only" htmlFor={`search-${caption}`}>
                {searchPlaceholder}
              </label>
              <Input
                id={`search-${caption}`}
                type="search"
                leading={<Search />}
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          ) : null}
          {toolbar}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-card border border-border bg-surface">{error}</div>
      ) : loading ? (
        <LoadingRows columns={columns.length} />
      ) : rows.length === 0 ? (
        <div className="rounded-card border border-border bg-surface">{empty}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-card border border-border bg-surface">
          {noResults ? noResults(query) : <p className="p-8 text-center text-body-sm text-fg-muted">Tidak ada hasil.</p>}
        </div>
      ) : (
        <>
          {/* Desktop: tabel */}
          <div className="hidden overflow-hidden rounded-card border border-border bg-surface shadow-card lg:block">
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full border-collapse text-left text-body-sm">
                <caption className="sr-only">{caption}</caption>
                <thead className="sticky top-0 z-10 bg-gray-50">
                  <tr className="border-b border-border">
                    {columns.map((col) => {
                      const active = sort?.id === col.id;
                      const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined;
                      return (
                        <th
                          key={col.id}
                          scope="col"
                          aria-sort={ariaSort}
                          className={cn(
                            "h-12 px-4 text-caption font-semibold uppercase tracking-wide text-fg-muted",
                            col.align === "right" && "text-right",
                            col.className,
                          )}
                        >
                          {col.sortValue ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(col.id)}
                              className={cn(
                                "focus-ring -mx-2 inline-flex min-h-11 items-center gap-1 rounded-input px-2 uppercase hover:bg-gray-100 hover:text-fg",
                                active && "text-fg",
                              )}
                            >
                              {col.header}
                              {active ? (
                                sort.dir === "asc" ? (
                                  <ChevronUp aria-hidden className="size-3.5" />
                                ) : (
                                  <ChevronDown aria-hidden className="size-3.5" />
                                )
                              ) : (
                                <ChevronsUpDown aria-hidden className="size-3.5 opacity-60" />
                              )}
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      );
                    })}
                    {rowActions ? (
                      <th scope="col" className="w-16 px-4">
                        <span className="sr-only">Aksi</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <tr key={rowKey(row)} className="h-15 border-b border-border last:border-0 hover:bg-gray-50">
                      {columns.map((col) => (
                        <td
                          key={col.id}
                          className={cn("px-4 py-3 align-middle text-fg-body", col.align === "right" && "text-right tabular-nums", col.className)}
                        >
                          {col.cell(row)}
                        </td>
                      ))}
                      {rowActions ? (
                        <td className="px-2 text-right">
                          <RowMenu>{rowActions(row)}</RowMenu>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & tablet: list card */}
          <ul className="flex flex-col gap-3 lg:hidden" aria-label={caption}>
            {visible.map((row) => (
              <li key={rowKey(row)} className="relative rounded-card border border-border bg-surface p-4 shadow-card">
                {rowActions ? (
                  <div className="absolute right-2 top-2">
                    <RowMenu>{rowActions(row)}</RowMenu>
                  </div>
                ) : null}
                <div className={cn(rowActions && "pr-10")}>{mobileCard(row)}</div>
              </li>
            ))}
          </ul>

          {/* Paginasi */}
          <nav aria-label="Paginasi" className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-body-sm text-fg-muted" aria-live="polite">
              Menampilkan <span className="font-semibold text-fg">{from}–{to}</span> dari{" "}
              <span className="font-semibold text-fg">{filtered.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Halaman sebelumnya"
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                <ChevronLeft />
              </Button>
              <span className="min-w-24 text-center text-body-sm font-medium text-fg">
                Hal. {current} / {pageCount}
              </span>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Halaman berikutnya"
                disabled={current >= pageCount}
                onClick={() => setPage(current + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

function RowMenu({ children }: { children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="tertiary" size="icon" aria-label="Aksi lainnya">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

function LoadingRows({ columns }: { columns: number }) {
  return (
    <div role="status" aria-label="Memuat data" className="rounded-card border border-border bg-surface p-4">
      <div className="flex flex-col gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 w-24" />
            {Array.from({ length: Math.max(1, columns - 2) }).map((__, j) => (
              <Skeleton key={j} className="hidden h-4 flex-1 md:block" />
            ))}
            <Skeleton className="h-6 w-20 rounded-pill" />
          </div>
        ))}
      </div>
      <span className="sr-only">Memuat data…</span>
    </div>
  );
}
