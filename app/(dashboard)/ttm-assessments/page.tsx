"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Activity, TrendingDown, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts"
import {
  ttmAssessmentApi, patientApi, ttmRecordApi, ttmTreatmentApi,
  type TTMAssessment, type TTMAssessmentCompare, type Patient, type TTMRecord, type TTMTreatment,
} from "@/lib/api"

function painColor(score: number): string {
  if (score <= 3) return "#22c55e"
  if (score <= 6) return "#f59e0b"
  return "#ef4444"
}

function painBadge(score: number) {
  if (score <= 3) return <Badge className="bg-green-600">ปวดน้อย ({score})</Badge>
  if (score <= 6) return <Badge className="bg-orange-500">ปวดปานกลาง ({score})</Badge>
  return <Badge className="bg-red-600">ปวดมาก ({score})</Badge>
}

export default function TTMAssessmentsPage() {
  const [tab, setTab] = React.useState("assessments")

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>แบบประเมิน (แพทย์แผนไทย)</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 text-green-600" />
            แบบประเมินผลการรักษา
          </h1>
          <p className="text-muted-foreground">Pain Score, ROM (Range of Motion), เปรียบเทียบก่อน/หลังการรักษา</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="assessments">บันทึกแบบประเมิน</TabsTrigger>
            <TabsTrigger value="compare">เปรียบเทียบผลการรักษา</TabsTrigger>
          </TabsList>

          <TabsContent value="assessments" className="mt-4">
            <AssessmentsTab />
          </TabsContent>
          <TabsContent value="compare" className="mt-4">
            <CompareTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

// ==================== Assessments Tab ====================

function AssessmentsTab() {
  const [assessments, setAssessments] = React.useState<TTMAssessment[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [records, setRecords] = React.useState<TTMRecord[]>([])
  const [treatments, setTreatments] = React.useState<TTMTreatment[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<TTMAssessment | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [filterPatient, setFilterPatient] = React.useState("")
  const [filterPhase, setFilterPhase] = React.useState("")

  const [form, setForm] = React.useState({
    patientId: "",
    recordId: "",
    treatmentId: "",
    phase: "pre",
    painScore: 0,
    notes: "",
  })
  const [rom, setRom] = React.useState({ neck: "", shoulder: "", back: "" })

  const fetchData = async () => {
    setIsLoading(true)
    const [aRes, pRes] = await Promise.all([
      ttmAssessmentApi.list(filterPatient || undefined, undefined, filterPhase || undefined),
      patientApi.list(),
    ])
    if (aRes.data) setAssessments(aRes.data)
    if (pRes.data) setPatients(pRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterPatient, filterPhase])

  const fetchLinkedData = async (patientId: string) => {
    if (!patientId) { setRecords([]); setTreatments([]); return }
    const [rRes, tRes] = await Promise.all([
      ttmRecordApi.list(undefined, patientId),
      ttmTreatmentApi.list(patientId),
    ])
    if (rRes.data) setRecords(rRes.data)
    if (tRes.data) setTreatments(tRes.data)
  }

  const openCreate = () => {
    setEditing(null)
    setForm({ patientId: "", recordId: "", treatmentId: "", phase: "pre", painScore: 0, notes: "" })
    setRom({ neck: "", shoulder: "", back: "" })
    setRecords([])
    setTreatments([])
    setShowDialog(true)
  }

  const openEdit = (a: TTMAssessment) => {
    setEditing(a)
    setForm({
      patientId: a.patientId,
      recordId: a.recordId,
      treatmentId: a.treatmentId,
      phase: a.phase,
      painScore: a.painScore,
      notes: a.notes,
    })
    try {
      const parsed = JSON.parse(a.romData || "{}")
      setRom({
        neck: parsed.neck?.toString() || "",
        shoulder: parsed.shoulder?.toString() || "",
        back: parsed.back?.toString() || "",
      })
    } catch { setRom({ neck: "", shoulder: "", back: "" }) }
    fetchLinkedData(a.patientId)
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    setIsSaving(true)
    const romData = JSON.stringify({
      neck: rom.neck ? parseFloat(rom.neck) : null,
      shoulder: rom.shoulder ? parseFloat(rom.shoulder) : null,
      back: rom.back ? parseFloat(rom.back) : null,
    })
    const payload = { ...form, romData }
    const res = editing ? await ttmAssessmentApi.update(editing.id, payload) : await ttmAssessmentApi.create(payload)
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else {
      toast.success(editing ? "แก้ไขสำเร็จ" : "บันทึกแบบประเมินสำเร็จ")
      setShowDialog(false)
      fetchData()
    }
    setIsSaving(false)
  }

  const handleDelete = async (id: string) => {
    const res = await ttmAssessmentApi.delete(id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData() }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">คนไข้</Label>
          <Select value={filterPatient} onValueChange={setFilterPatient}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="ทั้งหมด" /></SelectTrigger>
            <SelectContent>
              {patients.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">ระยะ</Label>
          <Select value={filterPhase} onValueChange={setFilterPhase}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="ทั้งหมด" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pre">ก่อนรักษา</SelectItem>
              <SelectItem value="post">หลังรักษา</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={() => { setFilterPatient(""); setFilterPhase("") }}>ล้างตัวกรอง</Button>
        <div className="flex-1" />
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />บันทึกแบบประเมิน</Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>คนไข้</TableHead>
              <TableHead>ระยะ</TableHead>
              <TableHead>Pain Score</TableHead>
              <TableHead>ROM</TableHead>
              <TableHead>วันที่ประเมิน</TableHead>
              <TableHead>หมายเหตุ</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
            ) : assessments.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground"><Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบแบบประเมิน</TableCell></TableRow>
            ) : (
              assessments.map((a) => {
                let romStr = "-"
                try {
                  const r = JSON.parse(a.romData || "{}")
                  const parts: string[] = []
                  if (r.neck) parts.push(`คอ ${r.neck}°`)
                  if (r.shoulder) parts.push(`ไหล่ ${r.shoulder}°`)
                  if (r.back) parts.push(`หลัง ${r.back}°`)
                  romStr = parts.join(", ") || "-"
                } catch { /* keep default */ }
                return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.patientName || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={a.phase === "pre" ? "default" : "secondary"}>
                        {a.phase === "pre" ? "ก่อนรักษา" : "หลังรักษา"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span style={{ color: painColor(a.painScore) }} className="font-bold">{a.painScore}/10</span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{romStr}</TableCell>
                    <TableCell className="text-sm">{new Date(a.assessedAt).toLocaleDateString("th-TH")}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">{a.notes || "-"}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(a)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(a.id)}><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขแบบประเมิน" : "บันทึกแบบประเมิน"}</DialogTitle>
            <DialogDescription>Pain Score และ ROM (Range of Motion)</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>คนไข้ *</Label>
                <Select
                  value={form.patientId}
                  onValueChange={(v) => { setForm({ ...form, patientId: v, recordId: "", treatmentId: "" }); fetchLinkedData(v) }}
                  disabled={!!editing}
                >
                  <SelectTrigger><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ระยะ</Label>
                <Select value={form.phase} onValueChange={(v) => setForm({ ...form, phase: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pre">ก่อนรักษา</SelectItem>
                    <SelectItem value="post">หลังรักษา</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>เวชระเบียน (ไม่บังคับ)</Label>
              <Select value={form.recordId} onValueChange={(v) => setForm({ ...form, recordId: v })}>
                <SelectTrigger><SelectValue placeholder="ไม่เลือก" /></SelectTrigger>
                <SelectContent>
                  {records.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.recordNumber} ({r.visitDate})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>การรักษา (ไม่บังคับ)</Label>
              <Select value={form.treatmentId} onValueChange={(v) => setForm({ ...form, treatmentId: v })}>
                <SelectTrigger><SelectValue placeholder="ไม่เลือก" /></SelectTrigger>
                <SelectContent>
                  {treatments.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.treatmentName || "การรักษา"} - {new Date(t.treatedAt).toLocaleDateString("th-TH")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Pain Score (0-10)</Label>
                <span style={{ color: painColor(form.painScore) }} className="text-2xl font-bold">{form.painScore}</span>
              </div>
              <Slider
                value={[form.painScore]}
                onValueChange={(v) => setForm({ ...form, painScore: v[0] })}
                min={0}
                max={10}
                step={1}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>ไม่ปวด (0)</span>
                <span>ปวดที่สุด (10)</span>
              </div>
            </div>

            <Separator />
            <Label className="text-sm font-medium">ROM (Range of Motion) - องศา</Label>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">คอ (°)</Label>
                <Input type="number" value={rom.neck} onChange={(e) => setRom({ ...rom, neck: e.target.value })} placeholder="0-180" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">ไหล่ (°)</Label>
                <Input type="number" value={rom.shoulder} onChange={(e) => setRom({ ...rom, shoulder: e.target.value })} placeholder="0-180" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">หลัง (°)</Label>
                <Input type="number" value={rom.back} onChange={(e) => setRom({ ...rom, back: e.target.value })} placeholder="0-90" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== Compare Tab ====================

function CompareTab() {
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [records, setRecords] = React.useState<TTMRecord[]>([])
  const [selectedPatient, setSelectedPatient] = React.useState("")
  const [selectedRecord, setSelectedRecord] = React.useState("")
  const [compare, setCompare] = React.useState<TTMAssessmentCompare | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)

  React.useEffect(() => {
    patientApi.list().then((res) => { if (res.data) setPatients(res.data) })
  }, [])

  const fetchRecords = async (patientId: string) => {
    setSelectedRecord("")
    if (!patientId) { setRecords([]); return }
    const res = await ttmRecordApi.list(undefined, patientId)
    if (res.data) setRecords(res.data)
  }

  const handleCompare = async () => {
    if (!selectedPatient) { toast.error("กรุณาเลือกคนไข้"); return }
    setIsLoading(true)
    const res = await ttmAssessmentApi.compare(selectedPatient, selectedRecord || undefined)
    if (res.error) toast.error("โหลดไม่สำเร็จ: " + res.error)
    else setCompare(res.data || null)
    setIsLoading(false)
  }

  const chartData = compare ? [
    { name: "Pain Score", pre: compare.pre?.painScore ?? 0, post: compare.post?.painScore ?? 0 },
  ] : []

  const romRows: { label: string; key: string }[] = [
    { label: "คอ", key: "neck" },
    { label: "ไหล่", key: "shoulder" },
    { label: "หลัง", key: "back" },
  ]

  const getRom = (a: TTMAssessment | null, key: string): number | null => {
    if (!a) return null
    try {
      const r = JSON.parse(a.romData || "{}")
      return r[key] ?? null
    } catch { return null }
  }

  const painDiff = compare?.pre && compare?.post ? compare.pre.painScore - compare.post.painScore : null

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>เลือกคนไข้เพื่อเปรียบเทียบ</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end gap-4">
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={selectedPatient} onValueChange={(v) => { setSelectedPatient(v); fetchRecords(v) }}>
                <SelectTrigger className="w-[250px]"><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>เวชระเบียน (ไม่บังคับ)</Label>
              <Select value={selectedRecord} onValueChange={setSelectedRecord}>
                <SelectTrigger className="w-[200px]"><SelectValue placeholder="ทั้งหมด" /></SelectTrigger>
                <SelectContent>
                  {records.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.recordNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCompare} disabled={isLoading}>
              {isLoading ? "กำลังโหลด..." : "เปรียบเทียบ"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {compare && (
        <>
          {/* Pain Score Comparison */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>ก่อนรักษา (Pre)</CardTitle></CardHeader>
              <CardContent>
                {compare.pre ? (
                  <div className="space-y-3">
                    <div className="text-center">
                      <div className="text-4xl font-bold" style={{ color: painColor(compare.pre.painScore) }}>
                        {compare.pre.painScore}
                      </div>
                      <p className="text-sm text-muted-foreground">Pain Score / 10</p>
                    </div>
                    {painBadge(compare.pre.painScore)}
                    <p className="text-xs text-muted-foreground">วันที่ประเมิน: {new Date(compare.pre.assessedAt).toLocaleDateString("th-TH")}</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">ไม่มีข้อมูลก่อนรักษา</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>หลังรักษา (Post)</CardTitle></CardHeader>
              <CardContent>
                {compare.post ? (
                  <div className="space-y-3">
                    <div className="text-center">
                      <div className="text-4xl font-bold" style={{ color: painColor(compare.post.painScore) }}>
                        {compare.post.painScore}
                      </div>
                      <p className="text-sm text-muted-foreground">Pain Score / 10</p>
                    </div>
                    {painBadge(compare.post.painScore)}
                    <p className="text-xs text-muted-foreground">วันที่ประเมิน: {new Date(compare.post.assessedAt).toLocaleDateString("th-TH")}</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">ไม่มีข้อมูลหลังรักษา</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Pain Score Chart */}
          {compare.pre && compare.post && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  เปรียบเทียบ Pain Score
                  {painDiff !== null && painDiff > 0 && (
                    <Badge className="bg-green-600"><TrendingDown className="h-3 w-3 mr-1" />ดีขึ้น {painDiff} คะแนน</Badge>
                  )}
                  {painDiff !== null && painDiff < 0 && (
                    <Badge className="bg-red-600"><TrendingUp className="h-3 w-3 mr-1" />แย่ลง {Math.abs(painDiff)} คะแนน</Badge>
                  )}
                  {painDiff === 0 && (
                    <Badge variant="secondary">ไม่เปลี่ยนแปลง</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />
                    <Bar dataKey="pre" name="ก่อนรักษา" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="post" name="หลังรักษา" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* ROM Comparison Table */}
          <Card>
            <CardHeader><CardTitle>เปรียบเทียบ ROM (Range of Motion)</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ตำแหน่ง</TableHead>
                    <TableHead>ก่อนรักษา (°)</TableHead>
                    <TableHead>หลังรักษา (°)</TableHead>
                    <TableHead>การเปลี่ยนแปลง</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {romRows.map((row) => {
                    const preVal = getRom(compare.pre, row.key)
                    const postVal = getRom(compare.post, row.key)
                    const diff = preVal !== null && postVal !== null ? postVal - preVal : null
                    return (
                      <TableRow key={row.key}>
                        <TableCell className="font-medium">{row.label}</TableCell>
                        <TableCell>{preVal !== null ? `${preVal}°` : "-"}</TableCell>
                        <TableCell>{postVal !== null ? `${postVal}°` : "-"}</TableCell>
                        <TableCell>
                          {diff !== null ? (
                            <span className={diff > 0 ? "text-green-600" : diff < 0 ? "text-red-600" : ""}>
                              {diff > 0 ? "+" : ""}{diff}°
                            </span>
                          ) : "-"}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {!compare && !isLoading && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
            เลือกคนไข้แล้วกด "เปรียบเทียบ" เพื่อดูผลการรักษา
          </CardContent>
        </Card>
      )}
    </div>
  )
}
