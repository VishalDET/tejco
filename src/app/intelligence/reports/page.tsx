import * as React from "react"
import {
    FileText,
    Download,
    RefreshCw,
    Calendar,
    AlertCircle,
    Printer,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ReportFilterDto } from "@/lib/api"
import { executePrint } from "@/components/common/print/print-layout"
import {
    deriveColumns,
    exportCsv,
    toIsoDate,
    type ColumnDef,
    type ReportConfig,
    type ReportType,
} from "./types"
import {
    inwardMaterialRejectionConfig,
    InwardMaterialRejectionReport,
} from "./inward-material-rejection-record"
import {
    inwardRegisterConfig,
    InwardRegisterReport,
} from "./inward-register"
import {
    outwardRegisterConfig,
    OutwardRegisterReport,
} from "./outward-register"
import {
    customerComplaintRegisterConfig,
    CustomerComplaintRegisterReport,
} from "./customer-complaint-register"
import {
    customerListConfig,
    CustomerListReport,
} from "./customer-list"
import {
    salesReportConfig,
    SalesReport,
} from "./sales-report"

const REPORTS: ReportConfig[] = [
    inwardMaterialRejectionConfig,
    inwardRegisterConfig,
    outwardRegisterConfig,
    customerComplaintRegisterConfig,
    customerListConfig,
    salesReportConfig,
]

function ReportTypeCard({
    config,
    isSelected,
    onSelect,
}: {
    config: ReportConfig
    isSelected: boolean
    onSelect: () => void
}) {
    const Icon = config.icon
    return (
        <button
            onClick={onSelect}
            className={`
                group relative flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left
                transition-all duration-200 hover:shadow-md
                ${
                    isSelected
                        ? `${config.bgColor} ${config.borderColor} shadow-sm`
                        : "border-slate-200 dark:border-slate-800 bg-card hover:border-slate-300 dark:hover:border-slate-700"
                }
            `}
        >
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${config.bgColor}`}>
                <Icon className={`h-5 w-5 ${config.color}`} />
            </div>
            <div>
                <p className={`text-sm font-semibold ${isSelected ? config.color : "text-foreground"}`}>
                    {config.label}
                </p>
                {config.docNo && (
                    <p className="text-[10px] font-mono text-muted-foreground/70 mt-0.5">{config.docNo}</p>
                )}
                {config.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{config.description}</p>
                )}
            </div>
            {isSelected && (
                <span className={`absolute right-3 top-3 flex h-2 w-2 rounded-full ${config.color.replace("text-", "bg-")}`} />
            )}
        </button>
    )
}

function SkeletonTable() {
    return (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden animate-pulse">
            <div className="bg-slate-50 dark:bg-slate-900 px-4 py-3 flex gap-6">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-3.5 rounded bg-slate-200 dark:bg-slate-700" style={{ width: `${60 + i * 20}px` }} />
                ))}
            </div>
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="border-t border-slate-100 dark:border-slate-800 px-4 py-3 flex gap-6">
                    {Array.from({ length: 5 }).map((_, j) => (
                        <div key={j} className="h-3 rounded bg-slate-100 dark:bg-slate-800" style={{ width: `${50 + j * 18}px` }} />
                    ))}
                </div>
            ))}
        </div>
    )
}

export default function ReportsPage() {
    const today = new Date()
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

    const [selectedReport, setSelectedReport] = React.useState<ReportType>("inward-register")
    const [startDate, setStartDate] = React.useState<string>(toIsoDate(firstOfMonth))
    const [endDate, setEndDate] = React.useState<string>(toIsoDate(today))

    const [rows, setRows] = React.useState<any[] | null>(null)
    const [columns, setColumns] = React.useState<ColumnDef[]>([])
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState<string | null>(null)
    const [lastGenerated, setLastGenerated] = React.useState<string | null>(null)

    const selectedConfig = REPORTS.find((r) => r.id === selectedReport) ?? REPORTS[0]

    async function generateReport() {
        setLoading(true)
        setError(null)
        setRows(null)

        const startIso = startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : undefined
        const endIso = endDate ? new Date(`${endDate}T23:59:59.999Z`).toISOString() : undefined

        const filter: ReportFilterDto = {
            startDate: startIso,
            endDate: endIso,
            clientId: 0,
            clientName: "",
            categoryId: 0,
        }

        try {
            const data = await selectedConfig.fetchData(filter)
            setRows(data)
            setColumns(selectedConfig.columns ?? deriveColumns(data))
            setLastGenerated(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }))
        } catch (err: any) {
            setError(err?.message ?? "Failed to generate report. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const printContainerRef = React.useRef<HTMLDivElement>(null)

    function handlePrint() {
        if (!printContainerRef.current) {
            window.print()
            return
        }
        executePrint(printContainerRef.current, {
            documentTitle: selectedConfig.docNo
                ? `${selectedConfig.label} - ${selectedConfig.docNo}`
                : selectedConfig.label,
            pageOrientation: selectedConfig.pageOrientation,
            delayMs: 350,
        })
    }

    function handleExport() {
        if (!rows || rows.length === 0) return
        const filename = `${selectedReport}-${startDate}-to-${endDate}.csv`
        exportCsv(rows, columns, filename)
    }

    function renderSelectedReport(reportRows: any[]) {
        switch (selectedReport) {
            case "inward-material-rejection":
                return <InwardMaterialRejectionReport rows={reportRows} startDate={startDate} endDate={endDate} />
            case "inward-register":
                return <InwardRegisterReport rows={reportRows} startDate={startDate} endDate={endDate} />
            case "outward-register":
                return <OutwardRegisterReport rows={reportRows} startDate={startDate} endDate={endDate} />
            case "customer-complaint-register":
                return <CustomerComplaintRegisterReport rows={reportRows} startDate={startDate} endDate={endDate} />
            case "customer-list":
                return <CustomerListReport rows={reportRows} startDate={startDate} endDate={endDate} />
            case "sales":
                return <SalesReport rows={reportRows} startDate={startDate} endDate={endDate} derivedColumns={columns} />
        }
    }

    const documentReports = REPORTS.filter((r) => Boolean(r.docNo))
    const businessReports = REPORTS.filter((r) => !r.docNo)

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex items-start justify-between print:hidden">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
                    <p className="text-muted-foreground mt-1">
                        Generate business intelligence reports and quality registers for any date range.
                    </p>
                </div>
                {rows !== null && (
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
                            <Printer className="h-4 w-4" />
                            Print
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleExport}
                            disabled={rows.length === 0}
                            className="gap-2"
                        >
                            <Download className="h-4 w-4" />
                            Export CSV
                        </Button>
                    </div>
                )}
            </div>

            {/* Report type selector — Quality & Store Documents */}
            <div className="print:hidden">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                    Quality &amp; Store Documents
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {documentReports.map((r) => (
                        <ReportTypeCard
                            key={r.id}
                            config={r}
                            isSelected={selectedReport === r.id}
                            onSelect={() => {
                                setSelectedReport(r.id)
                                setRows(null)
                                setError(null)
                                setColumns(r.columns ?? [])
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Report type selector — Business Reports */}
            {businessReports.length > 0 && (
                <div className="print:hidden">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                        Business Reports
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {businessReports.map((r) => (
                            <ReportTypeCard
                                key={r.id}
                                config={r}
                                isSelected={selectedReport === r.id}
                                onSelect={() => {
                                    setSelectedReport(r.id)
                                    setRows(null)
                                    setError(null)
                                    setColumns([])
                                }}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Filter bar */}
            <Card className="border-slate-200 dark:border-slate-800 print:hidden">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        Date Range Filter
                    </CardTitle>
                    <CardDescription>
                        {selectedConfig.docNo && (
                            <span className="font-mono text-xs mr-2 text-muted-foreground/70">[{selectedConfig.docNo}]</span>
                        )}
                        Select a date range and generate the {selectedConfig.label}.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                Start Date
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                max={endDate}
                                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                End Date
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                min={startDate}
                                max={toIsoDate(today)}
                                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
                        <Button
                            onClick={generateReport}
                            disabled={loading || !startDate || !endDate}
                            className="gap-2"
                        >
                            {loading ? (
                                <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                                <FileText className="h-4 w-4" />
                            )}
                            {loading ? "Generating…" : "Generate Report"}
                        </Button>

                        {lastGenerated && !loading && (
                            <p className="text-xs text-muted-foreground self-end pb-1.5">
                                Last generated at {lastGenerated}
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Results */}
            {loading && <SkeletonTable />}

            {!loading && error && (
                <Card className="border-destructive/40 bg-destructive/5">
                    <CardContent className="flex items-center gap-3 py-5">
                        <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-destructive">Report generation failed</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{error}</p>
                        </div>
                        <Button variant="outline" size="sm" className="ml-auto" onClick={generateReport}>
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            )}

            {!loading && !error && rows !== null && (
                <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-0 pt-4 px-4 border-b border-slate-100 dark:border-slate-800 print:hidden">
                        <div className="flex items-center justify-between pb-3">
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-sm font-semibold">{selectedConfig.label}</CardTitle>
                                {selectedConfig.docNo && (
                                    <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                                        {selectedConfig.docNo}
                                    </Badge>
                                )}
                                <Badge variant="secondary" className="text-xs font-mono">
                                    {rows.length.toLocaleString()} rows
                                </Badge>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                                    {startDate} → {endDate}
                                </span>
                                <Button variant="outline" size="sm" onClick={handlePrint} className="h-8 gap-1.5 text-xs">
                                    <Printer className="h-3.5 w-3.5" />
                                    Print
                                </Button>
                                <Button variant="outline" size="sm" onClick={handleExport} disabled={rows.length === 0} className="h-8 gap-1.5 text-xs">
                                    <Download className="h-3.5 w-3.5" />
                                    CSV
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <div ref={printContainerRef} className="p-4 bg-background">
                        {renderSelectedReport(rows)}
                    </div>
                </Card>
            )}

            {/* Idle prompt */}
            {!loading && !error && rows === null && (
                <Card className="flex flex-col items-center justify-center py-16 border-dashed text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-full mb-4 ${selectedConfig.bgColor}`}>
                        <selectedConfig.icon className={`h-8 w-8 ${selectedConfig.color}`} />
                    </div>
                    <p className="text-sm font-medium">Ready to generate</p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                        Select a date range above and click <strong>Generate Report</strong> to pull data from the server.
                    </p>
                    {selectedConfig.docNo && (
                        <p className="text-[10px] font-mono text-muted-foreground/60 mt-2">
                            Document: {selectedConfig.docNo}
                        </p>
                    )}
                </Card>
            )}
        </div>
    )
}
