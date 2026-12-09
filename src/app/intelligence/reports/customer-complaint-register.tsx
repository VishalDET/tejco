import * as React from "react"
import { MessageSquareWarning } from "lucide-react"
import type { ReportFilterDto } from "@/lib/api"
import { TejcoDocumentHeader, TejcoSignoffFooter, RegisterTable } from "./report-shell"
import type { ColumnDef, ReportConfig, ReportViewProps } from "./types"

export const CUSTOMER_COMPLAINT_REGISTER_COLUMNS: ColumnDef[] = [
    { key: "srNo", label: "Sr.No", minWidth: "60px", align: "center" },
    { key: "date", label: "Date", minWidth: "100px" },
    { key: "clientName", label: "Client Name", wrap: true, minWidth: "170px", maxWidth: "240px" },
    { key: "complaint", label: "Complaint", wrap: true, minWidth: "200px", maxWidth: "300px" },
    { key: "rootCause", label: "Root cause", wrap: true, minWidth: "180px", maxWidth: "280px" },
    { key: "actionTaken", label: "Action Taken", wrap: true, minWidth: "180px", maxWidth: "280px" },
    { key: "status", label: "Closed/Not Closed", wrap: true, minWidth: "120px", align: "center" },
    { key: "responsibility", label: "Responsibility", wrap: true, minWidth: "140px", maxWidth: "200px" },
]

export const customerComplaintRegisterConfig: ReportConfig = {
    id: "customer-complaint-register",
    label: "Customer Complaint Register",
    documentName: "Customers Complaint Register",
    docNo: "TGLLP/MRK/F/CCR/03",
    description: "Customer complaint log — root cause, corrective action & closure status",
    icon: MessageSquareWarning,
    color: "text-orange-600",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-200 dark:border-orange-800",
    pageOrientation: "landscape",
    columns: CUSTOMER_COMPLAINT_REGISTER_COLUMNS,
    fetchData: async (_filter: ReportFilterDto) => {
        // No dedicated backend endpoint for customer complaints yet;
        // returns [] so the exact register format is always rendered.
        return []
    },
}

export function CustomerComplaintRegisterReport({ rows, startDate, endDate }: ReportViewProps) {
    return (
        <div>
            <TejcoDocumentHeader
                documentName={customerComplaintRegisterConfig.documentName}
                docNo={customerComplaintRegisterConfig.docNo}
            />
            <div className="text-center my-3">
                <h2 className="text-base font-bold tracking-wide uppercase text-slate-900 dark:text-slate-100">
                    CUSTOMER COMPLAINT REGISTER
                </h2>
            </div>
            <RegisterTable
                columns={CUSTOMER_COMPLAINT_REGISTER_COLUMNS}
                rows={rows}
                headerBgClass="bg-white dark:bg-slate-900"
                blankRowsCount={10}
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

