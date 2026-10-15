"use client"

import * as React from "react"
import { Upload, FileSpreadsheet, Loader2, AlertTriangle, CheckCircle2, Download } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { patientApi, type Patient } from "@/lib/api"
import {
  FIELD_LABELS, FIELD_ORDER, autoMap, buildRecords, parseFile,
  type ColumnMapping, type ParsedTable, type PatientField,
} from "@/lib/patient-import"

const SKIP = "__skip__"
const ACCEPT = ".xlsx,.xls,.csv,.tsv,.pdf,.docx,.doc,.txt"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingPatients: Patient[]
  onImported: () => void
}

export function PatientImportDialog({ open, onOpenChange, existingPatients, onImported }: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = React.useState("")
  const [table, setTable] = React.useState<ParsedTable | null>(null)
  const [mapping, setMapping] = React.useState<ColumnMapping>([])
  const [isParsing, setIsParsing] = React.useState(false)
  const [isImporting, setIsImporting] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [skipDuplicates, setSkipDuplicates] = React.useState(true)
  const [isDragging, setIsDragging] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setFileName(""); setTable(null); setMapping([]); setProgress(0)
      setIsParsing(false); setIsImporting(false)
    }
  }, [open])

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setIsParsing(true)
    setFileName(file.name)
    try {
      const t = await parseFile(file)
      if (t.rows.length === 0) {
        toast.error("ไม่พบข้อมูลในไฟล์")
        setTable(null)
      } else {
        setTable(t)
        setMapping(autoMap(t.headers))
      }
    } catch (e) {
      setTable(null)
      toast.error(e instanceof Error ? e.message : "อ่านไฟล์ไม่สำเร็จ")
    } finally {
      setIsParsing(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const records = React.useMemo(() => (table ? buildRecords(table, mapping) : []), [table, mapping])

  const existingKeys = React.useMemo(() => {
    const ids = new Set<string>()
    const phoneNames = new Set<string>()
    for (const p of existingPatients) {
      if (p.idCard) ids.add(p.idCard)
      phoneNames.add(`${p.firstName}|${p.lastName}|${p.phone}`.toLowerCase())
    }
    return { ids, phoneNames }
  }, [existingPatients])

  const analyzed = React.useMemo(() => {
    const seenIds = new Set<string>()
    return records.map(r => {
      const hasName = !!(r.firstName || r.lastName)
      const key = `${r.firstName}|${r.lastName}|${r.phone}`.toLowerCase()
      let dup = (r.idCard && (existingKeys.ids.has(r.idCard) || seenIds.has(r.idCard))) ||
        existingKeys.phoneNames.has(key)
      if (r.idCard) seenIds.add(r.idCard)
      return { r, hasName, dup: !!dup }
    })
  }, [records, existingKeys])

  const importable = analyzed.filter(a => a.hasName && !(skipDuplicates && a.dup))
  const noName = analyzed.filter(a => !a.hasName).length
  const dupCount = analyzed.filter(a => a.hasName && a.dup).length
  const hasNameMapping = mapping.includes("firstName") || mapping.includes("fullName")

  const setColumn = (i: number, v: string) => {
    setMapping(prev => {
      const next = [...prev]
      const f = v === SKIP ? null : (v as PatientField)
      // a field can only come from one column
      if (f) next.forEach((m, j) => { if (m === f && j !== i) next[j] = null })
      next[i] = f
      return next
    })
  }

  const handleImport = async () => {
    if (importable.length === 0) return
    setIsImporting(true)
    setProgress(0)
    let ok = 0, fail = 0, done = 0
    const queue = [...importable]
    const worker = async () => {
      while (queue.length) {
        const { r } = queue.shift()!
        const payload: Partial<Patient> = {
          ...r,
          // backend expects a last name; keep it blank rather than inventing one
          dateOfBirth: r.dateOfBirth || null,
        }
        const res = await patientApi.create(payload)
        if (res.error) fail++; else ok++
        setProgress(++done)
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker))
    setIsImporting(false)
    if (ok > 0) toast.success(`นำเข้าคนไข้สำเร็จ ${ok} ราย${fail ? ` (ไม่สำเร็จ ${fail})` : ""}`)
    else toast.error(`นำเข้าไม่สำเร็จ ${fail} ราย`)
    if (ok > 0) { onImported(); onOpenChange(false) }
  }

  const downloadTemplate = async () => {
    const XLSX = await import("xlsx")
    const headers = FIELD_ORDER.filter(f => f !== "fullName").map(f => FIELD_LABELS[f])
    const ws = XLSX.utils.aoa_to_sheet([headers, ["สมชาย", "ใจดี", "1234567890123", "1990-05-20", "ชาย", "O", "123 ถ.สุขุมวิท กรุงเทพ", "0812345678", "somchai@example.com", "Penicillin", "เบาหวาน", ""]])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "patients")
    XLSX.writeFile(wb, "patient-import-template.xlsx")
  }

  const preview = analyzed.slice(0, 8)
  const mappedFields = FIELD_ORDER.filter(f =>
    f !== "fullName" && (f === "firstName" || f === "lastName" || mapping.includes(f)))

  return (
    <Dialog open={open} onOpenChange={(o) => !isImporting && onOpenChange(o)}>
      <DialogContent className="sm:max-w-[900px] max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>นำเข้าคนไข้จากไฟล์</DialogTitle>
          <DialogDescription>
            อัพโหลดไฟล์ Excel, CSV, PDF หรือ Word ระบบจะจับคู่ข้อมูลให้อัตโนมัติ ช่องที่ไม่มีข้อมูลจะเว้นว่างไว้
          </DialogDescription>
        </DialogHeader>

        <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />

        {!table ? (
          <div className="space-y-3">
            <div
              onClick={() => !isParsing && inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFile(e.dataTransfer.files?.[0]) }}
              className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${isDragging ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
            >
              {isParsing ? (
                <><Loader2 className="h-8 w-8 mx-auto mb-3 animate-spin text-muted-foreground" /><p className="text-sm">กำลังอ่านไฟล์ {fileName}...</p></>
              ) : (
                <>
                  <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
                  <p className="font-medium">คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวางที่นี่</p>
                  <p className="text-xs text-muted-foreground mt-1">.xlsx .xls .csv .pdf .docx</p>
                </>
              )}
            </div>
            <Button type="button" variant="link" size="sm" className="px-0" onClick={downloadTemplate}>
              <Download className="h-4 w-4 mr-1" />ดาวน์โหลดไฟล์ตัวอย่าง (Excel)
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{fileName}</span>
              <Badge variant="secondary">{table.rows.length} แถว</Badge>
              <Button variant="ghost" size="sm" onClick={() => inputRef.current?.click()}>เปลี่ยนไฟล์</Button>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">การจับคู่คอลัมน์ (แก้ไขได้)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {table.headers.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 border rounded-md px-3 py-2">
                    <span className="text-sm flex-1 truncate" title={h}>{h}</span>
                    <span className="text-muted-foreground">→</span>
                    <Select value={mapping[i] ?? SKIP} onValueChange={(v) => setColumn(i, v)}>
                      <SelectTrigger className="w-[180px] h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={SKIP}>— ไม่นำเข้า —</SelectItem>
                        {FIELD_ORDER.map(f => <SelectItem key={f} value={f}>{FIELD_LABELS[f]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>

            {!hasNameMapping && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />ยังไม่ได้เลือกคอลัมน์ชื่อ กรุณาจับคู่คอลัมน์ &quot;ชื่อ&quot; หรือ &quot;ชื่อ-นามสกุล&quot;
              </div>
            )}

            <div>
              <p className="text-sm font-medium mb-2">ตัวอย่างข้อมูล (8 แถวแรก)</p>
              <div className="border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8">#</TableHead>
                      {mappedFields.map(f => <TableHead key={f}>{FIELD_LABELS[f]}</TableHead>)}
                      <TableHead>สถานะ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.map(({ r, hasName, dup }, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                        {mappedFields.map(f => {
                          const v = (r as unknown as Record<string, string>)[f]
                          return <TableCell key={f} className="max-w-[160px] truncate">{v || <span className="text-muted-foreground">-</span>}</TableCell>
                        })}
                        <TableCell>
                          {!hasName ? <Badge variant="destructive">ไม่มีชื่อ</Badge>
                            : dup ? <Badge variant="secondary">ซ้ำ</Badge>
                            : <Badge className="bg-green-600 hover:bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />พร้อม</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex flex-wrap gap-3 text-muted-foreground">
                <span>นำเข้าได้ <b className="text-foreground">{importable.length}</b> ราย</span>
                {dupCount > 0 && <span>ซ้ำ {dupCount}</span>}
                {noName > 0 && <span>ไม่มีชื่อ (ข้าม) {noName}</span>}
              </div>
              {dupCount > 0 && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
                  ข้ามรายที่ซ้ำกับในระบบ (เลขบัตร หรือ ชื่อ+เบอร์)
                </label>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isImporting}>ยกเลิก</Button>
          {table && (
            <Button onClick={handleImport} disabled={isImporting || importable.length === 0 || !hasNameMapping}>
              {isImporting
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />กำลังนำเข้า {progress}/{importable.length}</>
                : `นำเข้า ${importable.length} ราย`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
