"use client"

import * as React from "react"
import { GripVertical, RotateCcw, FileText, Pencil, Check, X, Trash2, Plus, Type, ImageIcon, Bold, AlignLeft, AlignCenter, AlignRight, ChevronDown, ChevronUp, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbLink,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import {
  type FormType,
  type FormBlock,
  FORM_TYPE_LABELS,
  getFormLayout,
  getDefaultBlocks,
  saveFormLayout,
  resetFormLayout,
  createCustomTextBlock,
  createCustomImageBlock,
} from "@/lib/form-layout-settings"

const MAX_IMAGE_SIZE = 200 * 1024 // 200KB

function resizeImageToBase64(file: File, maxSize: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new window.Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        let { width, height } = img
        let quality = 0.8
        // Scale down if needed
        const maxDim = 800
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (!ctx) return reject(new Error("Canvas error"))
        ctx.drawImage(img, 0, 0, width, height)
        let result = canvas.toDataURL("image/jpeg", quality)
        // Reduce quality until under maxSize
        while (result.length > maxSize && quality > 0.1) {
          quality -= 0.1
          result = canvas.toDataURL("image/jpeg", quality)
        }
        resolve(result)
      }
      img.onerror = reject
      img.src = e.target?.result as string
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Sortable block item
function SortableBlock({
  block,
  onToggle,
  onEditLabel,
  onDelete,
  onUpdateBlock,
}: {
  block: FormBlock
  onToggle: (id: string, enabled: boolean) => void
  onEditLabel: (id: string, label: string) => void
  onDelete?: (id: string) => void
  onUpdateBlock: (id: string, updates: Partial<FormBlock>) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const [isEditing, setIsEditing] = React.useState(false)
  const [editValue, setEditValue] = React.useState(block.label)
  const [expanded, setExpanded] = React.useState(
    (block.type === "custom_text" && !block.content?.trim()) ||
    (block.type === "custom_image" && !block.content)
  )
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const isCustom = block.type === "custom_text" || block.type === "custom_image"

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const handleSaveLabel = () => {
    if (editValue.trim()) {
      onEditLabel(block.id, editValue.trim())
    }
    setIsEditing(false)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพ")
      return
    }
    try {
      const base64 = await resizeImageToBase64(file, MAX_IMAGE_SIZE)
      onUpdateBlock(block.id, { content: base64 })
      toast.success("อัปโหลดรูปสำเร็จ")
    } catch {
      toast.error("อัปโหลดรูปล้มเหลว")
    }
  }

  const borderColor = block.type === "custom_text" ? "border-blue-200 dark:border-blue-800" : block.type === "custom_image" ? "border-green-200 dark:border-green-800" : ""

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border bg-card ${borderColor} ${isDragging ? "shadow-lg ring-2 ring-primary" : "hover:shadow-sm"} ${!block.enabled ? "opacity-50" : ""}`}
    >
      <div className="flex items-center gap-3 p-3">
        <button
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5" />
        </button>

        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="h-7 text-sm"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveLabel()
                  if (e.key === "Escape") { setIsEditing(false); setEditValue(block.label) }
                }}
              />
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={handleSaveLabel}>
                <Check className="h-3.5 w-3.5 text-green-600" />
              </Button>
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => { setIsEditing(false); setEditValue(block.label) }}>
                <X className="h-3.5 w-3.5 text-red-500" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {block.type === "custom_text" && <Type className="h-3.5 w-3.5 text-blue-500" />}
              {block.type === "custom_image" && <ImageIcon className="h-3.5 w-3.5 text-green-500" />}
              <span className="text-sm font-medium truncate">{block.label}</span>
              <button
                className="text-muted-foreground hover:text-foreground"
                onClick={() => { setEditValue(block.label); setIsEditing(true) }}
              >
                <Pencil className="h-3 w-3" />
              </button>
              {isCustom && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {block.type === "custom_text" ? "ข้อความ" : "รูปภาพ"}
                </Badge>
              )}
            </div>
          )}
          <span className="text-xs text-muted-foreground font-mono">{block.id}</span>
        </div>

        {isCustom && (
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setExpanded(!expanded)}>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        )}

        {isCustom && onDelete && (
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:text-red-700" onClick={() => onDelete(block.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        )}

        <Switch
          checked={block.enabled}
          onCheckedChange={(checked) => onToggle(block.id, checked)}
        />
      </div>

      {/* Custom block editor panel */}
      {isCustom && expanded && (
        <div className="px-3 pb-3 pt-1 border-t space-y-3">
          {block.type === "custom_text" && (
            <>
              <Textarea
                value={block.content || ""}
                onChange={(e) => onUpdateBlock(block.id, { content: e.target.value })}
                placeholder="พิมพ์ข้อความที่ต้องการแสดงใน PDF..."
                className="text-sm min-h-[60px]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">ขนาด:</span>
                {(["small", "medium", "large"] as const).map(s => (
                  <Button
                    key={s}
                    size="sm"
                    variant={block.fontSize === s ? "default" : "outline"}
                    className="h-7 text-xs px-2"
                    onClick={() => onUpdateBlock(block.id, { fontSize: s })}
                  >
                    {s === "small" ? "เล็ก" : s === "medium" ? "กลาง" : "ใหญ่"}
                  </Button>
                ))}
                <Separator orientation="vertical" className="h-5" />
                <Button
                  size="sm"
                  variant={block.fontStyle === "bold" ? "default" : "outline"}
                  className="h-7 w-7 p-0"
                  onClick={() => onUpdateBlock(block.id, { fontStyle: block.fontStyle === "bold" ? "normal" : "bold" })}
                >
                  <Bold className="h-3.5 w-3.5" />
                </Button>
                <Separator orientation="vertical" className="h-5" />
                <Button size="sm" variant={block.align === "left" || !block.align ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "left" })}>
                  <AlignLeft className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant={block.align === "center" ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "center" })}>
                  <AlignCenter className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant={block.align === "right" ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "right" })}>
                  <AlignRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </>
          )}
          {block.type === "custom_image" && (
            <>
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-1" />
                  อัปโหลดรูป
                </Button>
                {block.content && (
                  <Badge variant="secondary" className="text-xs">มีรูปแล้ว ✓</Badge>
                )}
              </div>
              {block.content && (
                <div className="border rounded p-2 bg-muted/50">
                  <img src={block.content} alt="preview" className="max-h-24 object-contain" />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">ความกว้าง (mm):</span>
                <Input
                  type="number"
                  value={block.imageWidth || 60}
                  onChange={(e) => onUpdateBlock(block.id, { imageWidth: Math.max(10, Math.min(180, Number(e.target.value) || 60)) })}
                  className="h-7 w-20 text-sm"
                  min={10}
                  max={180}
                />
                <Separator orientation="vertical" className="h-5" />
                <Button size="sm" variant={block.align === "left" || !block.align ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "left" })}>
                  <AlignLeft className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant={block.align === "center" ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "center" })}>
                  <AlignCenter className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant={block.align === "right" ? "default" : "outline"} className="h-7 w-7 p-0" onClick={() => onUpdateBlock(block.id, { align: "right" })}>
                  <AlignRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function FormSettingsPage() {
  const [activeTab, setActiveTab] = React.useState<FormType>("prescription")
  const [blocks, setBlocks] = React.useState<FormBlock[]>([])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // Load blocks when tab changes
  React.useEffect(() => {
    setBlocks(getFormLayout(activeTab))
  }, [activeTab])

  // Auto-save on any change
  const saveBlocks = React.useCallback((newBlocks: FormBlock[]) => {
    setBlocks(newBlocks)
    saveFormLayout(activeTab, newBlocks)
  }, [activeTab])

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = blocks.findIndex(b => b.id === active.id)
    const newIndex = blocks.findIndex(b => b.id === over.id)
    const newBlocks = arrayMove(blocks, oldIndex, newIndex)
    saveBlocks(newBlocks)
    toast.success("เปลี่ยนลำดับสำเร็จ")
  }

  const handleToggle = (id: string, enabled: boolean) => {
    const newBlocks = blocks.map(b => b.id === id ? { ...b, enabled } : b)
    saveBlocks(newBlocks)
  }

  const handleEditLabel = (id: string, label: string) => {
    const newBlocks = blocks.map(b => b.id === id ? { ...b, label } : b)
    saveBlocks(newBlocks)
    toast.success("แก้ไขชื่อสำเร็จ")
  }

  const handleUpdateBlock = (id: string, updates: Partial<FormBlock>) => {
    const newBlocks = blocks.map(b => b.id === id ? { ...b, ...updates } : b)
    saveBlocks(newBlocks)
  }

  const handleDelete = (id: string) => {
    const newBlocks = blocks.filter(b => b.id !== id)
    saveBlocks(newBlocks)
    toast.success("ลบบล็อกสำเร็จ")
  }

  const handleAddCustomText = () => {
    const newBlock = createCustomTextBlock("ข้อความใหม่")
    const newBlocks = [...blocks, { ...newBlock, order: blocks.length }]
    saveBlocks(newBlocks)
    toast.success("เพิ่มบล็อกข้อความ")
  }

  const handleAddCustomImage = () => {
    const newBlock = createCustomImageBlock("รูปภาพใหม่")
    const newBlocks = [...blocks, { ...newBlock, order: blocks.length }]
    saveBlocks(newBlocks)
    toast.success("เพิ่มบล็อกรูปภาพ")
  }

  const handleReset = () => {
    resetFormLayout(activeTab)
    setBlocks(getDefaultBlocks(activeTab))
    toast.success(`รีเซ็ตฟอร์ม "${FORM_TYPE_LABELS[activeTab]}" เรียบร้อย`)
  }

  const enabledCount = blocks.filter(b => b.enabled).length
  const totalCount = blocks.length
  const customCount = blocks.filter(b => b.type === "custom_text" || b.type === "custom_image").length

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4 z-10">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/settings">Settings</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>ตั้งค่าฟอร์ม</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6 overflow-y-auto">
        <div>
          <h1 className="text-2xl font-bold">ตั้งค่าฟอร์มเอกสาร</h1>
          <p className="text-muted-foreground">แก้ไข ลำดับ, เปิด/ปิด, แก้ชื่อ, เพิ่มข้อความ/รูปภาพ ของแต่ละส่วนในเอกสาร PDF ทั้ง 6 ประเภท</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FormType)}>
          <TabsList className="flex-wrap h-auto gap-1">
            {(Object.keys(FORM_TYPE_LABELS) as FormType[]).map(ft => (
              <TabsTrigger key={ft} value={ft} className="text-xs">
                <FileText className="h-3.5 w-3.5 mr-1" />
                {FORM_TYPE_LABELS[ft]}
              </TabsTrigger>
            ))}
          </TabsList>

          {(Object.keys(FORM_TYPE_LABELS) as FormType[]).map(ft => (
            <TabsContent key={ft} value={ft}>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        {FORM_TYPE_LABELS[ft]}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        ลากเพื่อเปลี่ยนลำดับ • คลิก ✏️ แก้ชื่อ • Switch เปิด/ปิด
                        <Badge variant="secondary" className="ml-2">{enabledCount}/{totalCount} เปิด</Badge>
                        {customCount > 0 && <Badge variant="outline" className="ml-1">{customCount} custom</Badge>}
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleReset}>
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Reset to Default
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-2">
                        {blocks.map(block => (
                          <SortableBlock
                            key={block.id}
                            block={block}
                            onToggle={handleToggle}
                            onEditLabel={handleEditLabel}
                            onDelete={(block.type === "custom_text" || block.type === "custom_image") ? handleDelete : undefined}
                            onUpdateBlock={handleUpdateBlock}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>

                  {/* Add custom block buttons */}
                  <div className="flex items-center gap-2 pt-2 border-t">
                    <span className="text-sm text-muted-foreground">เพิ่มบล็อก:</span>
                    <Button size="sm" variant="outline" onClick={handleAddCustomText}>
                      <Plus className="h-4 w-4 mr-1" />
                      <Type className="h-4 w-4 mr-1" />
                      ข้อความ
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleAddCustomImage}>
                      <Plus className="h-4 w-4 mr-1" />
                      <ImageIcon className="h-4 w-4 mr-1" />
                      รูปภาพ
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </>
  )
}
