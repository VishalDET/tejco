import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Plus,
  Search,
  MoreHorizontal,
  FileEdit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Vendor } from "./types"
import { vendorsApi } from "@/lib/api"
import { VendorFormDialog } from "./vendor-form-dialog"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

export default function VendorsPage() {
  const navigate = useNavigate()
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setPageNumber(1)
    }, 400)
    return () => clearTimeout(handler)
  }, [searchQuery])

  const loadVendors = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await vendorsApi.getPaged({
        pageNumber,
        pageSize,
        searchTerm: debouncedSearch.trim() || undefined,
      })
      setVendors(Array.isArray(res.vendors) ? res.vendors : [])
      setTotalCount(typeof res.totalCount === "number" ? res.totalCount : 0)
    } catch (err: any) {
      console.error("Failed to load vendors:", err)
      toast.error(err?.message || "Failed to load vendors")
      setVendors([])
      setTotalCount(0)
    } finally {
      setIsLoading(false)
    }
  }, [pageNumber, pageSize, debouncedSearch])

  useEffect(() => {
    loadVendors()
  }, [loadVendors])

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null)

  const handleAddClick = () => {
    setSelectedVendor(null)
    setIsFormOpen(true)
  }

  const handleEditClick = (vendor: Vendor) => {
    setSelectedVendor(vendor)
    setIsFormOpen(true)
  }

  const handleViewDetailsClick = (vendor: Vendor) => {
    navigate(`/supply-chain/vendors/${vendor.id}`)
  }

  const handleDeleteClick = async (vendorId: string) => {
    if (confirm("Are you sure you want to delete this vendor? This action cannot be undone.")) {
      try {
        await vendorsApi.remove(vendorId)
        toast.success("Vendor deleted successfully")
        loadVendors()
      } catch (err: any) {
        console.error("Failed to delete vendor:", err)
        toast.error(err?.message || "Failed to delete vendor")
      }
    }
  }

  const handleSaveVendor = async (vendorToSave: Vendor) => {
    try {
      if (vendorToSave.id && vendorToSave.id !== "0") {
        await vendorsApi.update(vendorToSave.id, vendorToSave)
        toast.success("Vendor updated successfully")
      } else {
        await vendorsApi.create(vendorToSave)
        toast.success("Vendor created successfully")
      }
      loadVendors()
    } catch (err: any) {
      console.error("Failed to save vendor:", err)
      toast.error(err?.message || "Failed to save vendor")
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const currentPage = Math.min(pageNumber, totalPages)
  const startRow = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const endRow = Math.min(currentPage * pageSize, totalCount)

  const getPageNumbers = () => {
    const pages: (number | "...")[] = []
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, "...", totalPages)
    } else if (currentPage >= totalPages - 3) {
      pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages)
    }
    return pages
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Vendors
          </h1>
          <p className="text-muted-foreground">Manage your raw material suppliers and vendors.</p>
        </div>
        <Button onClick={handleAddClick} disabled={isLoading}>
          <Plus className="mr-2 h-4 w-4" />
          Add Vendor
        </Button>
      </div>

      <Card>
        <CardHeader className="py-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search vendors..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[180px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[80px]" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : vendors.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <h3 className="mt-4 text-lg font-semibold">No Vendors Found</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                No vendors match your search criteria or none have been added yet.
              </p>
              <Button onClick={handleAddClick}>Add Vendor</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vendors.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-foreground">{vendor.vendorName || vendor.name}</span>
                        {vendor.vendorPrefix && (
                          <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                            {vendor.vendorPrefix}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{vendor.contactPersonName || vendor.contactPerson || "-"}</span>
                        {(vendor.mobileNumber || vendor.phone) && (
                          <span className="text-xs text-muted-foreground font-mono">{vendor.mobileNumber || vendor.phone}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{vendor.email || "-"}</TableCell>
                    <TableCell className="font-mono text-xs">{vendor.gstin || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={vendor.status === "Active" ? "default" : "secondary"}>
                        {vendor.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleViewDetailsClick(vendor)}>
                            <Eye className="mr-2 h-4 w-4" /> View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditClick(vendor)}>
                            <FileEdit className="mr-2 h-4 w-4" /> Edit Vendor
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => handleDeleteClick(vendor.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Vendor
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 px-4 py-3 border-t text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <div>
                Showing <span className="font-semibold text-foreground">{startRow}</span> to{" "}
                <span className="font-semibold text-foreground">{endRow}</span> of{" "}
                <span className="font-semibold text-foreground">{totalCount}</span> vendors
              </div>

              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap">Rows per page</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    if (val) {
                      setPageSize(Number(val))
                      setPageNumber(1)
                    }
                  }}
                >
                  <SelectTrigger className="h-8 w-[72px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[10, 20, 30, 50, 100].map((size) => (
                      <SelectItem key={size} value={String(size)} className="text-xs">
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 w-full md:w-auto justify-center md:justify-end">
              <div className="text-xs text-muted-foreground font-medium mr-2 whitespace-nowrap bg-muted/40 px-2.5 py-1 rounded-md border">
                Page <span className="font-bold text-foreground">{totalCount === 0 ? 0 : currentPage}</span> of{" "}
                <span className="font-bold text-foreground">{totalCount === 0 ? 0 : totalPages}</span>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setPageNumber(1)}
                disabled={pageNumber <= 1 || isLoading || totalCount === 0}
                title="First page"
              >
                <ChevronsLeft className="h-4 w-4" />
                <span className="sr-only">First page</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber <= 1 || isLoading || totalCount === 0}
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="sr-only">Previous page</span>
              </Button>

              {totalCount > 0 && (
                <div className="hidden sm:flex items-center gap-1">
                  {getPageNumbers().map((p, idx) => {
                    if (p === "...") {
                      return (
                        <span key={`ellipsis-${idx}`} className="px-1 text-xs text-muted-foreground select-none">
                          ...
                        </span>
                      )
                    }
                    const pageNum = p as number
                    const isSelected = pageNum === currentPage
                    return (
                      <Button
                        key={pageNum}
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        disabled={isLoading}
                        className={`h-8 min-w-[32px] px-2 text-xs font-medium transition-all ${
                          isSelected
                            ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs font-semibold"
                            : "hover:bg-muted"
                        }`}
                        onClick={() => setPageNumber(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    )
                  })}
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                disabled={pageNumber >= totalPages || isLoading || totalCount === 0}
                title="Next page"
              >
                <ChevronRight className="h-4 w-4" />
                <span className="sr-only">Next page</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setPageNumber(totalPages)}
                disabled={pageNumber >= totalPages || isLoading || totalCount === 0}
                title="Last page"
              >
                <ChevronsRight className="h-4 w-4" />
                <span className="sr-only">Last page</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <VendorFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        vendor={selectedVendor}
        onSave={handleSaveVendor}
      />
    </div>
  )
}
