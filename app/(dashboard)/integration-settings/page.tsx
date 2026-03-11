"use client"

import * as React from "react"
import { Key, Plus, Trash2, Copy, Shield, Clock, AlertTriangle, CheckSquare, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import { toast } from "sonner"
import {
  integrationApiKeyApi,
  type IntegrationAPIKey,
} from "@/lib/api"

const AVAILABLE_SCOPES = [
  { group: "คลินิก / EMR", scopes: [
    { value: "patients", label: "คนไข้ (Patients)" },
    { value: "doctors", label: "แพทย์ (Doctors)" },
    { value: "appointments", label: "นัดหมาย (Appointments)" },
    { value: "opd", label: "OPD Visits" },
    { value: "treatments", label: "การรักษา (Treatments)" },
    { value: "medications", label: "คลังยา (Medications)" },
    { value: "prescriptions", label: "ใบสั่งยา (Prescriptions)" },
    { value: "clinics", label: "สาขาคลินิก (Clinics)" },
    { value: "clinic-services", label: "บริการ/หัตถการ" },
    { value: "examination-rooms", label: "ห้องตรวจ" },
  ]},
  { group: "การเงิน / ERP", scopes: [
    { value: "finance", label: "การเงิน (Finance)" },
    { value: "payments", label: "ชำระเงิน (Payments)" },
    { value: "inventory", label: "คลังสินค้า (Inventory)" },
    { value: "stock", label: "Stock Movements" },
  ]},
  { group: "CRM / คอร์ส", scopes: [
    { value: "crm", label: "CRM ลูกค้า" },
    { value: "loyalty", label: "Loyalty แต้ม" },
    { value: "courses", label: "คอร์ส / Bundle" },
  ]},
  { group: "โชว์รูม / ศูนย์ซ่อม", scopes: [
    { value: "cars", label: "รถ / อะไหล่ / จอง / ซ่อม" },
  ]},
  { group: "LIS & PACS", scopes: [
    { value: "lis", label: "LIS (Lab Results)" },
    { value: "pacs", label: "PACS (Radiology)" },
  ]},
]

export default function IntegrationSettingsPage() {
  const [keys, setKeys] = React.useState<IntegrationAPIKey[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [showKeyDialog, setShowKeyDialog] = React.useState(false)
  const [newKeyPlaintext, setNewKeyPlaintext] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)
  const [keyName, setKeyName] = React.useState("")
  const [selectedScopes, setSelectedScopes] = React.useState<string[]>([])
  const [useAllScopes, setUseAllScopes] = React.useState(false)

  const fetchKeys = async () => {
    setIsLoading(true)
    const res = await integrationApiKeyApi.list()
    if (res.data) setKeys(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchKeys() }, [])

  const toggleScope = (scope: string) => {
    setSelectedScopes(prev =>
      prev.includes(scope) ? prev.filter(s => s !== scope) : [...prev, scope]
    )
  }

  const buildScopes = (): string[] => {
    if (useAllScopes) return ["*"]
    const result: string[] = []
    selectedScopes.forEach(s => {
      result.push(s + ":read", s + ":write")
    })
    return result
  }

  const handleCreate = async () => {
    if (!keyName.trim()) { toast.error("กรุณาใส่ชื่อ API Key"); return }
    const scopes = buildScopes()
    if (scopes.length === 0) { toast.error("กรุณาเลือก scope อย่างน้อย 1 รายการ"); return }
    setIsSaving(true)
    const res = await integrationApiKeyApi.create({ keyName: keyName.trim(), scopes })
    if (res.error) {
      toast.error("สร้างไม่สำเร็จ: " + res.error)
    } else if (res.data) {
      setNewKeyPlaintext(res.data.apiKey)
      setShowCreateDialog(false)
      setShowKeyDialog(true)
      setKeyName("")
      setSelectedScopes([])
      setUseAllScopes(false)
      fetchKeys()
    }
    setIsSaving(false)
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`ลบ API Key "${name}" ?`)) return
    const res = await integrationApiKeyApi.delete(id)
    if (res.error) toast.error("ลบไม่สำเร็จ")
    else {
      toast.success("ลบ API Key สำเร็จ")
      fetchKeys()
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("คัดลอกแล้ว!")
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>API Integration Settings</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Guide Card */}
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-blue-600" />
              คู่มือ Public API สำหรับบริษัทพาร์ทเนอร์
            </CardTitle>
            <CardDescription>ให้บริษัทอื่นเชื่อมต่อกับระบบเราผ่าน REST API (แพ็คเกจรายปี Premium)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>1.</strong> สร้าง API Key ด้านล่าง → เลือก scopes ที่ต้องการเปิดให้เข้าถึง</p>
            <p><strong>2.</strong> ส่ง API Key + Base URL ให้พาร์ทเนอร์:</p>
            <div className="ml-4 space-y-1 text-muted-foreground">
              <p>• Base URL: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">/api/v1/</code></p>
              <p>• ตัวอย่าง: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">GET /api/v1/patients</code>, <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">POST /api/v1/appointments</code></p>
            </div>
            <p><strong>3.</strong> ส่ง Header: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">X-API-Key: clsk_a1b2c3...</code></p>
            <p><strong>4.</strong> Rate limit: 100 requests/นาที — Response format: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">{"{ data, meta, error }"}</code></p>
            <p><strong>5.</strong> ดู API Docs ทั้งหมดได้ที่เมนู &quot;API Docs&quot;</p>
          </CardContent>
        </Card>

        {/* API Keys */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">API Keys</h2>
          <Button onClick={() => setShowCreateDialog(true)} size="sm">
            <Plus className="mr-2 h-4 w-4" /> สร้าง API Key
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ Key</TableHead>
                <TableHead>Key Prefix</TableHead>
                <TableHead>Scopes</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>ใช้ล่าสุด</TableHead>
                <TableHead>สร้างเมื่อ</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">กำลังโหลด...</TableCell></TableRow>
              ) : keys.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">ยังไม่มี API Key — สร้างใหม่เพื่อเริ่มเชื่อมต่อ</TableCell></TableRow>
              ) : (
                keys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      {k.keyName}
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{k.keyPrefix}...</code>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap max-w-[200px]">
                        {k.scopes?.includes("*") ? (
                          <Badge variant="default" className="text-xs">ทุกโมดูล (*)</Badge>
                        ) : (
                          k.scopes?.slice(0, 4).map((s) => (
                            <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                          ))
                        )}
                        {k.scopes && !k.scopes.includes("*") && k.scopes.length > 4 && (
                          <Badge variant="secondary" className="text-xs">+{k.scopes.length - 4}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={k.isActive ? "default" : "destructive"}>
                        {k.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {k.lastUsedAt ? (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(k.lastUsedAt).toLocaleString("th-TH")}
                        </span>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(k.createdAt).toLocaleDateString("th-TH")}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(k.id, k.keyName)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create Dialog with Scope Selector */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>สร้าง API Key ใหม่</DialogTitle>
            <DialogDescription>สร้าง key สำหรับบริษัทพาร์ทเนอร์เพื่อเชื่อมต่อกับระบบ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ชื่อ Key (เช่น ชื่อบริษัท / vendor)</Label>
              <Input
                placeholder="เช่น Partner Corp, Sysmex LIS"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
              />
            </div>

            <div>
              <Label className="mb-2 block">Scopes (สิทธิ์การเข้าถึง)</Label>

              {/* Select All */}
              <div
                className="flex items-center gap-2 p-2 rounded-md border mb-3 cursor-pointer hover:bg-gray-50"
                onClick={() => { setUseAllScopes(!useAllScopes); if (!useAllScopes) setSelectedScopes([]) }}
              >
                {useAllScopes ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
                <span className="font-medium text-sm">เปิดทุกโมดูล (*) — Full Access</span>
              </div>

              {!useAllScopes && (
                <div className="space-y-3">
                  {AVAILABLE_SCOPES.map((group) => (
                    <div key={group.group}>
                      <p className="text-xs font-semibold text-muted-foreground mb-1.5">{group.group}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {group.scopes.map((s) => (
                          <div
                            key={s.value}
                            className={`flex items-center gap-2 p-1.5 rounded border text-sm cursor-pointer hover:bg-gray-50 ${
                              selectedScopes.includes(s.value) ? "border-primary bg-primary/5" : "border-gray-200"
                            }`}
                            onClick={() => toggleScope(s.value)}
                          >
                            {selectedScopes.includes(s.value) ? (
                              <CheckSquare className="h-3.5 w-3.5 text-primary shrink-0" />
                            ) : (
                              <Square className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            )}
                            <span className="truncate">{s.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreate} disabled={isSaving}>
              {isSaving ? "กำลังสร้าง..." : "สร้าง API Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Show Key Dialog (one-time) */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              API Key สร้างสำเร็จ
            </DialogTitle>
            <DialogDescription>
              คัดลอก API Key นี้ไว้ — จะแสดงเพียงครั้งเดียวเท่านั้น ไม่สามารถดูซ้ำได้
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Input readOnly value={newKeyPlaintext} className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={() => copyToClipboard(newKeyPlaintext)}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              ส่ง Key นี้ให้พาร์ทเนอร์ → ใช้ Header: <code>X-API-Key: {"{key}"}</code> → เรียก <code>/api/v1/*</code>
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => { setShowKeyDialog(false); setNewKeyPlaintext("") }}>ปิด</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
