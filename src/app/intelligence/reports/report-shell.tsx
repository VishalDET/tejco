import * as React from "react"
import { TEJCO_REPORT_LOGO } from "./tejco-logo"
import type { ColumnDef } from "./types"
import { formatCell } from "./types"

interface DocumentHeaderProps {
    documentName: string
    docNo: string
    pageNo?: string
    issueNo?: string
    issueDate?: string
    revisionNo?: string
    revisionDate?: string
}

/**
 * Exact 5-row header table matching the Tejco Global LLP Word templates
 * (01 - Inward Material Rejection Record, 01- Inward Register,
 *  02-Outward Register, 03- - Customer Complaint Register).
 */
export function TejcoDocumentHeader({
    documentName,
    docNo,
    pageNo = "01",
    issueNo = "01",
    issueDate = new Date().toLocaleDateString("en-GB").replace(/\//g, "."),
    revisionNo = "00",
    revisionDate = "NA",
}: DocumentHeaderProps) {
    return (
        <table className="w-full border-collapse border border-slate-800 dark:border-slate-500 text-xs mb-3">
            <tbody>
                <tr>
                    <td
                        rowSpan={5}
                        className="border border-slate-800 dark:border-slate-500 p-2 w-[18%] align-middle text-center bg-white dark:bg-slate-950"
                    >
                        <img
                            src={TEJCO_REPORT_LOGO}
                            alt="Tejco Global LLP"
                            className="h-14 w-auto max-w-[140px] mx-auto object-contain"
                        />
                    </td>
                    <td
                        colSpan={4}
                        className="border border-slate-800 dark:border-slate-500 px-3 py-1.5 text-center font-bold text-sm text-slate-900 dark:text-slate-100"
                    >
                        Tejco Global LLP
                    </td>
                </tr>
                <tr>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold w-[18%]">
                        Document Name:
                    </td>
                    <td
                        colSpan={3}
                        className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-medium"
                    >
                        {documentName}
                    </td>
                </tr>
                <tr>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold">
                        Document No. :
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono w-[28%]">
                        {docNo}
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold w-[16%]">
                        Page No.:
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono w-[20%]">
                        {pageNo}
                    </td>
                </tr>
                <tr>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold">
                        Issue No.:
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono">
                        {issueNo}
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold">
                        Revision No.:
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono">
                        {revisionNo}
                    </td>
                </tr>
                <tr>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold">
                        Issue Date:
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono">
                        {issueDate}
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-semibold">
                        Revision Date:
                    </td>
                    <td className="border border-slate-800 dark:border-slate-500 px-2.5 py-1 font-mono">
                        {revisionDate}
                    </td>
                </tr>
            </tbody>
        </table>
    )
}

interface SignoffFooterProps {
    labels?: [string, string, string]
    labelsOnBottom?: boolean
}

/**
 * Exact 3-column sign-off footer matching the Word templates.
 */
export function TejcoSignoffFooter({
    labels = ["Prepared By", "Reviewed By", "Approved By"],
    labelsOnBottom = false,
}: SignoffFooterProps) {
    return (
        <table className="w-full border-collapse border border-slate-800 dark:border-slate-500 text-xs mt-4">
            <tbody>
                {labelsOnBottom ? (
                    <>
                        <tr>
                            {labels.map((lbl) => (
                                <td
                                    key={lbl}
                                    className="border border-slate-800 dark:border-slate-500 h-10 w-1/3"
                                />
                            ))}
                        </tr>
                        <tr>
                            {labels.map((lbl) => (
                                <td
                                    key={lbl}
                                    className="border border-slate-800 dark:border-slate-500 px-3 py-1.5 font-semibold text-center"
                                >
                                    {lbl}
                                </td>
                            ))}
                        </tr>
                    </>
                ) : (
                    <>
                        <tr>
                            {labels.map((lbl) => (
                                <td
                                    key={lbl}
                                    className="border border-slate-800 dark:border-slate-500 px-3 py-1.5 font-semibold w-1/3"
                                >
                                    {lbl}
                                </td>
                            ))}
                        </tr>
                        <tr>
                            {labels.map((lbl) => (
                                <td
                                    key={lbl}
                                    className="border border-slate-800 dark:border-slate-500 h-10 w-1/3"
                                />
                            ))}
                        </tr>
                    </>
                )}
            </tbody>
        </table>
    )
}

interface RegisterTableProps {
    columns: ColumnDef[]
    rows: any[]
    headerBgClass?: string
    blankRowsCount?: number
    startDate?: string
    endDate?: string
}

/**
 * Shared bordered register table that renders the exact document columns
 * and displays blank register rows when there is no data so the form
 * format remains visible and printable.
 */
export function RegisterTable({
    columns,
    rows,
    headerBgClass = "bg-white dark:bg-slate-900",
    blankRowsCount = 8,
    startDate,
    endDate,
}: RegisterTableProps) {
    const displayRows =
        rows.length > 0
            ? rows
            : Array.from({ length: blankRowsCount }, () => ({}))

    return (
        <div className="space-y-2">
            {rows.length === 0 && (
                <p className="text-[11px] text-muted-foreground print:hidden">
                    No records found for the selected period
                    {startDate && endDate ? ` (${startDate} to ${endDate})` : ""} — showing blank register format.
                </p>
            )}
            <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-800 dark:border-slate-500 text-xs">
                    <thead>
                        <tr className={headerBgClass}>
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    style={{
                                        minWidth: col.minWidth,
                                        maxWidth: col.maxWidth,
                                    }}
                                    className={`border border-slate-800 dark:border-slate-500 px-2 py-2 font-bold text-slate-900 dark:text-slate-100 align-middle ${
                                        col.align === "right"
                                            ? "text-right"
                                            : col.align === "center"
                                              ? "text-center"
                                              : "text-left"
                                    } ${col.wrap ? "whitespace-normal break-words" : "whitespace-nowrap"}`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {displayRows.map((row, idx) => (
                            <tr key={idx} className="h-8">
                                {columns.map((col) => (
                                    <td
                                        key={col.key}
                                        style={{
                                            minWidth: col.minWidth,
                                            maxWidth: col.maxWidth,
                                        }}
                                        className={`border border-slate-800 dark:border-slate-500 px-2 py-1.5 align-top ${
                                            col.align === "right"
                                                ? "text-right"
                                                : col.align === "center"
                                                  ? "text-center"
                                                  : "text-left"
                                        } ${col.wrap ? "whitespace-normal break-words" : "whitespace-nowrap"}`}
                                    >
                                        {rows.length > 0 ? formatCell(row[col.key]) || "—" : ""}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

