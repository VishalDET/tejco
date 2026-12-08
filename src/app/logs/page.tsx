import * as React from "react"
import { useState, useEffect, useCallback, useMemo } from "react"
import {
  History,
  Search,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
  Clock,
  Eye,
  ArrowLeft,
  ArrowRight,
  Layers,
  Package,
  X,
} from "lucide-react"
import { Link } from "react-router-dom"
import { ColumnDef } from "@tanstack/react-table"
import {
  rolesApi,
  usersApi,
  warehousesApi,
  inventoryStockLogsApi,
  type RoleAuditLog,
  type StockLog,
} from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"
import { DataTable, type DataTableColumnMeta } from "@/components/common"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"

interface ParsedDiffItem {
  field: string
  oldVal: string
  newVal: string
}

interface EnrichedAuditLog {
  raw: RoleAuditLog
  userId: number
  userName: string
  userEmail?: string
  roleName: string
  tableName: string
  action: string
  timestamp: string
  summary: string
  diffs: ParsedDiffItem[]
}

function safeParseJson(raw?: string): Record<string, any> | null {
  if (!raw || typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed === "{}") return {}
  try {
    const parsed = JSON.parse(trimmed)
    return parsed && typeof parsed === "object" ? parsed : null
  } catch {
    return null
  }
}

function formatShortVal(val: any): string {
  if (val === null || val === undefined || val === "") return "—"
  if (typeof val === "boolean") return val ? "Yes" : "No"
  if (typeof val === "number") return String(val)
  if (typeof val === "string") return val.length > 60 ? `${val.slice(0, 60)}…` : val
  if (Array.isArray(val)) return `[${val.length} item${val.length === 1 ? "" : "s"}]`
  if (typeof val === "object") return JSON.stringify(val).slice(0, 60)
  return String(val)
}

function extractRecordLabel(obj: Record<string, any> | null): string {
  if (!obj) return ""
  const candidates = [
    obj.OrderNumber,
    obj.PINo,
    obj.QuotationNumber,
    obj.TransferNumber,
    obj.InvoiceNumber,
    obj.ProductName,
    obj.VendorName,
    obj.ClientName,
    obj.DoctorName,
    obj.Name,
    obj.name,
  ]
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim()
  }
  return ""
}

function computeDiffs(
  oldObj: Record<string, any> | null,
  newObj: Record<string, any> | null
): ParsedDiffItem[] {
  if (!oldObj && !newObj) return []
  const oldSafe = oldObj || {}
  const newSafe = newObj || {}
  const ignoreKeys = new Set(["UpdatedAt", "CreatedAt", "Variants", "LineItems", "Items", "Lots"])
  const keys = Array.from(new Set([...Object.keys(oldSafe), ...Object.keys(newSafe)]))
  const diffs: ParsedDiffItem[] = []

  for (const key of keys) {
    if (ignoreKeys.has(key)) continue
    const o = oldSafe[key]
    const n = newSafe[key]
    if (JSON.stringify(o) !== JSON.stringify(n)) {
      diffs.push({
        field: key,
        oldVal: formatShortVal(o),
        newVal: formatShortVal(n),
      })
    }
  }
  return diffs
}

function buildActivitySummary(log: RoleAuditLog): {
  summary: string
  diffs: ParsedDiffItem[]
} {
  const oldObj = safeParseJson(log.oldValues)
  const newObj = safeParseJson(log.newValues)
  const diffs = computeDiffs(oldObj, newObj)

  const table = log.tableName || log.roleName || "System"
  const action = String(log.action || "MODIFIED").toUpperCase()
  const recLabel = extractRecordLabel(newObj) || extractRecordLabel(oldObj)
  const recId = log.recordId && log.recordId !== "Unknown" ? `#${log.recordId}` : ""
  const target = [table, recId, recLabel ? `(${recLabel})` : ""].filter(Boolean).join(" ")

  if (log.details) {
    return { summary: log.details, diffs }
  }

  if (table === "Report" && action === "CREATE" && newObj) {
    const start = newObj.StartDate ? String(newObj.StartDate).slice(0, 10) : ""
    const end = newObj.EndDate ? String(newObj.EndDate).slice(0, 10) : ""
    const range = start && end ? ` (${start} to ${end})` : ""
    const client = newObj.ClientName ? ` for ${newObj.ClientName}` : ""
    return { summary: `Generated Report${range}${client}`, diffs }
  }

  if (action === "CREATE") {
    const client = newObj?.ClientName || newObj?.DoctorName || ""
    const status = newObj?.Status ? ` [${newObj.Status}]` : ""
    const extra = client && !recLabel.includes(client) ? ` for ${client}` : ""
    return { summary: `Created ${target}${extra}${status}`, diffs }
  }

  if (action === "UPDATE") {
    if (newObj?.NewStatus) {
      const prevStatus = oldObj?.Status ? `${oldObj.Status} → ` : ""
      return { summary: `Updated ${target}: Status ${prevStatus}${newObj.NewStatus}`, diffs }
    }
    const statusDiff = diffs.find((d) => d.field === "Status" || d.field === "OrderStatus")
    if (statusDiff) {
      return {
        summary: `Updated ${target}: ${statusDiff.field} (${statusDiff.oldVal} → ${statusDiff.newVal})`,
        diffs,
      }
    }
    if (diffs.length > 0) {
      const topFields = diffs
        .slice(0, 3)
        .map((d) => d.field)
        .join(", ")
      const more = diffs.length > 3 ? ` +${diffs.length - 3} more` : ""
      return { summary: `Updated ${target} (${topFields}${more})`, diffs }
    }
    return { summary: `Updated ${target}`, diffs }
  }

  if (action === "DELETE") {
    return { summary: `Deleted ${target}`, diffs }
  }

  return { summary: `${action} on ${target}`, diffs }
}

const STOCK_TRANSACTION_TYPES = [
  "INWARD",
  "DISPATCH",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "ADJUSTMENT",
  "RETURN",
  "OPENING_BALANCE",
]

export default function LogsPage() {
  const { isSuperAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState<"audit" | "stock">("audit")

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<RoleAuditLog[]>([])
  const [userMap, setUserMap] = useState<Map<number, { name: string; email?: string }>>(new Map())
  const [roleMap, setRoleMap] = useState<Map<number, string>>(new Map())
  const [auditLoading, setAuditLoading] = useState(true)
  const [auditError, setAuditError] = useState<string | null>(null)
  const [auditSearch, setAuditSearch] = useState("")
  const [userFilter, setUserFilter] = useState<string>("ALL")
  const [tableFilter, setTableFilter] = useState<string>("ALL")
  const [actionFilter, setActionFilter] = useState<string>("ALL")
  const [selectedAudit, setSelectedAudit] = useState<EnrichedAuditLog | null>(null)

  // Stock Logs State
  const [stockLogs, setStockLogs] = useState<StockLog[]>([])
  const [stockTotalCount, setStockTotalCount] = useState<number | null>(null)
  const [stockLoading, setStockLoading] = useState(false)
  const [stockError, setStockError] = useState<string | null>(null)
  const [stockPage, setStockPage] = useState(1)
  const [stockPageSize, setStockPageSize] = useState(15)
  const [stockSearch, setStockSearch] = useState("")
  const [stockTypeFilter, setStockTypeFilter] = useState<string>("all")
  const [stockWarehouseFilter, setStockWarehouseFilter] = useState<string>("all")
  const [stockStartDate, setStockStartDate] = useState("")
  const [stockEndDate, setStockEndDate] = useState("")
  const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([])

  const fetchAuditLogs = useCallback(async () => {
    if (!isSuperAdmin) return
    setAuditLoading(true)
    setAuditError(null)
    try {
      const [logsRes, usersRes, rolesRes] = await Promise.all([
        rolesApi.getAuditLogs(),
        usersApi.getAll().catch(() => []),
        rolesApi.getAll().catch(() => []),
      ])

      const rawUsers = Array.isArray(usersRes) ? usersRes : (usersRes as any)?.data || []
      const uMap = new Map<number, { name: string; email?: string }>()
      rawUsers.forEach((u: any) => {
        const id = Number(u.userId ?? u.id ?? 0)
        if (!id) return
        const fullName =
          `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
          u.fullName ||
          u.name ||
          u.userName ||
          (u.employeeId ? `User (${u.employeeId})` : `User #${id}`)
        uMap.set(id, { name: fullName, email: u.email })
      })
      setUserMap(uMap)

      const rawRoles = Array.isArray(rolesRes) ? rolesRes : (rolesRes as any)?.data || []
      const rMap = new Map<number, string>()
      rawRoles.forEach((r: any) => {
        const id = Number(r.roleId ?? r.id ?? 0)
        const name = r.roleName ?? r.name
        if (id && name) rMap.set(id, name)
      })
      setRoleMap(rMap)

      setAuditLogs(Array.isArray(logsRes) ? logsRes : [])
    } catch (err: any) {
      const msg = err?.message || "Failed to fetch audit logs"
      setAuditError(msg)
      toast.error(msg)
      setAuditLogs([])
    } finally {
      setAuditLoading(false)
    }
  }, [isSuperAdmin])

  const fetchWarehouses = useCallback(async () => {
    try {
      const list = await warehousesApi.getAll()
      const mapped = (Array.isArray(list) ? list : [])
        .map((w: any) => ({
          id: Number(w.warehouseId ?? w.id ?? 0),
          name: String(w.name || w.warehouseName || `Warehouse #${w.warehouseId || w.id}`),
        }))
        .filter((w) => w.id > 0)
      setWarehouses(mapped)
    } catch {
      setWarehouses([])
    }
  }, [])

  const fetchStockLogs = useCallback(async () => {
    if (!isSuperAdmin) return
    setStockLoading(true)
    setStockError(null)
    try {
      const res: any = await inventoryStockLogsApi.getAll({
        pageNumber: stockPage,
        pageSize: stockPageSize,
        warehouseId: stockWarehouseFilter !== "all" ? stockWarehouseFilter : undefined,
        transactionType: stockTypeFilter !== "all" ? stockTypeFilter : undefined,
        startDate: stockStartDate || undefined,
        endDate: stockEndDate || undefined,
      })

      const list: StockLog[] = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : []
      const total = typeof res?.totalCount === "number" ? res.totalCount : null

      setStockLogs(list)
      setStockTotalCount(total)
    } catch (err: any) {
      const msg = err?.message || "Failed to fetch stock logs"
      setStockError(msg)
      toast.error(msg)
      setStockLogs([])
      setStockTotalCount(null)
    } finally {
      setStockLoading(false)
    }
  }, [
    isSuperAdmin,
    stockPage,
    stockPageSize,
    stockWarehouseFilter,
    stockTypeFilter,
    stockStartDate,
    stockEndDate,
  ])

  useEffect(() => {
    fetchAuditLogs()
    fetchWarehouses()
  }, [fetchAuditLogs, fetchWarehouses])

  useEffect(() => {
    if (activeTab === "stock") {
      fetchStockLogs()
    }
  }, [activeTab, fetchStockLogs])

  // Enrich Audit Logs
  const enrichedAuditLogs = useMemo<EnrichedAuditLog[]>(() => {
    return auditLogs.map((log) => {
      const uid = Number(log.userId || 0)
      const rid = Number(log.roleId || 0)
      const userInfo = uid ? userMap.get(uid) : undefined
      const userName =
        userInfo?.name ||
        log.performedBy ||
        log.user ||
        (uid ? `User #${uid}` : "System")
      const roleName =
        (rid ? roleMap.get(rid) : undefined) ||
        log.roleName ||
        (rid ? `Role #${rid}` : "—")
      const activity = buildActivitySummary(log)

      return {
        raw: log,
        userId: uid,
        userName,
        userEmail: userInfo?.email,
        roleName,
        tableName: log.tableName || "System",
        action: String(log.action || "MODIFIED").toUpperCase(),
        timestamp: log.timestamp || log.createdAt || "",
        ...activity,
      }
    })
  }, [auditLogs, userMap, roleMap])

  const userOptions = useMemo(() => {
    const set = new Set<string>()
    enrichedAuditLogs.forEach((l) => l.userName && set.add(l.userName))
    return Array.from(set).sort()
  }, [enrichedAuditLogs])

  const tableOptions = useMemo(() => {
    const set = new Set<string>()
    enrichedAuditLogs.forEach((l) => l.tableName && set.add(l.tableName))
    return Array.from(set).sort()
  }, [enrichedAuditLogs])

  const actionOptions = useMemo(() => {
    const set = new Set<string>()
    enrichedAuditLogs.forEach((l) => l.action && set.add(l.action))
    return Array.from(set).sort()
  }, [enrichedAuditLogs])

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase()
    return enrichedAuditLogs.filter((item) => {
      if (userFilter !== "ALL" && item.userName !== userFilter) return false
      if (tableFilter !== "ALL" && item.tableName !== tableFilter) return false
      if (actionFilter !== "ALL" && item.action !== actionFilter) return false
      if (!q) return true
      return (
        item.userName.toLowerCase().includes(q) ||
        item.roleName.toLowerCase().includes(q) ||
        item.tableName.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        String(item.raw.recordId || "").toLowerCase().includes(q)
      )
    })
  }, [enrichedAuditLogs, auditSearch, userFilter, tableFilter, actionFilter])

  const filteredStockLogs = useMemo(() => {
    const q = stockSearch.trim().toLowerCase()
    if (!q) return stockLogs
    return stockLogs.filter((s) => {
      return (
        String(s.productName || "").toLowerCase().includes(q) ||
        String(s.variantName || "").toLowerCase().includes(q) ||
        String(s.lotNumber || "").toLowerCase().includes(q) ||
        String(s.referenceNumber || "").toLowerCase().includes(q) ||
        String(s.warehouseName || "").toLowerCase().includes(q) ||
        String(s.createdByName || "").toLowerCase().includes(q) ||
        String(s.remarks || "").toLowerCase().includes(q)
      )
    })
  }, [stockLogs, stockSearch])

  const actionBadgeClass = (action: string) => {
    switch (action) {
      case "CREATE":
        return "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
      case "UPDATE":
        return "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300"
      case "DELETE":
        return "bg-destructive/10 text-destructive border-destructive/30"
      default:
        return "bg-indigo-50/50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300"
    }
  }

  const stockTypeBadgeClass = (type: string) => {
    switch (type) {
      case "INWARD":
      case "TRANSFER_IN":
      case "RETURN":
      case "OPENING_BALANCE":
        return "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
      case "DISPATCH":
      case "TRANSFER_OUT":
        return "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
      case "ADJUSTMENT":
        return "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300"
      default:
        return "bg-muted text-muted-foreground border-border"
    }
  }

  // Audit Logs Columns with consistent alignment
  const auditColumns = useMemo<ColumnDef<EnrichedAuditLog, any>[]>(
    () => [
      {
        accessorKey: "timestamp",
        header: "Timestamp",
        meta: { align: "left", cellClassName: "whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 shrink-0 opacity-60" />
            <span>
              {row.original.timestamp ? new Date(row.original.timestamp).toLocaleString() : "—"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "userName",
        header: "User",
        meta: { align: "left" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="flex items-center gap-2 min-w-[140px]">
            <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-xs text-foreground truncate">{row.original.userName}</div>
              <div className="text-[11px] text-muted-foreground truncate">{row.original.roleName}</div>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "tableName",
        header: "Module",
        meta: { align: "left", cellClassName: "whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Badge variant="secondary" className="font-mono text-[11px] gap-1">
            <Layers className="h-3 w-3 opacity-70" />
            {row.original.tableName}
          </Badge>
        ),
      },
      {
        accessorKey: "action",
        header: "Action",
        meta: { align: "center", cellClassName: "whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={`text-[10px] font-mono uppercase ${actionBadgeClass(row.original.action)}`}
          >
            {row.original.action}
          </Badge>
        ),
      },
      {
        accessorKey: "summary",
        header: "Activity",
        meta: { align: "left", cellClassName: "min-w-[260px] max-w-md whitespace-normal" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <p className="text-xs text-foreground/90 break-words leading-relaxed">
            {row.original.summary}
          </p>
        ),
      },
      {
        id: "details",
        header: "Details",
        enableSorting: false,
        meta: { align: "right", cellClassName: "w-[70px]" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 cursor-pointer"
            title="View detailed changes"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedAudit(row.original)
            }}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    []
  )

  // Stock Logs Columns with consistent alignment
  const stockColumns = useMemo<ColumnDef<StockLog, any>[]>(
    () => [
      {
        accessorKey: "transactionDate",
        header: "Date & Time",
        meta: { align: "left", cellClassName: "whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => {
          const dt = row.original.transactionDate || row.original.createdAt
          return (
            <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0 opacity-60" />
              <span>{dt ? new Date(dt).toLocaleString() : "—"}</span>
            </div>
          )
        },
      },
      {
        accessorKey: "productName",
        header: "Product & Variant",
        meta: { align: "left", cellClassName: "min-w-[180px]" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="font-medium text-xs text-foreground truncate">
              {row.original.productName || `Product #${row.original.productId}`}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">
              {row.original.variantName || "Default"}
              {row.original.skuSuffix ? ` (${row.original.skuSuffix})` : ""}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "transactionType",
        header: "Type",
        meta: { align: "center", cellClassName: "whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={`text-[10px] font-mono uppercase ${stockTypeBadgeClass(row.original.transactionType)}`}
          >
            {row.original.transactionType || "—"}
          </Badge>
        ),
      },
      {
        accessorKey: "warehouseName",
        header: "Warehouse / Lot",
        meta: { align: "left", cellClassName: "min-w-[140px]" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="text-xs font-medium truncate">
              {row.original.warehouseName || `Warehouse #${row.original.warehouseId}`}
            </div>
            {row.original.lotNumber && (
              <div className="text-[11px] font-mono text-muted-foreground truncate">
                Lot: {row.original.lotNumber}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "quantityIn",
        header: "In",
        meta: { align: "right", cellClassName: "font-mono text-xs tabular-nums whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) =>
          row.original.quantityIn > 0 ? (
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              +{row.original.quantityIn}
            </span>
          ) : (
            <span className="text-muted-foreground">0</span>
          ),
      },
      {
        accessorKey: "quantityOut",
        header: "Out",
        meta: { align: "right", cellClassName: "font-mono text-xs tabular-nums whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) =>
          row.original.quantityOut > 0 ? (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              -{row.original.quantityOut}
            </span>
          ) : (
            <span className="text-muted-foreground">0</span>
          ),
      },
      {
        accessorKey: "balanceQuantity",
        header: "Balance",
        meta: { align: "right", cellClassName: "font-mono text-xs font-semibold tabular-nums whitespace-nowrap" } satisfies DataTableColumnMeta,
        cell: ({ row }) => <span>{row.original.balanceQuantity ?? 0}</span>,
      },
      {
        accessorKey: "referenceNumber",
        header: "Reference",
        meta: { align: "left", cellClassName: "min-w-[130px]" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="font-mono text-xs truncate">
              {row.original.referenceNumber || "—"}
            </div>
            {row.original.referenceType && (
              <div className="text-[10px] text-muted-foreground uppercase">
                {row.original.referenceType}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "createdByName",
        header: "By",
        meta: { align: "left", cellClassName: "min-w-[120px]" } satisfies DataTableColumnMeta,
        cell: ({ row }) => {
          const uid = Number(row.original.createdBy || 0)
          const resolvedName =
            row.original.createdByName ||
            (uid ? userMap.get(uid)?.name : undefined) ||
            (uid ? `User #${uid}` : "System")
          return (
            <div className="flex items-center gap-1.5 text-xs">
              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{resolvedName}</span>
            </div>
          )
        },
      },
    ],
    [userMap]
  )

  const hasAuditFilters =
    Boolean(auditSearch.trim()) ||
    userFilter !== "ALL" ||
    tableFilter !== "ALL" ||
    actionFilter !== "ALL"

  const hasStockFilters =
    Boolean(stockSearch.trim()) ||
    stockTypeFilter !== "all" ||
    stockWarehouseFilter !== "all" ||
    Boolean(stockStartDate) ||
    Boolean(stockEndDate)

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <Card className="max-w-md w-full text-center border-border shadow-md">
          <CardHeader className="flex flex-col items-center gap-3">
            <div className="h-14 w-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <CardTitle className="text-xl font-bold">Access Restricted</CardTitle>
            <CardDescription className="text-xs">
              System Logs are restricted to Super Admin only.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-muted/40 rounded-lg text-xs font-mono text-muted-foreground border">
              Role Required: Super Admin
            </div>
            <Button
              size="sm"
              variant="default"
              className="text-xs bg-indigo-600 hover:bg-indigo-700"
              render={<Link to="/" />}
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight">System Logs</h1>
            <Badge
              variant="outline"
              className="text-[11px] font-mono bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 gap-1"
            >
              <ShieldCheck className="h-3 w-3" />
              Super Admin Only
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Track user activity across all modules and monitor inventory stock movements.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={activeTab === "audit" ? fetchAuditLogs : fetchStockLogs}
          disabled={activeTab === "audit" ? auditLoading : stockLoading}
          className="cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              (activeTab === "audit" ? auditLoading : stockLoading) ? "animate-spin" : ""
            }`}
          />
          Refresh
        </Button>
      </div>

      {/* Tabs: Audit Logs vs Stock Logs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab((v as "audit" | "stock") || "audit")}>
        <TabsList className="w-fit">
          <TabsTrigger value="audit" className="gap-1.5 text-xs px-4 cursor-pointer">
            <History className="h-3.5 w-3.5" />
            <span>Audit Logs</span>
          </TabsTrigger>
          <TabsTrigger value="stock" className="gap-1.5 text-xs px-4 cursor-pointer">
            <Package className="h-3.5 w-3.5" />
            <span>Stock Logs</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: AUDIT LOGS */}
        <TabsContent value="audit" className="mt-4">
          <Card>
            <CardHeader className="py-4 border-b">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                <div className="space-y-1.5 lg:col-span-4">
                  <Label htmlFor="audit-search" className="text-xs font-medium text-muted-foreground">
                    Search Activity
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="audit-search"
                      type="search"
                      placeholder="User, module, order #, or details..."
                      className="pl-8 h-9 text-xs"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 lg:col-span-3">
                  <Label htmlFor="audit-user-filter" className="text-xs font-medium text-muted-foreground">
                    User
                  </Label>
                  <Select value={userFilter} onValueChange={(val) => setUserFilter(val || "ALL")}>
                    <SelectTrigger id="audit-user-filter" className="w-full h-9 text-xs">
                      <SelectValue placeholder="All Users" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">All Users</SelectItem>
                      {userOptions.map((u) => (
                        <SelectItem key={u} value={u} className="text-xs">
                          {u}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="audit-module-filter" className="text-xs font-medium text-muted-foreground">
                    Module
                  </Label>
                  <Select value={tableFilter} onValueChange={(val) => setTableFilter(val || "ALL")}>
                    <SelectTrigger id="audit-module-filter" className="w-full h-9 text-xs">
                      <SelectValue placeholder="All Modules" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">All Modules</SelectItem>
                      {tableOptions.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="audit-action-filter" className="text-xs font-medium text-muted-foreground">
                    Action
                  </Label>
                  <Select value={actionFilter} onValueChange={(val) => setActionFilter(val || "ALL")}>
                    <SelectTrigger id="audit-action-filter" className="w-full h-9 text-xs">
                      <SelectValue placeholder="All Actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">All Actions</SelectItem>
                      {actionOptions.map((act) => (
                        <SelectItem key={act} value={act} className="text-xs font-mono">
                          {act}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="lg:col-span-1 flex justify-end">
                  {hasAuditFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 text-xs text-muted-foreground hover:text-foreground w-full lg:w-auto"
                      onClick={() => {
                        setAuditSearch("")
                        setUserFilter("ALL")
                        setTableFilter("ALL")
                        setActionFilter("ALL")
                      }}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <DataTable
                data={filteredAuditLogs}
                columns={auditColumns}
                isLoading={auditLoading}
                error={auditError}
                onRetry={fetchAuditLogs}
                emptyTitle="No Audit Logs Found"
                emptyDescription="No audit logs match your current search or filter criteria."
                emptyIcon={<History className="h-9 w-9 text-muted-foreground/40" />}
                itemLabel="audit logs"
                getRowId={(row, idx) => String(row.raw.logId || row.raw.id || idx)}
                onRowClick={(row) => setSelectedAudit(row)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: STOCK LOGS */}
        <TabsContent value="stock" className="mt-4">
          <Card>
            <CardHeader className="py-4 border-b">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                <div className="space-y-1.5 lg:col-span-3">
                  <Label htmlFor="stock-search" className="text-xs font-medium text-muted-foreground">
                    Search Stock Logs
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="stock-search"
                      type="search"
                      placeholder="Product, lot #, reference #..."
                      className="pl-8 h-9 text-xs"
                      value={stockSearch}
                      onChange={(e) => setStockSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="stock-type-filter" className="text-xs font-medium text-muted-foreground">
                    Transaction Type
                  </Label>
                  <Select
                    value={stockTypeFilter}
                    onValueChange={(val) => {
                      setStockTypeFilter(val || "all")
                      setStockPage(1)
                    }}
                  >
                    <SelectTrigger id="stock-type-filter" className="w-full h-9 text-xs">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Types</SelectItem>
                      {STOCK_TRANSACTION_TYPES.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs font-mono">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="stock-warehouse-filter" className="text-xs font-medium text-muted-foreground">
                    Warehouse
                  </Label>
                  <Select
                    value={stockWarehouseFilter}
                    onValueChange={(val) => {
                      setStockWarehouseFilter(val || "all")
                      setStockPage(1)
                    }}
                  >
                    <SelectTrigger id="stock-warehouse-filter" className="w-full h-9 text-xs">
                      <SelectValue placeholder="All Warehouses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Warehouses</SelectItem>
                      {warehouses.map((w) => (
                        <SelectItem key={w.id} value={String(w.id)} className="text-xs">
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="stock-start-date" className="text-xs font-medium text-muted-foreground">
                    Start Date
                  </Label>
                  <Input
                    id="stock-start-date"
                    type="date"
                    className="h-9 text-xs"
                    value={stockStartDate}
                    onChange={(e) => {
                      setStockStartDate(e.target.value)
                      setStockPage(1)
                    }}
                  />
                </div>

                <div className="space-y-1.5 lg:col-span-2">
                  <Label htmlFor="stock-end-date" className="text-xs font-medium text-muted-foreground">
                    End Date
                  </Label>
                  <Input
                    id="stock-end-date"
                    type="date"
                    className="h-9 text-xs"
                    value={stockEndDate}
                    onChange={(e) => {
                      setStockEndDate(e.target.value)
                      setStockPage(1)
                    }}
                  />
                </div>

                <div className="lg:col-span-1 flex justify-end">
                  {hasStockFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 text-xs text-muted-foreground hover:text-foreground w-full lg:w-auto"
                      onClick={() => {
                        setStockSearch("")
                        setStockTypeFilter("all")
                        setStockWarehouseFilter("all")
                        setStockStartDate("")
                        setStockEndDate("")
                        setStockPage(1)
                      }}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <DataTable
                data={filteredStockLogs}
                columns={stockColumns}
                isLoading={stockLoading}
                error={stockError}
                onRetry={fetchStockLogs}
                emptyTitle="No Stock Logs Found"
                emptyDescription="No inventory movement logs match your current filters."
                emptyIcon={<Package className="h-9 w-9 text-muted-foreground/40" />}
                itemLabel="stock logs"
                getRowId={(row, idx) => String(row.logId || idx)}
                pagination={
                  stockTotalCount !== null
                    ? {
                        pageNumber: stockPage,
                        pageSize: stockPageSize,
                        totalCount: stockTotalCount,
                        onPageChange: setStockPage,
                        onPageSizeChange: (size) => {
                          setStockPageSize(size)
                          setStockPage(1)
                        },
                        itemLabel: "stock logs",
                      }
                    : undefined
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Audit Log Detail / Diff Dialog */}
      <Dialog open={!!selectedAudit} onOpenChange={(open) => !open && setSelectedAudit(null)}>
        <DialogContent className="w-[96vw] sm:max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <History className="h-5 w-5 text-indigo-600" />
              Activity Details {selectedAudit?.raw.logId ? `#${selectedAudit.raw.logId}` : ""}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {selectedAudit?.summary}
            </DialogDescription>
          </DialogHeader>

          {selectedAudit && (
            <div className="space-y-4 overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/40 border">
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground font-semibold">User</div>
                  <div className="font-medium mt-0.5">{selectedAudit.userName}</div>
                  {selectedAudit.userEmail && (
                    <div className="text-[11px] text-muted-foreground truncate">{selectedAudit.userEmail}</div>
                  )}
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground font-semibold">Role</div>
                  <div className="font-medium mt-0.5">{selectedAudit.roleName}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground font-semibold">Module / Record</div>
                  <div className="font-mono mt-0.5">
                    {selectedAudit.tableName}
                    {selectedAudit.raw.recordId && selectedAudit.raw.recordId !== "Unknown"
                      ? ` #${selectedAudit.raw.recordId}`
                      : ""}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground font-semibold">Timestamp</div>
                  <div className="font-mono mt-0.5">
                    {selectedAudit.timestamp
                      ? new Date(selectedAudit.timestamp).toLocaleString()
                      : "—"}
                  </div>
                </div>
              </div>

              {selectedAudit.diffs.length > 0 ? (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="w-[160px] text-xs">Field</TableHead>
                        <TableHead className="text-xs">Previous Value</TableHead>
                        <TableHead className="w-[24px]"></TableHead>
                        <TableHead className="text-xs">New Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedAudit.diffs.map((d) => (
                        <TableRow key={d.field}>
                          <TableCell className="font-mono font-semibold text-xs">{d.field}</TableCell>
                          <TableCell className="text-xs text-muted-foreground break-all">{d.oldVal}</TableCell>
                          <TableCell className="px-0 text-center">
                            <ArrowRight className="h-3 w-3 text-muted-foreground inline" />
                          </TableCell>
                          <TableCell className="text-xs font-medium text-foreground break-all">{d.newVal}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-4 rounded-lg border bg-muted/20 text-muted-foreground text-center">
                  No field-level differences recorded.
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
