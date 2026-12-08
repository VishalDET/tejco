import * as React from "react"
import {
  ColumnDef,
  SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  RefreshCw,
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface DataTableColumnMeta {
  align?: "left" | "center" | "right"
  headerClassName?: string
  cellClassName?: string
}

export interface ServerPaginationProps {
  pageNumber: number
  pageSize: number
  totalCount: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  pageSizeOptions?: number[]
  itemLabel?: string
}

export interface DataTableProps<TData> {
  data: TData[]
  columns: ColumnDef<TData, any>[]
  isLoading?: boolean
  skeletonRows?: number
  error?: string | null
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: React.ReactNode
  /** Server-side pagination control. When omitted and clientPagination=true, DataTable handles pagination automatically. */
  pagination?: ServerPaginationProps
  clientPagination?: boolean
  defaultPageSize?: number
  pageSizeOptions?: number[]
  itemLabel?: string
  onRowClick?: (row: TData) => void
  getRowId?: (row: TData, index: number) => string
  className?: string
}

function getAlignClass(align?: "left" | "center" | "right") {
  if (align === "center") return "text-center"
  if (align === "right") return "text-right"
  return "text-left"
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | "...")[] {
  const pages: (number | "...")[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else if (currentPage <= 4) {
    pages.push(1, 2, 3, 4, 5, "...", totalPages)
  } else if (currentPage >= totalPages - 3) {
    pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
  } else {
    pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages)
  }
  return pages
}

export function DataTable<TData>({
  data,
  columns,
  isLoading = false,
  skeletonRows = 6,
  error = null,
  onRetry,
  emptyTitle = "No Records Found",
  emptyDescription = "No records match your current search or filter criteria.",
  emptyIcon,
  pagination,
  clientPagination = true,
  defaultPageSize = 15,
  pageSizeOptions = [10, 15, 25, 50, 100],
  itemLabel = "records",
  onRowClick,
  getRowId,
  className,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [clientPageIndex, setClientPageIndex] = React.useState(0)
  const [clientPageSize, setClientPageSize] = React.useState(defaultPageSize)

  const isServerPaged = Boolean(pagination)
  const useClientPaging = !isServerPaged && clientPagination

  // Reset to page 1 when data changes in client-paginated mode
  React.useEffect(() => {
    if (useClientPaging) {
      setClientPageIndex(0)
    }
  }, [data.length, useClientPaging])

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      ...(useClientPaging
        ? {
            pagination: {
              pageIndex: clientPageIndex,
              pageSize: clientPageSize,
            },
          }
        : {}),
    },
    onSortingChange: setSorting,
    ...(useClientPaging
      ? {
          onPaginationChange: (updater) => {
            const cur = { pageIndex: clientPageIndex, pageSize: clientPageSize }
            const next = typeof updater === "function" ? updater(cur) : updater
            setClientPageIndex(next.pageIndex)
            setClientPageSize(next.pageSize)
          },
          getPaginationRowModel: getPaginationRowModel(),
        }
      : {}),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: getRowId ? (row, idx) => getRowId(row, idx) : undefined,
  })

  // Compute pagination display values
  const activePageSize = isServerPaged ? pagination!.pageSize : clientPageSize
  const activeTotalCount = isServerPaged ? pagination!.totalCount : data.length
  const totalPages = Math.max(1, Math.ceil(activeTotalCount / activePageSize))
  const currentPage = isServerPaged
    ? Math.min(pagination!.pageNumber, totalPages)
    : Math.min(clientPageIndex + 1, totalPages)

  const startRow = activeTotalCount === 0 ? 0 : (currentPage - 1) * activePageSize + 1
  const endRow = Math.min(currentPage * activePageSize, activeTotalCount)
  const pageNumbers = buildPageNumbers(currentPage, totalPages)
  const activePageSizeOptions = pagination?.pageSizeOptions || pageSizeOptions
  const activeLabel = pagination?.itemLabel || itemLabel

  const handlePageChange = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, targetPage))
    if (isServerPaged) {
      pagination!.onPageChange(clamped)
    } else {
      setClientPageIndex(clamped - 1)
    }
  }

  const handlePageSizeChange = (newSize: number) => {
    if (isServerPaged) {
      pagination!.onPageSizeChange?.(newSize)
    } else {
      setClientPageSize(newSize)
      setClientPageIndex(0)
    }
  }

  const showPaginationBar = isServerPaged || useClientPaging

  return (
    <div className={cn("w-full", className)}>
      <div className="w-full overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent border-b">
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as DataTableColumnMeta | undefined
                  const alignClass = getAlignClass(meta?.align)
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "h-10 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap",
                        alignClass,
                        meta?.headerClassName
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer select-none",
                            meta?.align === "right" && "flex-row-reverse",
                            meta?.align === "center" && "mx-auto"
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-foreground" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="h-3 w-3 text-foreground" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: skeletonRows }).map((_, rowIdx) => (
                <TableRow key={`skeleton-${rowIdx}`}>
                  {columns.map((col, colIdx) => {
                    const meta = col.meta as DataTableColumnMeta | undefined
                    return (
                      <TableCell
                        key={`skeleton-${rowIdx}-${colIdx}`}
                        className={cn("py-3 px-3", getAlignClass(meta?.align), meta?.cellClassName)}
                      >
                        <Skeleton
                          className={cn(
                            "h-4 w-full max-w-[140px]",
                            meta?.align === "right" && "ml-auto",
                            meta?.align === "center" && "mx-auto"
                          )}
                        />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            ) : error ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div className="text-sm font-semibold text-destructive">Failed to load data</div>
                    <p className="text-xs text-muted-foreground max-w-md">{error}</p>
                    {onRetry && (
                      <Button size="sm" variant="outline" onClick={onRetry} className="mt-1 h-8 text-xs">
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Try Again
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    {emptyIcon || <Inbox className="h-9 w-9 text-muted-foreground/40" />}
                    <div className="text-sm font-semibold text-foreground">{emptyTitle}</div>
                    <p className="text-xs text-muted-foreground max-w-md">{emptyDescription}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    "hover:bg-muted/30 transition-colors",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as DataTableColumnMeta | undefined
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "py-2.5 px-3 align-middle",
                          getAlignClass(meta?.align),
                          meta?.cellClassName
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {showPaginationBar && (
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 px-4 py-3 border-t text-xs text-muted-foreground bg-muted/10">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              Showing <span className="font-semibold text-foreground">{startRow}</span> to{" "}
              <span className="font-semibold text-foreground">{endRow}</span> of{" "}
              <span className="font-semibold text-foreground">{activeTotalCount}</span> {activeLabel}
            </div>

            {(!isServerPaged || pagination?.onPageSizeChange) && (
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap">Rows per page</span>
                <Select
                  value={String(activePageSize)}
                  onValueChange={(val) => {
                    if (val) handlePageSizeChange(Number(val))
                  }}
                >
                  <SelectTrigger className="h-8 w-[72px] text-xs bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {activePageSizeOptions.map((size) => (
                      <SelectItem key={size} value={String(size)} className="text-xs">
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 w-full md:w-auto justify-center md:justify-end">
            <div className="text-xs text-muted-foreground font-medium mr-2 whitespace-nowrap bg-muted/40 px-2.5 py-1 rounded-md border">
              Page <span className="font-bold text-foreground">{activeTotalCount === 0 ? 0 : currentPage}</span> of{" "}
              <span className="font-bold text-foreground">{activeTotalCount === 0 ? 0 : totalPages}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handlePageChange(1)}
              disabled={currentPage <= 1 || isLoading || activeTotalCount === 0}
              title="First page"
            >
              <ChevronsLeft className="h-4 w-4" />
              <span className="sr-only">First page</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isLoading || activeTotalCount === 0}
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous page</span>
            </Button>

            {activeTotalCount > 0 && (
              <div className="hidden sm:flex items-center gap-1">
                {pageNumbers.map((p, idx) => {
                  if (p === "...") {
                    return (
                      <span key={`ellipsis-${idx}`} className="px-1 text-xs text-muted-foreground select-none">
                        ...
                      </span>
                    )
                  }
                  const pageNum = p as number
                  const isSelected = pageNum === currentPage
                  return (
                    <Button
                      key={pageNum}
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      disabled={isLoading}
                      className={cn(
                        "h-8 min-w-[32px] px-2 text-xs font-medium transition-all",
                        isSelected
                          ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs font-semibold"
                          : "hover:bg-muted"
                      )}
                      onClick={() => handlePageChange(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  )
                })}
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || isLoading || activeTotalCount === 0}
              title="Next page"
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next page</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handlePageChange(totalPages)}
              disabled={currentPage >= totalPages || isLoading || activeTotalCount === 0}
              title="Last page"
            >
              <ChevronsRight className="h-4 w-4" />
              <span className="sr-only">Last page</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

