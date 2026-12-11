import * as React from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  RefreshCw,
  CreditCard,
  Eye,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react"
import { accountsApi, clientsApi, PaymentSummaryData, RecordPaymentPayload } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"

const DEFAULT_MODES = ["Cash", "NEFT/RTGS", "IMPS", "UPI", "Cheque", "Card", "Bank Transfer"]
const DEFAULT_CURRENCIES = ["INR", "USD", "EUR", "GBP"]

const getCurrencySymbol = (currency?: string) => {
  if (!currency) return "₹"
  switch (currency.toUpperCase()) {
    case "USD": return "$"
    case "EUR": return "€"
    case "GBP": return "£"
    case "INR": return "₹"
    default: return currency + " "
  }
}

export default function OutstandingPaymentsPage() {
  const navigate = useNavigate()

  const [rows, setRows] = React.useState<PaymentSummaryData[]>([])
  const [totalCount, setTotalCount] = React.useState(0)
  const [loading, setLoading] = React.useState(true)

  const [pageNumber, setPageNumber] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [searchTerm, setSearchTerm] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [clientId, setClientId] = React.useState<string>("all")

  const [clients, setClients] = React.useState<{ id: string; name: string }[]>([])
  const [paymentModes, setPaymentModes] = React.useState<string[]>(DEFAULT_MODES)
  const [currencies, setCurrencies] = React.useState<string[]>(DEFAULT_CURRENCIES)

  // Quick Record Payment modal
  const [selectedOrder, setSelectedOrder] = React.useState<PaymentSummaryData | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [paymentMode, setPaymentMode] = React.useState("NEFT/RTGS")
  const [receivedAmount, setReceivedAmount] = React.useState("")
  const [receiptDate, setReceiptDate] = React.useState(() => new Date().toISOString().slice(0, 16))
  const [currency, setCurrency] = React.useState("INR")
  const [referenceNumber, setReferenceNumber] = React.useState("")
  const [remarks, setRemarks] = React.useState("")

  // Debounce searchTerm
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPageNumber(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchTerm])

  React.useEffect(() => {
    clientsApi
      .getAll({ pageNumber: 1, pageSize: 200 })
      .then((res: any) => {
        const list = res?.data || res?.items || (Array.isArray(res) ? res : [])
        if (Array.isArray(list)) {
          setClients(
            list.map((c: any) => ({
              id: String(c.clientId || c.id),
              name: c.name || c.clientName || `Client #${c.clientId || c.id}`,
            }))
          )
        }
      })
      .catch(() => {})

    accountsApi
      .getPaymentOptions()
      .then((res) => {
        const data = (res as any)?.data || res
        if (Array.isArray(data?.paymentModes) && data.paymentModes.length > 0) {
          setPaymentModes(data.paymentModes)
          setPaymentMode(data.paymentModes[0])
        }
        if (Array.isArray(data?.currencies) && data.currencies.length > 0) {
          setCurrencies(data.currencies)
        }
      })
      .catch(() => {})
  }, [])

  const fetchOutstanding = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await accountsApi.getOutstandingPayments({
        pageNumber,
        pageSize,
        searchTerm: debouncedSearch.trim() || undefined,
        clientId: clientId !== "all" ? Number(clientId) : undefined,
      })
      const rawData = (res as any)?.data
      const items = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.items)
          ? rawData.items
          : []
      const count = (res as any)?.totalCount ?? rawData?.totalCount ?? items.length
      setRows(items)
      setTotalCount(Number(count) || 0)
    } catch (err: any) {
      toast.error(err?.message || "Failed to load outstanding payments")
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [pageNumber, pageSize, debouncedSearch, clientId])

  React.useEffect(() => {
    fetchOutstanding()
  }, [fetchOutstanding])

  const openRecordModal = (row: PaymentSummaryData) => {
    setSelectedOrder(row)
    setReceivedAmount(row.outstandingBalance > 0 ? String(row.outstandingBalance) : "")
    setReceiptDate(new Date().toISOString().slice(0, 16))
    setCurrency(row.currency || "INR")
    setReferenceNumber("")
    setRemarks("")
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrder?.orderId) return
    const amt = parseFloat(receivedAmount)
    if (!amt || amt <= 0) {
      toast.error("Received amount must be greater than 0")
      return
    }

    setSubmitting(true)
    try {
      const payload: RecordPaymentPayload = {
        paymentMode,
        receivedAmount: amt,
        receiptDate: receiptDate ? new Date(receiptDate).toISOString() : new Date().toISOString(),
        currency: currency || selectedOrder.currency || "INR",
        referenceNumber: referenceNumber.trim() || undefined,
        remarks: remarks.trim() || undefined,
      }
      await accountsApi.recordSalesOrderPayment(selectedOrder.orderId, payload)
      toast.success("Payment recorded successfully")
      setSelectedOrder(null)
      fetchOutstanding()
    } catch (err: any) {
      toast.error(err?.message || "Failed to record payment")
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const pageOutstandingSum = rows.reduce((sum, r) => sum + (Number(r.outstandingBalance) || 0), 0)
  const pageReceivedSum = rows.reduce((sum, r) => sum + (Number(r.totalReceived) || 0), 0)

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-primary" />
            Outstanding Payments
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track pending balances across sales orders and linked proforma invoices.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOutstanding} disabled={loading} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">
              Outstanding Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">
              Received (Current Page)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              ₹{pageReceivedSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">
              Balance Due (Current Page)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              ₹{pageOutstandingSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search Order #, Invoice #, or Client..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <Select
                value={clientId}
                onValueChange={(val) => {
                  setClientId(val || "all")
                  setPageNumber(1)
                }}
              >
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="Filter by Client" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clients</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val) || 10)
                  setPageNumber(1)
                }}
              >
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 / page</SelectItem>
                  <SelectItem value="20">20 / page</SelectItem>
                  <SelectItem value="50">50 / page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order No</TableHead>
                <TableHead>Invoice No</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-right">Received</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading outstanding payments...
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-1">
                      <AlertCircle className="h-5 w-5 opacity-50" />
                      <span>No outstanding payments found.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const sym = getCurrencySymbol(row.currency)
                  const isPartial = ["25%", "50%", "75%"].includes(row.paymentStatus) || (row.paymentStatus || "").toLowerCase().includes("partial")
                  return (
                    <TableRow key={row.orderId || row.orderNumber}>
                      <TableCell className="font-mono font-semibold">
                        {row.orderNumber || `#${row.orderId}`}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.invoiceNumber || "—"}
                      </TableCell>
                      <TableCell className="font-medium">{row.clientName || "—"}</TableCell>
                      <TableCell className="text-right">
                        {sym}
                        {Number(row.totalAmount || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-right text-emerald-700 font-medium">
                        {sym}
                        {Number(row.totalReceived || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-right text-amber-700 font-bold">
                        {sym}
                        {Number(row.outstandingBalance || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            isPartial
                              ? "bg-blue-100 text-blue-800 border-none"
                              : "bg-amber-100 text-amber-800 border-none"
                          }
                        >
                          {row.paymentStatus || "Unpaid"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {row.orderId && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/sales/orders/${row.orderId}`)}
                              title="View Sales Order"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 text-xs"
                            onClick={() => openRecordModal(row)}
                          >
                            <Plus className="h-3.5 w-3.5" /> Record Payment
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t text-xs text-muted-foreground">
            <div>
              Page {pageNumber} of {totalPages} ({totalCount} total)
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pageNumber <= 1 || loading}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pageNumber >= totalPages || loading}
                onClick={() => setPageNumber((p) => p + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Record Payment Receipt</DialogTitle>
            <DialogDescription>
              {selectedOrder?.orderNumber} — {selectedOrder?.clientName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Mode *</Label>
                <Select value={paymentMode} onValueChange={(val) => setPaymentMode(val || "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentModes.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={(val) => setCurrency(val || "INR")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Received Amount *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={receivedAmount}
                  onChange={(e) => setReceivedAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Receipt Date</Label>
                <Input
                  type="datetime-local"
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Reference Number</Label>
              <Input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="UTR / Cheque / Transaction ID"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Payment notes"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSelectedOrder(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
