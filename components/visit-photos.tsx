"use client"

import * as React from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { inboxApi, visitPhotoApi, type VisitPhoto } from "@/lib/api"

const PHASES = [
  { value: "before", label: "ก่อนรักษา" },
  { value: "after", label: "หลังรักษา" },
] as const

interface VisitPhotosProps {
  visitId: string
  editable: boolean
  onCountChange?: (count: number) => void
}

export function VisitPhotos({ visitId, editable, onCountChange }: VisitPhotosProps) {
  const [photos, setPhotos] = React.useState<VisitPhoto[]>([])
  const [uploading, setUploading] = React.useState<"before" | "after" | null>(null)
  const [preview, setPreview] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    const res = await visitPhotoApi.list(visitId)
    if (res.data) {
      setPhotos(res.data)
      onCountChange?.(res.data.length)
    }
  }, [visitId, onCountChange])

  React.useEffect(() => { load() }, [load])

  const handleFiles = async (phase: "before" | "after", files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(phase)
    let failed = 0
    for (const file of Array.from(files)) {
      const up = await inboxApi.uploadImage(file)
      if (!up.data?.url) { failed++; continue }
      const saved = await visitPhotoApi.create(visitId, { phase, url: up.data.url })
      if (saved.error) failed++
    }
    setUploading(null)
    if (failed > 0) toast.error(`อัปโหลดไม่สำเร็จ ${failed} รูป`)
    else toast.success("เพิ่มรูปสำเร็จ")
    load()
  }

  const handleDelete = async (photoId: string) => {
    const res = await visitPhotoApi.delete(visitId, photoId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else load()
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {PHASES.map(({ value, label }) => {
        const items = photos.filter((p) => p.phase === value)
        return (
          <div key={value} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">{label} ({items.length})</h3>
              {editable && (
                <Button asChild size="sm" variant="outline" disabled={uploading === value}>
                  <label className="cursor-pointer">
                    <ImagePlus className="h-4 w-4 mr-1" />
                    {uploading === value ? "กำลังอัปโหลด..." : "เพิ่มรูป"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => { handleFiles(value, e.target.files); e.target.value = "" }}
                    />
                  </label>
                </Button>
              )}
            </div>
            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">ยังไม่มีรูป</div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {items.map((p) => (
                  <div key={p.id} className="group relative overflow-hidden rounded-lg border">
                    <img
                      src={p.url}
                      alt={label}
                      className="aspect-square w-full cursor-zoom-in object-cover"
                      onClick={() => setPreview(p.url)}
                    />
                    {editable && (
                      <Button
                        size="icon"
                        variant="destructive"
                        className="absolute right-1 top-1 h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={() => handleDelete(p.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <p className="px-2 py-1 text-[11px] text-muted-foreground">
                      {new Date(p.createdAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreview(null)}
        >
          <img src={preview} alt="preview" className="max-h-full max-w-full rounded" />
        </div>
      )}
    </div>
  )
}
