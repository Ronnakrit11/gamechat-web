"use client"

import * as React from "react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, Clock, MessageSquare, GitBranch } from "lucide-react"
import { followUpFlowApi, lineAccountApi, type FollowUpFlow, type LineAccount } from "@/lib/api"

export default function FlowManagementPage() {
  const [flows, setFlows] = React.useState<FollowUpFlow[]>([])
  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingFlow, setEditingFlow] = React.useState<FollowUpFlow | null>(null)

  // Form state
  const [formName, setFormName] = React.useState("")
  const [formLineAccountId, setFormLineAccountId] = React.useState("")
  const [formMessageText, setFormMessageText] = React.useState("")
  const [formImageUrl, setFormImageUrl] = React.useState("")
  const [formMaxPushes, setFormMaxPushes] = React.useState(3)
  const [formIntervalMinutes, setFormIntervalMinutes] = React.useState(60)
  const [formStartHour, setFormStartHour] = React.useState(9)
  const [formEndHour, setFormEndHour] = React.useState(21)

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const [flowsRes, accountsRes] = await Promise.all([
        followUpFlowApi.list(),
        lineAccountApi.list(),
      ])
      if (flowsRes.data) setFlows(flowsRes.data)
      if (accountsRes.data) setLineAccounts(accountsRes.data)
    } catch (error) {
      console.error("Failed to fetch data:", error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  const resetForm = () => {
    setFormName("")
    setFormLineAccountId("")
    setFormMessageText("")
    setFormImageUrl("")
    setFormMaxPushes(3)
    setFormIntervalMinutes(60)
    setFormStartHour(9)
    setFormEndHour(21)
    setEditingFlow(null)
  }

  const openCreateDialog = () => {
    resetForm()
    setIsDialogOpen(true)
  }

  const openEditDialog = (flow: FollowUpFlow) => {
    setEditingFlow(flow)
    setFormName(flow.name)
    setFormLineAccountId(flow.lineAccountId)
    setFormMessageText(flow.messageText)
    setFormImageUrl(flow.imageUrl || "")
    setFormMaxPushes(flow.maxPushes)
    setFormIntervalMinutes(flow.intervalMinutes)
    setFormStartHour(flow.allowedStartHour)
    setFormEndHour(flow.allowedEndHour)
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formName || !formLineAccountId || !formMessageText) {
      toast.error("กรุณากรอกข้อมูลให้ครบ")
      return
    }

    const data = {
      name: formName,
      lineAccountId: formLineAccountId,
      messageText: formMessageText,
      imageUrl: formImageUrl,
      maxPushes: formMaxPushes,
      intervalMinutes: formIntervalMinutes,
      allowedStartHour: formStartHour,
      allowedEndHour: formEndHour,
    }

    if (editingFlow) {
      const res = await followUpFlowApi.update(editingFlow.id, data)
      if (res.error) {
        toast.error("แก้ไข Flow ไม่สำเร็จ")
        return
      }
      toast.success("แก้ไข Flow สำเร็จ")
    } else {
      console.log("[CreateFlow] Sending data:", JSON.stringify(data))
      const res = await followUpFlowApi.create(data)
      console.log("[CreateFlow] Response:", JSON.stringify(res))
      if (res.error) {
        toast.error("สร้าง Flow ไม่สำเร็จ: " + res.error)
        return
      }
      toast.success("สร้าง Flow สำเร็จ")
    }

    setIsDialogOpen(false)
    resetForm()
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบ Flow นี้?")) return
    const res = await followUpFlowApi.delete(id)
    if (res.error) {
      toast.error("ลบ Flow ไม่สำเร็จ")
      return
    }
    toast.success("ลบ Flow สำเร็จ")
    fetchData()
  }

  const handleToggle = async (flow: FollowUpFlow) => {
    const res = await followUpFlowApi.update(flow.id, { isActive: !flow.isActive })
    if (res.error) {
      toast.error("เปลี่ยนสถานะไม่สำเร็จ")
      return
    }
    fetchData()
  }

  const formatInterval = (minutes: number) => {
    if (minutes < 60) return `${minutes} นาที`
    if (minutes === 60) return "1 ชั่วโมง"
    if (minutes < 1440) {
      const h = Math.floor(minutes / 60)
      const m = minutes % 60
      return m > 0 ? `${h} ชม. ${m} นาที` : `${h} ชั่วโมง`
    }
    if (minutes === 1440) return "1 วัน"
    return `${(minutes / 1440).toFixed(1)} วัน`
  }

  const hours = Array.from({ length: 24 }, (_, i) => i)

  return (
    <div className="flex flex-col h-full">
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>จัดการ Flow</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Follow-up Flow</h2>
            <p className="text-sm text-muted-foreground">ตั้งค่า push message อัตโนมัติไปหาลูกค้าที่ยังไม่ซื้อ/จ่าย</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                สร้าง Flow
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingFlow ? "แก้ไข Flow" : "สร้าง Flow ใหม่"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>ชื่อ Flow</Label>
                  <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="เช่น ติดตามลูกค้าใหม่" />
                </div>

                <div className="space-y-2">
                  <Label>LINE OA</Label>
                  <Select value={formLineAccountId} onValueChange={setFormLineAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก LINE OA" />
                    </SelectTrigger>
                    <SelectContent>
                      {lineAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>ข้อความที่จะ Push</Label>
                  <Textarea
                    value={formMessageText}
                    onChange={(e) => setFormMessageText(e.target.value)}
                    placeholder="ข้อความที่จะส่งไปหาลูกค้า..."
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label>URL รูปภาพ (ถ้ามี)</Label>
                  <Input value={formImageUrl} onChange={(e) => setFormImageUrl(e.target.value)} placeholder="https://..." />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>จำนวนครั้งสูงสุด</Label>
                    <Input type="number" min={1} max={50} value={formMaxPushes} onChange={(e) => setFormMaxPushes(Number(e.target.value))} />
                  </div>
                  <div className="space-y-2">
                    <Label>ทุกกี่นาที</Label>
                    <Input type="number" min={1} max={43200} value={formIntervalMinutes} onChange={(e) => setFormIntervalMinutes(Number(e.target.value))} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>เริ่ม Push ตั้งแต่ (ชม.)</Label>
                    <Select value={String(formStartHour)} onValueChange={(v) => setFormStartHour(Number(v))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {hours.map((h) => (
                          <SelectItem key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>หยุด Push หลัง (ชม.)</Label>
                    <Select value={String(formEndHour)} onValueChange={(v) => setFormEndHour(Number(v))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {hours.map((h) => (
                          <SelectItem key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">ยกเลิก</Button>
                </DialogClose>
                <Button onClick={handleSave}>{editingFlow ? "บันทึก" : "สร้าง"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : flows.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <GitBranch className="h-12 w-12 mb-4 opacity-50" />
              <p>ยังไม่มี Flow</p>
              <p className="text-sm">สร้าง Flow เพื่อ push message อัตโนมัติไปหาลูกค้า</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {flows.map((flow) => (
              <Card key={flow.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-base">{flow.name}</CardTitle>
                      <Badge variant={flow.isActive ? "default" : "secondary"}>
                        {flow.isActive ? "เปิด" : "ปิด"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={flow.isActive} onCheckedChange={() => handleToggle(flow)} />
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(flow)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(flow.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {flow.lineAccountName && (
                    <CardDescription>LINE OA: {flow.lineAccountName}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                      <p className="text-muted-foreground whitespace-pre-wrap">{flow.messageText}</p>
                    </div>
                    <div className="flex items-center gap-4 text-muted-foreground">
                      <span>Push สูงสุด {flow.maxPushes} ครั้ง</span>
                      <span>ทุก {formatInterval(flow.intervalMinutes)}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {String(flow.allowedStartHour).padStart(2, "0")}:00 - {String(flow.allowedEndHour).padStart(2, "0")}:00
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
