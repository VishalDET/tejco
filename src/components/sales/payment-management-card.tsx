import * as React from "react"
import { CreditCard, Plus, Loader2, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { accountsApi, PaymentRecord, PaymentSummaryData, RecordPaymentPayload } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

interface PaymentManagementCardProps {
  entityType: "proforma" | "order"
  entityId?: string | number | null
  defaultCurrency?: string
  fallbackTotalAmount?: number
  fallbackPaymentStatus?: string
  onPaymentRecorded?: (summary: PaymentSummaryData) => void
  onDraftPaymentsChange?: (payments: RecordPaymentPayload[]) => void
}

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

export function PaymentManagementCard({
  entityType,
  entityId,
  defaultCurrency = "INR",
  fallbackTotalAmount = 0,
  fallbackPaymentStatus = "Unpaid",
  onPaymentRecorded,
  onDraftPaymentsChange,
}: PaymentManagementCardProps) {
  const isDraftMode = !entityId || String(entityId) === "0"
  const [summary, setSummary] = React.useState<PaymentSummaryData | null>(null)
  const [draftPayments, setDraftPayments] = React.useState<RecordPaymentPayload[]>([])
  const [loading, setLoading] = React.useState(false)
  const [paymentModes, setPaymentModes] = React.useState<string[]>(DEFAULT_MODES)
  const [currencies, setCurrencies] = React.useState<string[]>(DEFAULT_CURRENCIES)

  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  const [paymentMode, setPaymentMode] = React.useState("NEFT/RTGS")
  const [receivedAmount, setReceivedAmount] = React.useState("")
  const [receiptDate, setReceiptDate] = React.useState(() => new Date().toISOString().slice(0, 16))
  const [currency, setCurrency] = React.useState(defaultCurrency || "INR")
  const [referenceNumber, setReferenceNumber] = React.useState("")
  const [remarks, setRemarks] = React.useState("")

  const fetchPayments = React.useCallback(async () => {
    if (isDraftMode || !entityId) return
    setLoading(true)
    try {
      const res =
        entityType === "proforma"
          ? await accountsApi.getProformaPayments(entityId)
          : await accountsApi.getSalesOrderPayments(entityId)
      const data = (res as any)?.data || res
      if (data && typeof data === "object") {
        setSummary(data)
        if (data.currency) setCurrency(data.currency)
      }
    } catch {
      // Endpoint may return 404/empty if no payments yet; keep fallback display
    } finally {
      setLoading(false)
    }
  }, [entityId, entityType])

  React.useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  React.useEffect(() => {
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

  const totalAmount = summary?.totalAmount ?? fallbackTotalAmount
  const draftReceived = draftPayments.reduce((sum, p) => sum + (Number(p.receivedAmount) || 0), 0)
  const totalReceived = isDraftMode ? draftReceived : (summary?.totalReceived ?? 0)
  const outstandingBalance = isDraftMode
    ? Math.max(0, totalAmount - totalReceived)
    : (summary?.outstandingBalance ?? Math.max(0, totalAmount - totalReceived))
  const paymentStatus = isDraftMode
    ? (() => {
        if (totalReceived <= 0) return "Unpaid"
        if (totalAmount <= 0) return "25%"
        const pct = (totalReceived / totalAmount) * 100
        if (pct >= 100) return "Paid"
        if (pct >= 75) return "75%"
        if (pct >= 50) return "50%"
        return "25%"
      })()
    : (summary?.paymentStatus || fallbackPaymentStatus)
  const activeCurrency = summary?.currency || defaultCurrency || "INR"
  const sym = getCurrencySymbol(activeCurrency)
  const payments: PaymentRecord[] = isDraftMode
    ? draftPayments.map((p, idx) => ({
        paymentId: idx + 1,
        paymentMode: p.paymentMode,
        receivedAmount: p.receivedAmount,
        receiptDate: p.receiptDate || new Date().toISOString(),
        currency: p.currency || activeCurrency,
        paymentStatus,
        referenceNumber: p.referenceNumber,
        remarks: p.remarks,
      }))
    : (summary?.payments || [])

  const openRecordDialog = () => {
    setReceivedAmount(outstandingBalance > 0 ? String(outstandingBalance) : "")
    setReceiptDate(new Date().toISOString().slice(0, 16))
    setCurrency(activeCurrency)
    setReferenceNumber("")
    setRemarks("")
    setIsDialogOpen(true)
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(receivedAmount)
    if (!amt || amt <= 0) {
      toast.error("Received amount must be greater than 0")
      return
    }
    if (!paymentMode) {
      toast.error("Please select a payment mode")
      return
    }

    setSubmitting(true)
    try {
      const payload: RecordPaymentPayload = {
        paymentMode,
        receivedAmount: amt,
        receiptDate: receiptDate ? new Date(receiptDate).toISOString() : new Date().toISOString(),
        currency: currency || activeCurrency,
        referenceNumber: referenceNumber.trim() || undefined,
        remarks: remarks.trim() || undefined,
      }

      if (isDraftMode || !entityId) {
        const next = [...draftPayments, payload]
        setDraftPayments(next)
        onDraftPaymentsChange?.(next)
        toast.success("Payment added (will be saved with the document)")
        setIsDialogOpen(false)
        return
      }

      if (entityType === "proforma") {
        await accountsApi.recordProformaPayment(entityId, payload)
      } else {
        await accountsApi.recordSalesOrderPayment(entityId, payload)
      }

      toast.success("Payment recorded successfully")
      setIsDialogOpen(false)

      const refreshed =
        entityType === "proforma"
          ? await accountsApi.getProformaPayments(entityId)
          : await accountsApi.getSalesOrderPayments(entityId)
      const data = (refreshed as any)?.data || refreshed
      if (data && typeof data === "object") {
        setSummary(data)
        onPaymentRecorded?.(data)
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to record payment")
    } finally {
      setSubmitting(false)
    }
  }

  const isPaid = paymentStatus.toLowerCase() === "paid"
  const isPartial = ["25%", "50%", "75%"].includes(paymentStatus) || paymentStatus.toLowerCase().includes("partial")

  return (
    <>
      <Card
        className={
          isPaid
            ? "border-emerald-200 bg-emerald-50/10 shadow-sm"
            : isPartial
              ? "border-blue-200 bg-blue-50/10 shadow-sm"
              : "border-amber-200 bg-amber-50/10 shadow-sm"
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center justify-between font-bold">
            <span className="flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-slate-500" />
              Payment Management
            </span>
            <Badge
              variant={isPaid ? "default" : "secondary"}
              className={
                isPaid
                  ? "bg-emerald-500 text-white"
                  : isPartial
                    ? "bg-blue-100 text-blue-800 border-none"
                    : "bg-amber-100 text-amber-800 border-none"
              }
            >
              {isPaid ? (
                <CheckCircle2 className="h-3 w-3 mr-1" />
              ) : isPartial ? (
                <Clock className="h-3 w-3 mr-1" />
              ) : (
                <AlertCircle className="h-3 w-3 mr-1" />
              )}
              {paymentStatus}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded bg-white border border-slate-100">
              <div className="text-[10px] text-muted-foreground uppercase font-semibold">Received</div>
              <div className="font-bold text-emerald-700 mt-0.5">
                {sym}{totalReceived.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-slate-100">
              <div className="text-[10px] text-muted-foreground uppercase font-semibold">Balance</div>
              <div className="font-bold text-amber-700 mt-0.5">
                {sym}{outstandingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {!isPaid && (
            <Button
              type="button"
              size="sm"
              className="w-full h-8 text-xs gap-1.5"
              onClick={openRecordDialog}
            >
              <Plus className="h-3.5 w-3.5" /> Record Payment
            </Button>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-3 text-xs text-muted-foreground gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading payments...
            </div>
          ) : payments.length > 0 ? (
            <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
              <div className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
                Payment History ({payments.length})
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {payments.map((p) => (
                  <div
                    key={p.paymentId}
                    className="p-2 rounded border border-slate-200 bg-white text-[11px] space-y-0.5"
                  >
                    <div className="flex justify-between items-center font-semibold">
                      <span className="text-slate-800">{p.paymentMode}</span>
                      <span className="text-emerald-700">
                        {getCurrencySymbol(p.currency || activeCurrency)}
                        {Number(p.receivedAmount || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                      <span>{p.receiptDate ? new Date(p.receiptDate).toLocaleDateString("en-GB") : "-"}</span>
                      {p.referenceNumber && <span className="font-mono">Ref: {p.referenceNumber}</span>}
                    </div>
                    {p.remarks && <div className="text-[10px] text-slate-500 italic">{p.remarks}</div>}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-muted-foreground text-center py-1">
              No payment receipts recorded yet.
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Record Payment Receipt</DialogTitle>
            <DialogDescription>
              Record an advance or balance payment against this{" "}
              {entityType === "proforma" ? "Proforma Invoice" : "Sales Order"}.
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
                  placeholder="0.00"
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
              <Label>Reference Number (UTR / Cheque / Txn ID)</Label>
              <Input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g., UTR98237492834"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g., Advance against Proforma"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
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
    </>
  )
}
