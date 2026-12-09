import * as React from "react"
import type { ReportFilterDto } from "@/lib/api"

export type ReportType =
    | "inward-material-rejection"
    | "inward-register"
    | "outward-register"
    | "customer-complaint-register"
    | "customer-list"
    | "sales"

export interface ColumnDef {
    key: string
    label: string
    /** Minimum column width in pixels or CSS units */
    minWidth?: string
    /** Maximum column width in pixels or CSS units */
    maxWidth?: string
    /** If true the column wraps text nicely instead of nowrap */
    wrap?: boolean
    /** Text alignment */
    align?: "left" | "center" | "right"
}

export interface ReportConfig {
    id: ReportType
    label: string
    documentName: string
    docNo: string
    description: string
    icon: React.ElementType
    color: string
    bgColor: string
    borderColor: string
    pageOrientation: "landscape" | "portrait"
    columns?: ColumnDef[]
    fetchData: (filter: ReportFilterDto) => Promise<any[]>
}

export interface ReportViewProps {
    rows: any[]
    startDate: string
    endDate: string
    derivedColumns?: ColumnDef[]
}

export function toIsoDate(date: Date): string {
    return date.toISOString().split("T")[0]
}

export function humanize(key: string): string {
    return key
        .replace(/([A-Z])/g, " $1")
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim()
}

export function deriveColumns(rows: any[]): ColumnDef[] {
    if (!rows || rows.length === 0) return []
    return Object.keys(rows[0]).map((k) => ({
        key: k,
        label: humanize(k),
        wrap: true,
        minWidth: "140px",
        maxWidth: "280px",
    }))
}

export function normalizeArrayResponse(raw: any): any[] {
    if (Array.isArray(raw)) return raw
    if (Array.isArray(raw?.data)) return raw.data
    if (raw) return [raw]
    return []
}

export function formatCell(value: unknown): string {
    if (value === null || value === undefined || value === "") return ""
    if (typeof value === "boolean") return value ? "Yes" : "No"
    if (typeof value === "number") return value.toLocaleString("en-IN")
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value)) {
        try {
            return new Date(value).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            })
        } catch {
            /* fallthrough */
        }
    }
    return String(value)
}

export function exportCsv(rows: any[], columns: ColumnDef[], filename: string) {
    const header = columns.map((c) => `"${c.label}"`).join(",")
    const body = rows
        .map((row) =>
            columns
                .map((col) => `"${String(row[col.key] ?? "").replace(/"/g, '""')}"`)
                .join(",")
        )
        .join("\n")
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

