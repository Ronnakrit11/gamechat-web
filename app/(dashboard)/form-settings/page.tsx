"use client"

import * as React from "react"
import { GripVertical, RotateCcw, Eye, FileText, Pencil, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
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
} from "@/lib/form-layout-settings"

// Sortable block item
function SortableBlock({
  block,
  onToggle,
  onEditLabel,
}: {
  block: FormBlock
  onToggle: (id: string, enabled: boolean) => void
  onEditLabel: (id: string, label: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const [isEditing, setIsEditing] = React.useState(false)
  const [editValue, setEditValue] = React.useState(block.label)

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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 rounded-lg border bg-card ${isDragging ? "shadow-lg ring-2 ring-primary" : "hover:shadow-sm"} ${!block.enabled ? "opacity-50" : ""}`}
    >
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
            <span className="text-sm font-medium truncate">{block.label}</span>
            <button
              className="text-muted-foreground hover:text-foreground"
              onClick={() => { setEditValue(block.label); setIsEditing(true) }}
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        )}
        <span className="text-xs text-muted-foreground font-mono">{block.id}</span>
      </div>

      <Switch
        checked={block.enabled}
        onCheckedChange={(checked) => onToggle(block.id, checked)}
      />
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

  const handleReset = () => {
    resetFormLayout(activeTab)
    setBlocks(getDefaultBlocks(activeTab))
    toast.success(`รีเซ็ตฟอร์ม "${FORM_TYPE_LABELS[activeTab]}" เรียบร้อย`)
  }

  const enabledCount = blocks.filter(b => b.enabled).length
  const totalCount = blocks.length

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
          <p className="text-muted-foreground">แก้ไข ลำดับ, เปิด/ปิด, แก้ชื่อ ของแต่ละส่วนในเอกสาร PDF ทั้ง 6 ประเภท</p>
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
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleReset}>
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Reset to Default
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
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
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </>
  )
}
