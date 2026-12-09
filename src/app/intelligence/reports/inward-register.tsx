import * as React from "react"
import { ArrowDownToLine } from "lucide-react"
import { reportsApi, type ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter, RegisterTable } from "./report-shell"
import { normalizeArrayResponse, type ColumnDef, type ReportConfig, type ReportViewProps } from "./types"

export const INWARD_REGISTER_COLUMNS: ColumnDef[] = [
    { key: "date", label: "DATE", minWidth: "95px" },
    { key: "supplierName", label: "SUPPLIER NAME", wrap: true, minWidth: "150px", maxWidth: "230px" },
    { key: "location", label: "LOCATION", wrap: true, minWidth: "110px", maxWidth: "180px" },
    { key: "grnNo", label: "GRN NO.", minWidth: "95px" },
    { key: "lotNo", label: "LOT NO.", minWidth: "95px" },
    { key: "productName", label: "PRODUCT NAME", wrap: true, minWidth: "160px", maxWidth: "240px" },
    { key: "testCertificateReceived", label: "TEST CERTIFICATE RECEIVED [YES/NO]", wrap: true, minWidth: "130px", maxWidth: "170px", align: "center" },
    { key: "qty", label: "QTY", minWidth: "70px", align: "right" },
    { key: "inKg", label: "IN/KG", minWidth: "75px", align: "center" },
    { key: "vehicleContainerNo", label: "VEHICLE/ CONTAINER NUMBER", wrap: true, minWidth: "120px", maxWidth: "170px" },
    { key: "driverName", label: "DRIVER'S NAME", wrap: true, minWidth: "115px", maxWidth: "160px" },
    { key: "inTime", label: "IN TIME", minWidth: "95px" },
    { key: "supervisorSignature", label: "SUPERVISOR'S SIGNATURE", wrap: true, minWidth: "120px", maxWidth: "160px" },
]

export function mapInwardRegisterRows(items: any[]): any[] {
    if (!items || items.length === 0) return []
    const flattened: any[] = []
    for (const row of items) {
        const subItems = Array.isArray(row.items) && row.items.length > 0 ? row.items : [row]
        for (const item of subItems) {
            flattened.push({
                date: row.orderDate || row.createdAt || "—",
                supplierName: row.vendorName || row.supplierName || "—",
                location: item.locationCode || row.warehouseName || "—",
                grnNo: row.orderNumber || row.grnNo || "—",
                lotNo: item.lotNumber || item.lotNo || "—",
                productName: item.productName || item.variantName || "—",
                testCertificateReceived: item.testCertificate ?? "YES",
                qty: item.receivedQty ?? item.expectedQty ?? item.qty ?? 0,
                inKg: item.unit || "NOS",
                vehicleContainerNo: row.vehicleNumber || "—",
                driverName: row.receiverName || row.driverName || "—",
                inTime: row.orderDate || row.createdAt || "—",
                supervisorSignature: "—",
            })
        }
    }
    return flattened
}

export const inwardRegisterConfig: ReportConfig = {
    id: "inward-register",
    label: "Inward Register",
    documentName: "Inward Register",
    docNo: "TGLLP/STR/F/IR/01",
    description: "Store inward register — supplier receipts, GRN, lot & QC status",
    icon: ArrowDownToLine,
    color: "text-violet-600",
    bgColor: "bg-violet-50 dark:bg-violet-950/30",
    borderColor: "border-violet-200 dark:border-violet-800",
    pageOrientation: "landscape",
    columns: INWARD_REGISTER_COLUMNS,
    fetchData: async (filter: ReportFilterDto) => {
        const raw = await reportsApi.getInwardRegister(filter)
        return mapInwardRegisterRows(normalizeArrayResponse(raw))
    },
}

export function InwardRegisterReport({ rows, startDate, endDate }: ReportViewProps) {
    return (
        <div>
            <TejcoDocumentHeader
                documentName={inwardRegisterConfig.documentName}
                docNo={inwardRegisterConfig.docNo}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide text-slate-900 dark:text-slate-100">
                    Inward Register
                </h2>
            </div>
            <RegisterTable
                columns={INWARD_REGISTER_COLUMNS}
                rows={rows}
                headerBgClass="bg-[#EAF1DD] dark:bg-emerald-950/40"
                blankRowsCount={13}
                startDate={startDate}
                endDate={endDate}
            />
            <TejcoSignoffFooter
                labels={["Prepared by", "Reviewed by", "Approved By"]}
                labelsOnBottom={false}
            />
        </div>
    )
}

