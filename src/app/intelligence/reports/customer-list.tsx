import * as React from "react"
import { Users } from "lucide-react"
import { reportsApi, type ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter, RegisterTable } from "./report-shell"
import { normalizeArrayResponse, type ColumnDef, type ReportConfig, type ReportViewProps } from "./types"

export const CUSTOMER_LIST_COLUMNS: ColumnDef[] = [
    { key: "srNo", label: "Sr. No.", minWidth: "70px", align: "center" },
    { key: "customerName", label: "Name of Customer", wrap: true, minWidth: "190px", maxWidth: "270px" },
    { key: "address", label: "Address", wrap: true, minWidth: "260px", maxWidth: "420px" },
    { key: "products", label: "Products", wrap: true, minWidth: "160px", maxWidth: "260px" },
    { key: "contactPerson", label: "Contact Person", wrap: true, minWidth: "150px", maxWidth: "220px" },
    { key: "contactNumber", label: "Contact Number", minWidth: "140px" },
]

function formatAddress(addr: any): string {
    if (!addr) return "—"
    if (typeof addr === "string") return addr
    if (typeof addr === "object") {
        const parts = [addr.street1, addr.street2, addr.city, addr.state, addr.pincode, addr.country].filter(Boolean)
        return parts.length > 0 ? parts.join(", ") : "—"
    }
    return String(addr)
}

export function mapCustomerListRows(items: any[]): any[] {
    if (!items || items.length === 0) return []
    let sr = 1
    return items.map((row) => ({
        srNo: sr++,
        customerName: row.name || row.clientName || row.company || "—",
        address: formatAddress(row.shippingAddress || row.billingAddress || row.address),
        products: Array.isArray(row.doctorSpeciality) && row.doctorSpeciality.length > 0
            ? row.doctorSpeciality.join(", ")
            : (row.clientType || row.productName || row.products || "—"),
        contactPerson: row.contactPerson || row.contacts?.[0]?.name || row.pickerName || "—",
        contactNumber: row.phone || row.contacts?.[0]?.phone || row.mobile || row.contactNumber || "—",
    }))
}

export const customerListConfig: ReportConfig = {
    id: "customer-list",
    label: "List of Customers",
    documentName: "List of Customers",
    docNo: "TGLLP/MRK/F/CL/01",
    description: "Master customer directory with addresses & contact details",
    icon: Users,
    color: "text-amber-600",
    bgColor: "bg-amber-50 dark:bg-amber-950/30",
    borderColor: "border-amber-200 dark:border-amber-800",
    pageOrientation: "portrait",
    columns: CUSTOMER_LIST_COLUMNS,
    fetchData: async (_filter: ReportFilterDto) => {
        const raw = await reportsApi.getCustomerList({
            pageNumber: 1,
            pageSize: 1000,
            sortBy: "ClientId",
            sortDir: "DESC",
        })
        return mapCustomerListRows(normalizeArrayResponse(raw))
    },
}

export function CustomerListReport({ rows, startDate, endDate }: ReportViewProps) {
    return (
        <div>
            <TejcoDocumentHeader
                documentName={customerListConfig.documentName}
                docNo={customerListConfig.docNo}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide uppercase text-slate-900 dark:text-slate-100">
                    List of Customers
                </h2>
            </div>
            <RegisterTable
                columns={CUSTOMER_LIST_COLUMNS}
                rows={rows}
                headerBgClass="bg-slate-50 dark:bg-slate-900/50"
                blankRowsCount={8}
                startDate={startDate}
                endDate={endDate}
            />
            <p className="text-xs text-muted-foreground mt-3 font-medium">
                Last Updated On: <span className="font-mono">{new Date().toLocaleDateString("en-IN")}</span>
            </p>
            <TejcoSignoffFooter
                labels={["Prepared By", "Reviewed By", "Approved By"]}
                labelsOnBottom={false}
            />
        </div>
    )
}

