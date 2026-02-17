"use client"

import * as React from "react"
import { Upload, FileText, Trash2, Eye, EyeOff, Loader2, File, ChevronDown, ChevronUp, BrainCircuit } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { aiKnowledgeApi, type AIKnowledgeFile } from "@/lib/api"

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist")
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages: string[] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ")
    pages.push(pageText)
  }

  return pages.join("\n\n")
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import("mammoth")
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export default function AIKnowledgePage() {
  const [files, setFiles] = React.useState<AIKnowledgeFile[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isUploading, setIsUploading] = React.useState(false)
  const [expandedId, setExpandedId] = React.useState<string | null>(null)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editContent, setEditContent] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const loadFiles = async () => {
    const res = await aiKnowledgeApi.list()
    if (res.data) {
      setFiles(res.data)
    }
    setIsLoading(false)
  }

  React.useEffect(() => {
    loadFiles()
  }, [])

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles || selectedFiles.length === 0) return

    setIsUploading(true)

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      const ext = file.name.toLowerCase()

      if (!ext.endsWith(".pdf") && !ext.endsWith(".docx")) {
        toast.error(`ไฟล์ ${file.name} ไม่รองรับ — รองรับเฉพาะ PDF และ DOCX`)
        continue
      }

      if (file.size > 20 * 1024 * 1024) {
        toast.error(`ไฟล์ ${file.name} ใหญ่เกิน 20MB`)
        continue
      }

      try {
        toast.info(`กำลังอ่านไฟล์ ${file.name}...`)

        let content = ""
        if (ext.endsWith(".pdf")) {
          content = await extractPdfText(file)
        } else if (ext.endsWith(".docx")) {
          content = await extractDocxText(file)
        }

        if (!content.trim()) {
          toast.warning(`ไม่พบข้อความในไฟล์ ${file.name} — อัพโหลดเป็นไฟล์เปล่า`)
        }

        toast.info(`กำลังอัพโหลด ${file.name}...`)
        const res = await aiKnowledgeApi.upload(file, content)
        if (res.error) {
          toast.error(`อัพโหลด ${file.name} ไม่สำเร็จ: ${res.error}`)
        } else {
          toast.success(`อัพโหลด ${file.name} สำเร็จ`)
        }
      } catch (err) {
        toast.error(`อ่านไฟล์ ${file.name} ไม่สำเร็จ: ${(err as Error).message}`)
      }
    }

    await loadFiles()
    setIsUploading(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleToggle = async (id: string, isActive: boolean) => {
    const res = await aiKnowledgeApi.toggleActive(id, isActive)
    if (res.error) {
      toast.error("เปลี่ยนสถานะไม่สำเร็จ")
    } else {
      setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, isActive } : f)))
    }
  }

  const handleDelete = async (id: string, fileName: string) => {
    if (!confirm(`ลบไฟล์ "${fileName}" ?`)) return
    const res = await aiKnowledgeApi.delete(id)
    if (res.error) {
      toast.error("ลบไม่สำเร็จ")
    } else {
      setFiles((prev) => prev.filter((f) => f.id !== id))
      toast.success("ลบสำเร็จ")
    }
  }

  const handleSaveContent = async (id: string) => {
    const res = await aiKnowledgeApi.updateContent(id, editContent)
    if (res.error) {
      toast.error("บันทึกไม่สำเร็จ")
    } else {
      setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, content: editContent } : f)))
      toast.success("บันทึกเนื้อหาสำเร็จ")
      setEditingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 max-w-4xl mx-auto h-full overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BrainCircuit className="h-6 w-6" />
            ความรู้ AI
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            อัพโหลดไฟล์ PDF หรือ DOCX ที่มี Q&A เพื่อให้ Bot เรียนรู้
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            {isUploading ? "กำลังอัพโหลด..." : "อัพโหลดไฟล์"}
          </Button>
        </div>
      </div>

      {/* Upload area */}
      <Card
        className="border-dashed border-2 cursor-pointer hover:border-primary/50 transition-colors"
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <Upload className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm font-medium">คลิกเพื่ออัพโหลด หรือลากไฟล์มาวาง</p>
          <p className="text-xs text-muted-foreground mt-1">รองรับ PDF, DOCX — สูงสุด 20MB</p>
        </CardContent>
      </Card>

      {/* File list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : files.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <FileText className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">ยังไม่มีไฟล์ — อัพโหลดไฟล์ PDF หรือ DOCX เพื่อเริ่มต้น</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {files.map((file) => (
            <Card key={file.id} className={!file.isActive ? "opacity-60" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="shrink-0">
                      {file.fileType === "pdf" ? (
                        <div className="h-10 w-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                          <FileText className="h-5 w-5 text-red-500" />
                        </div>
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                          <File className="h-5 w-5 text-blue-500" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="text-sm truncate">{file.fileName}</CardTitle>
                      <CardDescription className="text-xs">
                        {file.fileType.toUpperCase()} • {formatFileSize(file.fileSize)} • {new Date(file.createdAt).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}
                        {file.content ? ` • ${file.content.length.toLocaleString()} ตัวอักษร` : " • ไม่มีเนื้อหา"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={file.isActive ? "default" : "secondary"} className="text-[10px]">
                      {file.isActive ? "เปิดใช้" : "ปิด"}
                    </Badge>
                    <Switch
                      checked={file.isActive}
                      onCheckedChange={(checked) => handleToggle(file.id, checked)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setExpandedId(expandedId === file.id ? null : file.id)}
                    >
                      {expandedId === file.id ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(file.id, file.fileName)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {expandedId === file.id && (
                <CardContent className="pt-0">
                  <div className="border rounded-lg p-3 bg-muted/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-muted-foreground">เนื้อหาที่ดึงจากไฟล์</span>
                      {editingId === file.id ? (
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditingId(null)}>
                            ยกเลิก
                          </Button>
                          <Button size="sm" className="h-7 text-xs" onClick={() => handleSaveContent(file.id)}>
                            บันทึก
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => {
                            setEditingId(file.id)
                            setEditContent(file.content)
                          }}
                        >
                          แก้ไข
                        </Button>
                      )}
                    </div>
                    {editingId === file.id ? (
                      <Textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="min-h-[200px] text-xs font-mono"
                        placeholder="วางเนื้อหา Q&A ที่ต้องการให้ Bot เรียนรู้..."
                      />
                    ) : (
                      <div className="text-xs whitespace-pre-wrap max-h-[400px] overflow-y-auto font-mono text-muted-foreground border rounded p-2 bg-background">
                        {file.content || "(ไม่มีเนื้อหา)"}
                      </div>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
