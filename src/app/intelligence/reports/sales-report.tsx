import * as React from "react"
import { ShoppingBag } from "lucide-react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { reportsApi, type ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter } from "./report-shell"
import {
    deriveColumns,
    formatCell,
    normalizeArrayResponse,
    type ReportConfig,
    type ReportViewProps,
} from "./types"

export const salesReportConfig: ReportConfig = {
    id: "sales",
    label: "Sales Report",
    documentName: "Sales Report",
    docNo: "",
    description: "Sales summary & order revenue for the selected period",
    icon: ShoppingBag,
    color: "text-emerald-600",
    bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    borderColor: "border-emerald-200 dark:border-emerald-800",
    pageOrientation: "landscape",
    fetchData: async (filter: ReportFilterDto) => {
        const raw = await reportsApi.getSales(filter)
        return normalizeArrayResponse(raw)
    },
}

export function SalesReport({ rows, startDate, endDate, derivedColumns }: ReportViewProps) {
    const columns = derivedColumns && derivedColumns.length > 0 ? derivedColumns : deriveColumns(rows)

    return (
        <div>
            <TejcoDocumentHeader
                documentName={salesReportConfig.documentName}
                docNo={salesReportConfig.docNo || "TGLLP/GEN/01"}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide uppercase text-slate-900 dark:text-slate-100">
                    Sales Report
                </h2>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    Period: {startDate} to {endDate}
                </p>
            </div>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                <Table className="w-full border-collapse">
                    <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900/50">
                            {columns.length === 0 ? (
                                <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground py-3 px-4 border-b border-slate-200 dark:border-slate-800">
                                    Details
                                </TableHead>
                            ) : (
                                columns.map((col) => (
                                    <TableHead
                                        key={col.key}
                                        style={{
                                            minWidth: col.minWidth ?? (col.wrap ? "150px" : "110px"),
                                            maxWidth: col.maxWidth,
                                        }}
                                        className={`text-xs font-semibold uppercase tracking-wide text-muted-foreground py-3 px-4 border-b border-slate-200 dark:border-slate-800 ${
                                            col.align === "right"
                                                ? "text-right"
                                                : col.align === "center"
                                                  ? "text-center"
                                                  : "text-left"
                                        } ${col.wrap ? "whitespace-normal break-words" : "whitespace-nowrap"}`}
                                    >
                                        {col.label}
                                    </TableHead>
                                ))
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.length === 0 ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell
                                    colSpan={Math.max(1, columns.length)}
                                    className="py-10 text-center text-xs text-muted-foreground"
                                >
                                    No data found for the selected period ({startDate} to {endDate}).
                                </TableCell>
                            </TableRow>
                        ) : (
                            rows.map((row, i) => (
                                <TableRow
                                    key={i}
                                    className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors border-b border-slate-100 dark:border-slate-800"
                                >
                                    {columns.map((col) => (
                                        <TableCell
                                            key={col.key}
                                            style={{
                                                minWidth: col.minWidth ?? (col.wrap ? "150px" : "110px"),
                                                maxWidth: col.maxWidth,
                                            }}
                                            className={`py-2.5 px-4 text-sm align-top ${
                                                col.align === "right"
                                                    ? "text-right"
                                                    : col.align === "center"
                                                      ? "text-center"
                                                      : "text-left"
                                            } ${col.wrap ? "whitespace-normal break-words leading-relaxed" : "whitespace-nowrap"}`}
                                        >
                                            {formatCell(row[col.key]) || "—"}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <TejcoSignoffFooter />
        </div>
    )
}

