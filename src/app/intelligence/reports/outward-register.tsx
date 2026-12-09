import * as React from "react"
import { Truck } from "lucide-react"
import { reportsApi, type ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter, RegisterTable } from "./report-shell"
import { normalizeArrayResponse, type ColumnDef, type ReportConfig, type ReportViewProps } from "./types"

export const OUTWARD_REGISTER_COLUMNS: ColumnDef[] = [
    { key: "customerName", label: "CUSTOMER NAME", wrap: true, minWidth: "150px", maxWidth: "230px" },
    { key: "lotNo", label: "LOT NO.", minWidth: "95px" },
    { key: "productName", label: "PRODUCT NAME", wrap: true, minWidth: "160px", maxWidth: "250px" },
    { key: "quantity", label: "QUANTITY", minWidth: "85px", align: "right" },
    { key: "orderGivenBy", label: "ORDER GIVEN BY", wrap: true, minWidth: "120px", maxWidth: "180px" },
    { key: "deliveryTo", label: "DELIVERY TO", wrap: true, minWidth: "150px", maxWidth: "240px" },
    { key: "vehicleContainerNo", label: "VEHICLE /CONTAINER NUMBER", wrap: true, minWidth: "130px", maxWidth: "180px" },
    { key: "driverNameMobile", label: "DRIVER'S NAME & MOBILE NO.", wrap: true, minWidth: "150px", maxWidth: "210px" },
    { key: "outTime", label: "OUT TIME", minWidth: "95px" },
    { key: "grnNo", label: "GRN No.", minWidth: "100px" },
    { key: "supervisorSignature", label: "SUPERVISOR'S SIGNATURE", wrap: true, minWidth: "120px", maxWidth: "160px" },
]

export function mapOutwardRegisterRows(items: any[]): any[] {
    if (!items || items.length === 0) return []
    const flattened: any[] = []
    for (const row of items) {
        const subItems = Array.isArray(row.items) && row.items.length > 0 ? row.items : [row]
        for (const item of subItems) {
            flattened.push({
                customerName: row.clientName || row.customerName || item.clientName || "—",
                lotNo: item.lotNumber || item.lotNo || row.lotNumber || "—",
                productName: item.productName || item.variantName || row.productName || "—",
                quantity: item.scannedQty ?? item.orderedQty ?? item.quantity ?? row.quantity ?? 0,
                orderGivenBy: row.pickerName || row.orderNumber || "—",
                deliveryTo: row.shippingAddress || row.clientName || "—",
                vehicleContainerNo: row.vehicleNumber || row.vehicleContainerNo || "—",
                driverNameMobile: row.driverName ? `${row.driverName} ${row.driverPhone || ""}`.trim() : "—",
                outTime: row.orderDate || row.createdAt || "—",
                grnNo: row.orderNumber || row.grnNo || "—",
                supervisorSignature: "—",
            })
        }
    }
    return flattened
}

export const outwardRegisterConfig: ReportConfig = {
    id: "outward-register",
    label: "Outward Register",
    documentName: "Outward Register",
    docNo: "TGLLP/STR/F/OR/02",
    description: "Store outward dispatch register — lot, vehicle, driver & delivery log",
    icon: Truck,
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
    borderColor: "border-blue-200 dark:border-blue-800",
    pageOrientation: "landscape",
    columns: OUTWARD_REGISTER_COLUMNS,
    fetchData: async (filter: ReportFilterDto) => {
        const raw = await reportsApi.getOutwardRegister(filter)
        return mapOutwardRegisterRows(normalizeArrayResponse(raw))
    },
}

export function OutwardRegisterReport({ rows, startDate, endDate }: ReportViewProps) {
    return (
        <div>
            <TejcoDocumentHeader
                documentName={outwardRegisterConfig.documentName}
                docNo={outwardRegisterConfig.docNo}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide text-slate-900 dark:text-slate-100">
                    Outward Register
                </h2>
            </div>
            <RegisterTable
                columns={OUTWARD_REGISTER_COLUMNS}
                rows={rows}
                headerBgClass="bg-white dark:bg-slate-900"
                blankRowsCount={12}
                startDate={startDate}
                endDate={endDate}
            />
            <TejcoSignoffFooter
                labels={["Prepared By", "Reviewed By", "Approved By"]}
                labelsOnBottom={false}
            />
        </div>
    )
}

