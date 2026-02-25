"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type Connection,
  Handle,
  Position,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Plus, Trash2, MessageSquare, Image, X, ArrowLeft, Save, CalendarCheck } from "lucide-react"
import Link from "next/link"
import {
  greetingMessageApi,
  greetingFlowApi,
  type GreetingMessage,
  type FlowNode,
  type ImagemapData,
} from "@/lib/api"

// --- Custom Node Component ---
function FlowNodeComponent({ data }: { data: any }) {
  const isRoot = data.isRoot
  const nodeType = data.nodeType || "text"

  return (
    <div className={`rounded-lg border shadow-sm bg-white min-w-[220px] max-w-[280px] ${isRoot ? "border-blue-400 border-2" : "border-gray-200"}`}>
      <Handle type="target" position={Position.Left} className="!bg-gray-400 !w-2.5 !h-2.5" />

      <div className={`px-3 py-2 rounded-t-lg text-xs font-medium flex items-center gap-1.5 ${isRoot ? "bg-blue-50 text-blue-700" : nodeType === "imagemap" ? "bg-purple-50 text-purple-700" : nodeType === "book_appointment" ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-600"}`}>
        {isRoot ? (
          <><MessageSquare className="h-3 w-3" /> ข้อความต้อนรับ</>
        ) : nodeType === "imagemap" ? (
          <><Image className="h-3 w-3" /> Imagemap</>
        ) : nodeType === "book_appointment" ? (
          <><CalendarCheck className="h-3 w-3" /> จองนัดหมาย</>
        ) : (
          <><MessageSquare className="h-3 w-3" /> ข้อความ</>
        )}
      </div>

      {data.triggerText && (
        <div className="px-3 py-1.5 bg-amber-50 border-b text-xs text-amber-700 font-medium">
          เมื่อกด: &quot;{data.triggerText}&quot;
        </div>
      )}

      <div className="px-3 py-2 text-xs text-gray-600 whitespace-pre-wrap line-clamp-4">
        {data.label || "(ไม่มีข้อความ)"}
      </div>

      {data.quickReplies && data.quickReplies.length > 0 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1">
          {data.quickReplies.map((qr: string, i: number) => (
            <Badge key={i} variant="outline" className="text-[10px] px-1.5 py-0">{qr}</Badge>
          ))}
        </div>
      )}

      {nodeType === "imagemap" && data.imagemapData?.actions?.length > 0 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1">
          {data.imagemapData.actions.map((a: any, i: number) => (
            <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">{a.text}</Badge>
          ))}
        </div>
      )}

      <Handle type="source" position={Position.Right} className="!bg-blue-400 !w-2.5 !h-2.5" />
    </div>
  )
}

const nodeTypes = { flowNode: FlowNodeComponent }

// --- Main Page ---
export default function FlowEditorPage() {
  const params = useParams()
  const router = useRouter()
  const greetingId = params.id as string

  const [greeting, setGreeting] = React.useState<GreetingMessage | null>(null)
  const [flowNodes, setFlowNodes] = React.useState<FlowNode[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingNode, setEditingNode] = React.useState<FlowNode | null>(null)
  const [parentNodeId, setParentNodeId] = React.useState<string | null>(null)
  const [triggerText, setTriggerText] = React.useState("")
  const [formGoToNodeId, setFormGoToNodeId] = React.useState<string | null>(null)
  const [formCaptureResponse, setFormCaptureResponse] = React.useState(false)
  const [formUseAiReply, setFormUseAiReply] = React.useState(false)

  // Form state
  const [formNodeType, setFormNodeType] = React.useState<"text" | "imagemap" | "book_appointment">("text")
  const [formBookingType, setFormBookingType] = React.useState<string>("clinic_appointment")
  const [formMessageText, setFormMessageText] = React.useState("")
  const [formImageUrl, setFormImageUrl] = React.useState("")
  const [formQuickReplies, setFormQuickReplies] = React.useState<string[]>([])
  const [newQuickReply, setNewQuickReply] = React.useState("")
  // Imagemap form
  const [formImgAltText, setFormImgAltText] = React.useState("")
  const [formImgMessageText, setFormImgMessageText] = React.useState("")
  const [formImgBaseUrl, setFormImgBaseUrl] = React.useState("")
  const [formImgWidth, setFormImgWidth] = React.useState(1040)
  const [formImgHeight, setFormImgHeight] = React.useState(1040)
  const [formImgActions, setFormImgActions] = React.useState<{ text: string; x: number; y: number; width: number; height: number }[]>([])

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const [gRes, nRes] = await Promise.all([
        greetingMessageApi.list(),
        greetingFlowApi.listNodes(greetingId),
      ])
      const g = gRes.data?.find((item: GreetingMessage) => item.id === greetingId) || null
      setGreeting(g)
      setFlowNodes(nRes.data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [greetingId])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  // Persist node positions in localStorage
  const positionKey = `flow-positions-${greetingId}`

  const loadSavedPositions = (): Record<string, { x: number; y: number }> => {
    try {
      const saved = localStorage.getItem(positionKey)
      return saved ? JSON.parse(saved) : {}
    } catch { return {} }
  }

  const savePositions = React.useCallback((currentNodes: Node[]) => {
    const positions: Record<string, { x: number; y: number }> = {}
    for (const n of currentNodes) {
      positions[n.id] = n.position
    }
    localStorage.setItem(positionKey, JSON.stringify(positions))
  }, [positionKey])

  // Save positions when nodes are dragged
  const handleNodesChange = React.useCallback((changes: any) => {
    onNodesChange(changes)
    const hasDrag = changes.some((c: any) => c.type === "position" && c.dragging === false)
    if (hasDrag) {
      // Use setTimeout to read the latest nodes state after React updates
      setTimeout(() => {
        setNodes((currentNodes) => {
          savePositions(currentNodes)
          return currentNodes
        })
      }, 0)
    }
  }, [onNodesChange, savePositions, setNodes])

  // Build React Flow nodes/edges from flowNodes + greeting root
  React.useEffect(() => {
    if (!greeting) return

    const savedPositions = loadSavedPositions()
    const rfNodes: Node[] = []
    const rfEdges: Edge[] = []

    // Root node (greeting message)
    rfNodes.push({
      id: "root",
      type: "flowNode",
      position: savedPositions["root"] || { x: 50, y: 200 },
      data: {
        label: greeting.messageText,
        isRoot: true,
        nodeType: "text",
        quickReplies: greeting.quickReplies,
      },
    })

    // Build position map
    const childrenMap: Record<string, FlowNode[]> = {}
    for (const n of flowNodes) {
      const key = n.parentNodeId || "root"
      if (!childrenMap[key]) childrenMap[key] = []
      childrenMap[key].push(n)
    }

    // BFS to position nodes
    const queue: { id: string; depth: number; index: number; parentCount: number }[] = []
    const rootChildren = childrenMap["root"] || []
    rootChildren.forEach((child, i) => {
      queue.push({ id: child.id, depth: 1, index: i, parentCount: rootChildren.length })
    })

    let processed = 0
    while (processed < queue.length) {
      const item = queue[processed]
      processed++
      const node = flowNodes.find((n) => n.id === item.id)
      if (!node) continue

      const defaultX = 50 + item.depth * 320
      const ySpacing = 220
      const yOffset = (item.index - (item.parentCount - 1) / 2) * ySpacing
      const defaultY = 200 + yOffset

      rfNodes.push({
        id: node.id,
        type: "flowNode",
        position: savedPositions[node.id] || { x: defaultX, y: defaultY },
        data: {
          label: node.nodeType === "imagemap" ? `[Imagemap] ${node.imagemapData?.altText || ""}` : node.messageText,
          isRoot: false,
          nodeType: node.nodeType,
          triggerText: node.triggerText,
          quickReplies: node.quickReplies,
          imagemapData: node.imagemapData,
        },
      })

      // Edge from parent
      const sourceId = node.parentNodeId || "root"
      rfEdges.push({
        id: `e-${sourceId}-${node.id}`,
        source: sourceId,
        target: node.id,
        animated: true,
        style: { stroke: "#94a3b8" },
        label: node.triggerText,
        labelStyle: { fontSize: 10 },
      })

      // Queue children
      const nodeChildren = childrenMap[node.id] || []
      nodeChildren.forEach((child, i) => {
        queue.push({ id: child.id, depth: item.depth + 1, index: i, parentCount: nodeChildren.length })
      })
    }

    setNodes(rfNodes)
    setEdges(rfEdges)
  }, [greeting, flowNodes, setNodes, setEdges])

  const onConnect = React.useCallback((connection: Connection) => {
    setEdges((eds) => addEdge({ ...connection, animated: true }, eds))
  }, [setEdges])

  // --- Node CRUD ---
  const resetForm = () => {
    setFormNodeType("text")
    setFormBookingType("clinic_appointment")
    setFormMessageText("")
    setFormImageUrl("")
    setFormQuickReplies([])
    setNewQuickReply("")
    setFormImgAltText("")
    setFormImgMessageText("")
    setFormImgBaseUrl("")
    setFormImgWidth(1040)
    setFormImgHeight(1040)
    setFormImgActions([])
    setEditingNode(null)
    setParentNodeId(null)
    setTriggerText("")
    setFormGoToNodeId(null)
    setFormCaptureResponse(false)
    setFormUseAiReply(false)
  }

  const openAddNodeDialog = (parentId: string | null, trigger?: string) => {
    resetForm()
    setParentNodeId(parentId === "root" ? null : parentId)
    if (trigger) setTriggerText(trigger)
    setIsDialogOpen(true)
  }

  const openEditNodeDialog = (node: FlowNode) => {
    setEditingNode(node)
    setParentNodeId(node.parentNodeId)
    setTriggerText(node.triggerText)
    setFormGoToNodeId(node.goToNodeId || null)
    setFormCaptureResponse(node.captureResponse || false)
    setFormUseAiReply(node.useAiReply || false)
    setFormNodeType(node.nodeType as "text" | "imagemap" | "book_appointment")
    setFormBookingType(node.bookingType || "clinic_appointment")
    setFormMessageText(node.messageText)
    setFormImageUrl(node.imageUrl || "")
    setFormQuickReplies(node.quickReplies || [])
    setNewQuickReply("")
    if (node.imagemapData) {
      setFormImgAltText(node.imagemapData.altText || "")
      setFormImgMessageText(node.imagemapData.messageText || "")
      setFormImgBaseUrl(node.imagemapData.baseUrl || "")
      setFormImgWidth(node.imagemapData.baseSize?.width || 1040)
      setFormImgHeight(node.imagemapData.baseSize?.height || 1040)
      setFormImgActions(
        (node.imagemapData.actions || []).map((a) => ({
          text: a.text,
          x: a.area.x,
          y: a.area.y,
          width: a.area.width,
          height: a.area.height,
        }))
      )
    }
    setIsDialogOpen(true)
  }

  const handleSaveNode = async () => {
    const imagemapData: ImagemapData = {
      altText: formImgAltText,
      messageText: formImgMessageText,
      baseUrl: formImgBaseUrl,
      baseSize: { width: formImgWidth, height: formImgHeight },
      actions: formImgActions.map((a) => ({
        type: "message",
        text: a.text,
        area: { x: a.x, y: a.y, width: a.width, height: a.height },
      })),
    }

    const data: Partial<FlowNode> = {
      parentNodeId: parentNodeId,
      triggerText: triggerText,
      goToNodeId: formGoToNodeId,
      captureResponse: formCaptureResponse,
      useAiReply: formUseAiReply,
      nodeType: formNodeType,
      bookingType: formNodeType === "book_appointment" ? formBookingType : "",
      messageText: formMessageText,
      imageUrl: formImageUrl,
      quickReplies: formQuickReplies,
      imagemapData: imagemapData,
    }

    if (editingNode) {
      const res = await greetingFlowApi.updateNode(greetingId, editingNode.id, data)
      if (res.error) {
        toast.error("แก้ไข Node ไม่สำเร็จ")
        return
      }
      toast.success("แก้ไข Node สำเร็จ")
    } else {
      const res = await greetingFlowApi.createNode(greetingId, data)
      if (res.error) {
        toast.error("สร้าง Node ไม่สำเร็จ: " + res.error)
        return
      }
      toast.success("สร้าง Node สำเร็จ")
    }

    setIsDialogOpen(false)
    resetForm()
    fetchData()
  }

  const handleDeleteNode = async (nodeId: string) => {
    if (!confirm("ต้องการลบ Node นี้? (Node ลูกทั้งหมดจะถูกลบด้วย)")) return
    const res = await greetingFlowApi.deleteNode(greetingId, nodeId)
    if (res.error) {
      toast.error("ลบไม่สำเร็จ")
      return
    }
    toast.success("ลบ Node สำเร็จ")
    fetchData()
  }

  const addQuickReply = () => {
    const label = newQuickReply.trim()
    if (!label) return
    if (formQuickReplies.length >= 13) { toast.error("สูงสุด 13 ปุ่ม"); return }
    if (label.length > 20) { toast.error("ไม่เกิน 20 ตัวอักษร"); return }
    setFormQuickReplies([...formQuickReplies, label])
    setNewQuickReply("")
  }

  const addImgAction = () => {
    setFormImgActions([...formImgActions, { text: "", x: 0, y: 0, width: 520, height: 520 }])
  }

  // Handle node click to edit
  const onNodeClick = React.useCallback((_: any, node: Node) => {
    if (node.id === "root") return // root is edited from greeting page
    const fn = flowNodes.find((n) => n.id === node.id)
    if (fn) openEditNodeDialog(fn)
  }, [flowNodes])

  if (isLoading) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">กำลังโหลด...</div>
  }

  // Build a quick list of all "trigger slots" (quick replies / imagemap actions that don't have a child node yet)
  const usedTriggers = new Set(flowNodes.map((n) => `${n.parentNodeId || "root"}:${n.triggerText}`))

  const availableSlots: { parentId: string; parentLabel: string; trigger: string }[] = []
  // Root quick replies
  if (greeting) {
    for (const qr of greeting.quickReplies || []) {
      if (!usedTriggers.has(`root:${qr}`)) {
        availableSlots.push({ parentId: "root", parentLabel: "ข้อความต้อนรับ", trigger: qr })
      }
    }
  }
  // Node quick replies + imagemap actions
  for (const n of flowNodes) {
    if (n.nodeType === "text") {
      for (const qr of n.quickReplies || []) {
        if (!usedTriggers.has(`${n.id}:${qr}`)) {
          availableSlots.push({ parentId: n.id, parentLabel: n.messageText.slice(0, 30), trigger: qr })
        }
      }
    }
    if (n.nodeType === "imagemap" && n.imagemapData?.actions) {
      for (const a of n.imagemapData.actions) {
        if (!usedTriggers.has(`${n.id}:${a.text}`)) {
          availableSlots.push({ parentId: n.id, parentLabel: `[Imagemap] ${n.imagemapData.altText}`.slice(0, 30), trigger: a.text })
        }
      }
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4 z-10">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link href="/greeting-message" className="text-sm text-muted-foreground hover:text-foreground">Greeting Message</Link>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Flow Editor</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="border-b bg-background px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link href="/greeting-message">
              <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> กลับ</Button>
            </Link>
            <span className="text-sm font-medium">{greeting?.lineAccountName || "Flow"}</span>
          </div>
          <div className="flex items-center gap-2">
            {availableSlots.length > 0 && (
              <Select onValueChange={(val) => {
                const slot = availableSlots[parseInt(val)]
                if (slot) openAddNodeDialog(slot.parentId === "root" ? null : slot.parentId, slot.trigger)
              }}>
                <SelectTrigger className="w-[240px] h-8 text-xs">
                  <SelectValue placeholder="เพิ่ม Node จากปุ่มที่ว่าง..." />
                </SelectTrigger>
                <SelectContent>
                  {availableSlots.map((slot, i) => (
                    <SelectItem key={i} value={String(i)} className="text-xs">
                      {slot.parentLabel} → &quot;{slot.trigger}&quot;
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button size="sm" onClick={() => openAddNodeDialog(null, "")}>
              <Plus className="h-4 w-4 mr-1" /> เพิ่ม Node
            </Button>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            minZoom={0.3}
            maxZoom={1.5}
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
          <button
            onClick={() => { localStorage.removeItem(positionKey); fetchData() }}
            className="absolute bottom-2 right-2 text-xs text-muted-foreground hover:text-foreground bg-background/80 px-2 py-1 rounded border"
          >
            Reset Flow
          </button>
        </div>
      </div>

      {/* Node Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingNode ? "แก้ไข Node" : "สร้าง Node ใหม่"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>ข้อความ Trigger (ปุ่มที่ลูกค้ากด)</Label>
              <Input value={triggerText} onChange={(e) => setTriggerText(e.target.value)} placeholder="เช่น สนใจสินค้า" />
            </div>

            <div className="space-y-2">
              <Label>ย้อนกลับไป Node (ไม่บังคับ)</Label>
              <Select value={formGoToNodeId || "__none__"} onValueChange={(v) => setFormGoToNodeId(v === "__none__" ? null : v)}>
                <SelectTrigger><SelectValue placeholder="ไม่ย้อนกลับ (ทำงานปกติ)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">ไม่ย้อนกลับ (ทำงานปกติ)</SelectItem>
                  {flowNodes.filter((n) => !editingNode || n.id !== editingNode.id).map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.triggerText || n.messageText?.substring(0, 30) || n.imagemapData?.altText || n.id.substring(0, 8)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">ถ้าเลือก จะข้ามไปแสดง Node ที่เลือกแทน (เช่น กลับเมนูหลัก)</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label>เก็บคำตอบ User</Label>
                <p className="text-xs text-muted-foreground">เมื่อ user พิมพ์ข้อความอิสระ จะเก็บและแจ้งเตือนผ่าน Telegram</p>
              </div>
              <Switch checked={formCaptureResponse} onCheckedChange={setFormCaptureResponse} />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 border-blue-200 bg-blue-50/50">
              <div className="space-y-0.5">
                <Label>ใช้ AI ตอบกลับ</Label>
                <p className="text-xs text-muted-foreground">เมื่อลูกค้าพิมพ์หลัง Node นี้ AI จะใช้ความรู้จาก "ความรู้ AI" ตอบอัตโนมัติ</p>
              </div>
              <Switch checked={formUseAiReply} onCheckedChange={setFormUseAiReply} />
            </div>

            <div className="space-y-2">
              <Label>ประเภท Node</Label>
              <Select value={formNodeType} onValueChange={(v) => setFormNodeType(v as "text" | "imagemap" | "book_appointment")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">ข้อความ + Quick Reply</SelectItem>
                  <SelectItem value="imagemap">Imagemap</SelectItem>
                  <SelectItem value="book_appointment">จองนัดหมาย (Bot Booking)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formNodeType === "book_appointment" && (
              <div className="space-y-3 rounded-lg border border-green-200 bg-green-50/50 p-3">
                <div className="space-y-2">
                  <Label>ประเภทการจอง</Label>
                  <Select value={formBookingType} onValueChange={setFormBookingType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clinic_appointment">นัดหมายคลินิก</SelectItem>
                      <SelectItem value="spa_booking">จอง Spa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-green-700">บอทจะถาม วันที่ → เลือก slot ว่าง → ชื่อ → เบอร์โทร → จองอัตโนมัติ + ลง Google Calendar</p>
              </div>
            )}

            {formNodeType === "text" && (
              <>
                <div className="space-y-2">
                  <Label>ข้อความ</Label>
                  <Textarea value={formMessageText} onChange={(e) => setFormMessageText(e.target.value)} placeholder="ข้อความที่ LINE OA จะส่ง..." rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>URL รูปภาพ (ถ้ามี)</Label>
                  <Input value={formImageUrl} onChange={(e) => setFormImageUrl(e.target.value)} placeholder="https://..." />
                </div>
                <div className="space-y-2">
                  <Label>Quick Reply (ปุ่มตอบเร็ว)</Label>
                  <div className="flex gap-2">
                    <Input value={newQuickReply} onChange={(e) => setNewQuickReply(e.target.value)} placeholder="เช่น ดูราคา" maxLength={20}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addQuickReply() } }} />
                    <Button type="button" variant="outline" size="sm" onClick={addQuickReply} className="shrink-0"><Plus className="h-4 w-4" /></Button>
                  </div>
                  {formQuickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {formQuickReplies.map((qr, i) => (
                        <Badge key={i} variant="secondary" className="flex items-center gap-1 pr-1">
                          {qr}
                          <button type="button" onClick={() => setFormQuickReplies(formQuickReplies.filter((_, j) => j !== i))} className="ml-0.5 hover:text-destructive"><X className="h-3 w-3" /></button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {formNodeType === "imagemap" && (
              <>
                <div className="space-y-2">
                  <Label>Alt Text (ข้อความทดแทน)</Label>
                  <Input value={formImgAltText} onChange={(e) => setFormImgAltText(e.target.value)} placeholder="เมนูหลัก" />
                </div>
                <div className="space-y-2">
                  <Label>ข้อความบนรูป (ไม่บังคับ)</Label>
                  <Textarea value={formImgMessageText} onChange={(e) => setFormImgMessageText(e.target.value)} placeholder="ข้อความที่จะแสดงด้านบนรูปภาพ..." rows={3} />
                  <p className="text-xs text-muted-foreground">ข้อความจะแสดงด้านบนรูปภาพและปุ่ม Action</p>
                </div>
                <div className="space-y-2">
                  <Label>Base URL (URL รูปภาพ) — ไม่บังคับ</Label>
                  <Input value={formImgBaseUrl} onChange={(e) => setFormImgBaseUrl(e.target.value)} placeholder="https://example.com/image (เว้นว่างได้)" />
                  <p className="text-xs text-muted-foreground">ถ้าไม่ใส่รูป จะแสดงเฉพาะปุ่ม Action เท่านั้น</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">ความกว้าง</Label>
                    <Input type="number" value={formImgWidth} onChange={(e) => setFormImgWidth(Number(e.target.value))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ความสูง</Label>
                    <Input type="number" value={formImgHeight} onChange={(e) => setFormImgHeight(Number(e.target.value))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>พื้นที่กด (Actions)</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addImgAction}><Plus className="h-3 w-3 mr-1" /> เพิ่ม</Button>
                  </div>
                  {formImgActions.map((action, i) => (
                    <div key={i} className="border rounded p-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">Action {i + 1}</span>
                        <button type="button" onClick={() => setFormImgActions(formImgActions.filter((_, j) => j !== i))} className="text-destructive"><X className="h-3.5 w-3.5" /></button>
                      </div>
                      <Input value={action.text} onChange={(e) => {
                        const updated = [...formImgActions]; updated[i].text = e.target.value; setFormImgActions(updated)
                      }} placeholder="ข้อความเมื่อกด (trigger)" className="text-xs h-8" />
                      <div className="grid grid-cols-4 gap-1">
                        <div><Label className="text-[10px]">X</Label><Input type="number" value={action.x} onChange={(e) => { const u = [...formImgActions]; u[i].x = Number(e.target.value); setFormImgActions(u) }} className="text-xs h-7" /></div>
                        <div><Label className="text-[10px]">Y</Label><Input type="number" value={action.y} onChange={(e) => { const u = [...formImgActions]; u[i].y = Number(e.target.value); setFormImgActions(u) }} className="text-xs h-7" /></div>
                        <div><Label className="text-[10px]">W</Label><Input type="number" value={action.width} onChange={(e) => { const u = [...formImgActions]; u[i].width = Number(e.target.value); setFormImgActions(u) }} className="text-xs h-7" /></div>
                        <div><Label className="text-[10px]">H</Label><Input type="number" value={action.height} onChange={(e) => { const u = [...formImgActions]; u[i].height = Number(e.target.value); setFormImgActions(u) }} className="text-xs h-7" /></div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {editingNode && (
              <Button variant="destructive" size="sm" className="w-full" onClick={() => { setIsDialogOpen(false); handleDeleteNode(editingNode.id) }}>
                <Trash2 className="h-4 w-4 mr-1" /> ลบ Node นี้
              </Button>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">ยกเลิก</Button>
            </DialogClose>
            <Button onClick={handleSaveNode}><Save className="h-4 w-4 mr-1" /> บันทึก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
