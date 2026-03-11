"use client"

import * as React from "react"
import { Search, ScanLine, RefreshCw, ArrowUpFromLine, CheckCircle2, Eye, ImageIcon, ExternalLink } from "lucide-react"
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
  integrationPACSApi,
  type IntegrationPACSStudy,
} from "@/lib/api"

export default function IntegrationPACSPage() {
  const [studies, setStudies] = React.useState<IntegrationPACSStudy[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [selectedStudy, setSelectedStudy] = React.useState<IntegrationPACSStudy | null>(null)
  const [previewImage, setPreviewImage] = React.useState<string | null>(null)

  const fetchData = async () => {
    setIsLoading(true)
    const res = await integrationPACSApi.list()
    if (res.data) setStudies(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const handleSync = async (id: string) => {
    const res = await integrationPACSApi.sync(id)
    if (res.error) toast.error("Sync ไม่สำเร็จ: " + res.error)
    else {
      toast.success("Sync ผล Radiology เข้า OPD สำเร็จ")
      fetchData()
    }
  }

  const filtered = studies.filter((s) => {
    const q = search.toLowerCase()
    return (
      s.studyDescription.toLowerCase().includes(q) ||
      s.studyType.toLowerCase().includes(q) ||
      s.patientHn.toLowerCase().includes(q) ||
      s.externalId.toLowerCase().includes(q) ||
      s.bodyPart?.toLowerCase().includes(q)
    )
  })

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>ผล Radiology จาก PACS</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ScanLine className="h-5 w-5" /> ผล Radiology จาก PACS ({filtered.length})
          </h2>
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="mr-2 h-4 w-4" /> รีเฟรช
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ค้นหา study, HN, body part..."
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
                <TableHead>Study</TableHead>
                <TableHead>Body Part</TableHead>
                <TableHead>รูปภาพ</TableHead>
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
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">ยังไม่มีผล Radiology จาก PACS</TableCell></TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-sm">{s.patientHn || "—"}</TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium">{s.studyDescription || s.studyType}</span>
                      </div>
                      {s.studyType && s.studyDescription && (
                        <span className="text-xs text-muted-foreground">{s.studyType}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{s.bodyPart || "—"}</TableCell>
                    <TableCell>
                      {s.imageUrls && s.imageUrls.length > 0 ? (
                        <Button variant="ghost" size="sm" className="text-blue-600 gap-1" onClick={() => setPreviewImage(s.imageUrls[0])}>
                          <ImageIcon className="h-3.5 w-3.5" />
                          {s.imageUrls.length} ภาพ
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.status === "final" ? "default" : "secondary"}>{s.status}</Badge>
                    </TableCell>
                    <TableCell>
                      {s.syncedToOpd ? (
                        <Badge variant="outline" className="text-green-600 border-green-300">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Synced
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-orange-500 border-orange-300">รอ sync</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {s.performedAt ? new Date(s.performedAt).toLocaleDateString("th-TH") : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedStudy(s)} title="ดูรายละเอียด">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {!s.syncedToOpd && s.patientId && (
                          <Button variant="ghost" size="icon" className="text-blue-600" onClick={() => handleSync(s.id)} title="Sync เข้า OPD">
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
      <Dialog open={!!selectedStudy} onOpenChange={() => setSelectedStudy(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>รายละเอียด Radiology Study</DialogTitle>
          </DialogHeader>
          {selectedStudy && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">External ID:</span> <span className="font-mono">{selectedStudy.externalId}</span></div>
                <div><span className="text-muted-foreground">HN:</span> <span className="font-mono">{selectedStudy.patientHn}</span></div>
                <div><span className="text-muted-foreground">Patient ID:</span> <span className="font-mono text-xs">{selectedStudy.patientId || "ไม่พบ"}</span></div>
                <div><span className="text-muted-foreground">Accession #:</span> {selectedStudy.accessionNumber || "—"}</div>
                <div><span className="text-muted-foreground">Study Type:</span> <strong>{selectedStudy.studyType}</strong></div>
                <div><span className="text-muted-foreground">Body Part:</span> {selectedStudy.bodyPart || "—"}</div>
                <div><span className="text-muted-foreground">Radiologist:</span> {selectedStudy.radiologistName || "—"}</div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline">{selectedStudy.status}</Badge></div>
              </div>
              <Separator />
              <div>
                <span className="text-muted-foreground font-medium">Study Description:</span>
                <p className="mt-1">{selectedStudy.studyDescription || "—"}</p>
              </div>
              {selectedStudy.findings && (
                <div>
                  <span className="text-muted-foreground font-medium">Findings:</span>
                  <p className="mt-1 whitespace-pre-wrap bg-gray-50 p-2 rounded">{selectedStudy.findings}</p>
                </div>
              )}
              {selectedStudy.impression && (
                <div>
                  <span className="text-muted-foreground font-medium">Impression:</span>
                  <p className="mt-1 whitespace-pre-wrap bg-blue-50 p-2 rounded font-medium">{selectedStudy.impression}</p>
                </div>
              )}
              {selectedStudy.viewerUrl && (
                <div>
                  <a href={selectedStudy.viewerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> เปิด DICOM Viewer
                  </a>
                </div>
              )}
              {selectedStudy.imageUrls && selectedStudy.imageUrls.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground font-medium">รูปภาพ ({selectedStudy.imageUrls.length}):</span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {selectedStudy.imageUrls.map((url, i) => (
                        <button key={i} onClick={() => setPreviewImage(url)} className="relative aspect-square rounded-md overflow-hidden border hover:ring-2 ring-blue-400 transition-all">
                          <img src={url} alt={`Study image ${i + 1}`} className="object-cover w-full h-full" />
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {selectedStudy.rawData && Object.keys(selectedStudy.rawData).length > 0 && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Raw Data:</span>
                    <pre className="mt-1 bg-gray-50 p-2 rounded text-xs overflow-auto max-h-40">
                      {JSON.stringify(selectedStudy.rawData, null, 2)}
                    </pre>
                  </div>
                </>
              )}
              {!selectedStudy.syncedToOpd && selectedStudy.patientId && (
                <Button className="w-full" onClick={() => { handleSync(selectedStudy.id); setSelectedStudy(null) }}>
                  <ArrowUpFromLine className="mr-2 h-4 w-4" /> Sync เข้า OPD
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-3xl p-2">
          {previewImage && (
            <img src={previewImage} alt="PACS Study Image" className="w-full h-auto rounded" />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
