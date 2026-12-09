import * as React from "react"
import { ClipboardList } from "lucide-react"
import { reportsApi, type ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter, RegisterTable } from "./report-shell"
import { normalizeArrayResponse, type ColumnDef, type ReportConfig, type ReportViewProps } from "./types"

export const INWARD_MATERIAL_REJECTION_COLUMNS: ColumnDef[] = [
    { key: "srNo", label: "Sr. No.", minWidth: "55px", align: "center" },
    { key: "date", label: "Date", minWidth: "95px" },
    { key: "inwardMaterialName", label: "Name of the Inward Material", wrap: true, minWidth: "160px", maxWidth: "240px" },
    { key: "supplierName", label: "Supplier Name", wrap: true, minWidth: "150px", maxWidth: "220px" },
    { key: "poNo", label: "P.O. No.", minWidth: "90px" },
    { key: "poDate", label: "P.O. Date", minWidth: "95px" },
    { key: "inwardMaterialQty", label: "Inward Material Quantity", wrap: true, minWidth: "95px", align: "right" },
    { key: "conditionOnReceipt", label: "Condition of Product when received", wrap: true, minWidth: "130px", maxWidth: "190px" },
    { key: "acceptedQty", label: "Accepted Quantity", wrap: true, minWidth: "90px", align: "right" },
    { key: "rejectedQty", label: "Rejected Quantity", wrap: true, minWidth: "90px", align: "right" },
    { key: "checkedBy", label: "Checked By", minWidth: "100px" },
    { key: "verifiedBy", label: "Verified By", minWidth: "100px" },
    { key: "reasonForRejection", label: "Reason for Rejection", wrap: true, minWidth: "150px", maxWidth: "240px" },
]

export function mapInwardMaterialRejectionRows(items: any[]): any[] {
    if (!items || items.length === 0) return []
    const flattened: any[] = []
    let sr = 1
    for (const row of items) {
        const subItems = Array.isArray(row.items) && row.items.length > 0 ? row.items : [row]
        for (const item of subItems) {
            const expected = item.expectedQty ?? item.quantity ?? 0
            const received = item.receivedQty ?? expected
            const rejected = Math.max(0, expected - received)
            flattened.push({
                srNo: sr++,
                date: row.orderDate || row.createdAt || "—",
                inwardMaterialName: item.productName || item.variantName || "—",
                supplierName: row.vendorName || row.supplierName || "—",
                poNo: row.purchaseOrderId ? `PO-${row.purchaseOrderId}` : (row.orderNumber || "—"),
                poDate: row.orderDate || "—",
                inwardMaterialQty: expected,
                conditionOnReceipt: rejected > 0 ? "Damaged / Rejected" : "Accepted",
                acceptedQty: received,
                rejectedQty: rejected,
                checkedBy: row.receiverName || "—",
                verifiedBy: "—",
                reasonForRejection: rejected > 0 ? "Damaged in transit / QC check failure" : "—",
            })
        }
    }
    return flattened
}

export const inwardMaterialRejectionConfig: ReportConfig = {
    id: "inward-material-rejection",
    label: "Inward Material Rejection Record",
    documentName: "Inward Material Rejection record",
    docNo: "TGLLP/QC/F/IMRR/04",
    description: "QC rejection log — accepted & rejected inward quantities with reasons",
    icon: ClipboardList,
    color: "text-rose-600",
    bgColor: "bg-rose-50 dark:bg-rose-950/30",
    borderColor: "border-rose-200 dark:border-rose-800",
    pageOrientation: "landscape",
    columns: INWARD_MATERIAL_REJECTION_COLUMNS,
    fetchData: async (filter: ReportFilterDto) => {
        const raw = await reportsApi.getInwardMaterialRejection(filter)
        return mapInwardMaterialRejectionRows(normalizeArrayResponse(raw))
    },
}

export function InwardMaterialRejectionReport({ rows, startDate, endDate }: ReportViewProps) {
    return (
        <div>
            <TejcoDocumentHeader
                documentName={inwardMaterialRejectionConfig.documentName}
                docNo={inwardMaterialRejectionConfig.docNo}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide uppercase text-slate-900 dark:text-slate-100">
                    INWARD MATERIAL REJECTION RECORD
                </h2>
            </div>
            <RegisterTable
                columns={INWARD_MATERIAL_REJECTION_COLUMNS}
                rows={rows}
                headerBgClass="bg-[#E2EFD9] dark:bg-emerald-950/40"
                blankRowsCount={8}
                startDate={startDate}
                endDate={endDate}
            />
            <TejcoSignoffFooter
                labels={["PREPARED BY", "REVIEWED BY", "APPROVED BY"]}
                labelsOnBottom={true}
            />
        </div>
    )
}

