"use client"

import * as React from "react"
import { Search, FlaskConical, RefreshCw, ArrowUpFromLine, AlertCircle, CheckCircle2, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  integrationLISApi,
  type IntegrationLabResult,
} from "@/lib/api"

export default function IntegrationLISPage() {
  const [results, setResults] = React.useState<IntegrationLabResult[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [selectedResult, setSelectedResult] = React.useState<IntegrationLabResult | null>(null)

  const fetchData = async () => {
    setIsLoading(true)
    const res = await integrationLISApi.list()
    if (res.data) setResults(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const handleSync = async (id: string) => {
    const res = await integrationLISApi.sync(id)
    if (res.error) toast.error("Sync ไม่สำเร็จ: " + res.error)
    else {
      toast.success("Sync ผล Lab เข้า OPD สำเร็จ")
      fetchData()
    }
  }

  const filtered = results.filter((r) => {
    const q = search.toLowerCase()
    return (
      r.testName.toLowerCase().includes(q) ||
      r.patientHn.toLowerCase().includes(q) ||
      r.externalId.toLowerCase().includes(q) ||
      r.testCode?.toLowerCase().includes(q)
    )
  })

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>ผล Lab จาก LIS</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FlaskConical className="h-5 w-5" /> ผลตรวจ Lab จาก LIS ({filtered.length})
          </h2>
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="mr-2 h-4 w-4" /> รีเฟรช
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ค้นหา ชื่อ test, HN, external ID..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>HN</TableHead>
                <TableHead>Test Name</TableHead>
                <TableHead>ผลตรวจ</TableHead>
                <TableHead>ค่าปกติ</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>Synced</TableHead>
                <TableHead>วันที่ตรวจ</TableHead>
                <TableHead className="w-28"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">ยังไม่มีผล Lab จาก LIS</TableCell></TableRow>
              ) : (
                filtered.map((r) => (
                  <TableRow key={r.id} className={r.isAbnormal ? "bg-red-50/50" : ""}>
                    <TableCell className="font-mono text-sm">{r.patientHn || "—"}</TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium">{r.testName}</span>
                        {r.testCode && <span className="ml-1 text-xs text-muted-foreground">({r.testCode})</span>}
                      </div>
                      <span className="text-xs text-muted-foreground">{r.testCategory}</span>
                    </TableCell>
                    <TableCell>
                      <span className={r.isAbnormal ? "font-bold text-red-600" : ""}>
                        {r.resultValue}
                      </span>
                      {r.resultUnit && <span className="ml-1 text-xs text-muted-foreground">{r.resultUnit}</span>}
                      {r.isAbnormal && <AlertCircle className="inline ml-1 h-3.5 w-3.5 text-red-500" />}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.normalRange || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "final" ? "default" : "secondary"}>{r.status}</Badge>
                    </TableCell>
                    <TableCell>
                      {r.syncedToOpd ? (
                        <Badge variant="outline" className="text-green-600 border-green-300">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Synced
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-orange-500 border-orange-300">รอ sync</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.performedAt ? new Date(r.performedAt).toLocaleDateString("th-TH") : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedResult(r)} title="ดูรายละเอียด">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {!r.syncedToOpd && r.patientId && (
                          <Button variant="ghost" size="icon" className="text-blue-600" onClick={() => handleSync(r.id)} title="Sync เข้า OPD">
                            <ArrowUpFromLine className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selectedResult} onOpenChange={() => setSelectedResult(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>รายละเอียดผล Lab</DialogTitle>
          </DialogHeader>
          {selectedResult && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">External ID:</span> <span className="font-mono">{selectedResult.externalId}</span></div>
                <div><span className="text-muted-foreground">HN:</span> <span className="font-mono">{selectedResult.patientHn}</span></div>
                <div><span className="text-muted-foreground">Patient ID:</span> <span className="font-mono text-xs">{selectedResult.patientId || "ไม่พบ"}</span></div>
                <div><span className="text-muted-foreground">Order #:</span> {selectedResult.orderNumber || "—"}</div>
                <div><span className="text-muted-foreground">Test:</span> <strong>{selectedResult.testName}</strong></div>
                <div><span className="text-muted-foreground">Code:</span> {selectedResult.testCode || "—"}</div>
                <div><span className="text-muted-foreground">Category:</span> {selectedResult.testCategory}</div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline">{selectedResult.status}</Badge></div>
              </div>
              <Separator />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-muted-foreground">ผลตรวจ:</span>
                  <p className={`font-bold ${selectedResult.isAbnormal ? "text-red-600" : ""}`}>
                    {selectedResult.resultValue} {selectedResult.resultUnit}
                  </p>
                </div>
                <div><span className="text-muted-foreground">ค่าปกติ:</span><p>{selectedResult.normalRange || "—"}</p></div>
                <div><span className="text-muted-foreground">ผิดปกติ:</span><p>{selectedResult.isAbnormal ? "⚠️ ใช่" : "ปกติ"}</p></div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Reported by:</span> {selectedResult.reportedBy || "—"}</div>
                <div><span className="text-muted-foreground">Performed:</span> {selectedResult.performedAt ? new Date(selectedResult.performedAt).toLocaleString("th-TH") : "—"}</div>
              </div>
              {selectedResult.rawData && Object.keys(selectedResult.rawData).length > 0 && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Raw Data:</span>
                    <pre className="mt-1 bg-gray-50 p-2 rounded text-xs overflow-auto max-h-40">
                      {JSON.stringify(selectedResult.rawData, null, 2)}
                    </pre>
                  </div>
                </>
              )}
              {!selectedResult.syncedToOpd && selectedResult.patientId && (
                <Button className="w-full" onClick={() => { handleSync(selectedResult.id); setSelectedResult(null) }}>
                  <ArrowUpFromLine className="mr-2 h-4 w-4" /> Sync เข้า OPD
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
