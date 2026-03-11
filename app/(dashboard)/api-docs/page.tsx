"use client"

import * as React from "react"
import { BookOpen, ChevronDown, ChevronRight, Copy, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import { toast } from "sonner"

interface Endpoint {
  method: "GET" | "POST" | "PUT" | "DELETE"
  path: string
  description: string
  scope: string
  params?: string
  body?: string
  response?: string
}

interface EndpointGroup {
  name: string
  scope: string
  endpoints: Endpoint[]
}

const API_GROUPS: EndpointGroup[] = [
  {
    name: "คนไข้ (Patients)",
    scope: "patients",
    endpoints: [
      { method: "GET", path: "/api/v1/patients", description: "ดึงรายชื่อคนไข้ทั้งหมด", scope: "patients:read", params: "?limit=50&offset=0", response: '{ "data": [{ "id", "firstName", "lastName", "hnNumber", "phone", ... }], "meta": { "total", "limit", "offset" } }' },
      { method: "GET", path: "/api/v1/patients/:id", description: "ดึงข้อมูลคนไข้ตาม ID", scope: "patients:read", response: '{ "data": { "id", "firstName", "lastName", "idCard", "dateOfBirth", "gender", "bloodType", "address", "phone", "email", "hnNumber", "allergies", ... } }' },
      { method: "POST", path: "/api/v1/patients", description: "สร้างคนไข้ใหม่", scope: "patients:write", body: '{ "firstName": "สมชาย", "lastName": "ใจดี", "phone": "0812345678", "hnNumber": "HN001" }' },
      { method: "PUT", path: "/api/v1/patients/:id", description: "แก้ไขข้อมูลคนไข้", scope: "patients:write", body: '{ "firstName": "สมชาย", "lastName": "ใจดี", "phone": "0899999999" }' },
      { method: "DELETE", path: "/api/v1/patients/:id", description: "ลบคนไข้", scope: "patients:write" },
    ],
  },
  {
    name: "แพทย์ (Doctors)",
    scope: "doctors",
    endpoints: [
      { method: "GET", path: "/api/v1/doctors", description: "ดึงรายชื่อแพทย์", scope: "doctors:read" },
      { method: "GET", path: "/api/v1/doctors/:id", description: "ดึงข้อมูลแพทย์", scope: "doctors:read" },
      { method: "POST", path: "/api/v1/doctors", description: "สร้างแพทย์ใหม่", scope: "doctors:write", body: '{ "name": "นพ.สมชาย", "licenseNumber": "12345", "specialty": "อายุรแพทย์" }' },
      { method: "PUT", path: "/api/v1/doctors/:id", description: "แก้ไขข้อมูลแพทย์", scope: "doctors:write" },
      { method: "DELETE", path: "/api/v1/doctors/:id", description: "ลบแพทย์", scope: "doctors:write" },
    ],
  },
  {
    name: "นัดหมาย (Appointments)",
    scope: "appointments",
    endpoints: [
      { method: "GET", path: "/api/v1/appointments", description: "ดึงรายการนัดหมาย", scope: "appointments:read", params: "?date=2025-01-01&status=scheduled" },
      { method: "GET", path: "/api/v1/appointments/:id", description: "ดึงข้อมูลนัดหมาย", scope: "appointments:read" },
      { method: "POST", path: "/api/v1/appointments", description: "สร้างนัดหมายใหม่", scope: "appointments:write", body: '{ "patientId": "uuid", "doctorId": "uuid", "appointmentDate": "2025-06-01", "appointmentTime": "10:00" }' },
      { method: "PUT", path: "/api/v1/appointments/:id", description: "แก้ไขนัดหมาย", scope: "appointments:write" },
      { method: "DELETE", path: "/api/v1/appointments/:id", description: "ลบนัดหมาย", scope: "appointments:write" },
    ],
  },
  {
    name: "OPD Visits",
    scope: "opd",
    endpoints: [
      { method: "GET", path: "/api/v1/opd-visits", description: "ดึงรายการ OPD visits", scope: "opd:read", params: "?date=2025-01-01&status=in_progress" },
      { method: "GET", path: "/api/v1/opd-visits/:id", description: "ดึงข้อมูล OPD visit (รวม vitals)", scope: "opd:read" },
      { method: "POST", path: "/api/v1/opd-visits", description: "สร้าง OPD visit ใหม่", scope: "opd:write", body: '{ "patientId": "uuid", "doctorId": "uuid", "visitDate": "2025-06-01" }' },
      { method: "PUT", path: "/api/v1/opd-visits/:id", description: "แก้ไข OPD visit", scope: "opd:write" },
      { method: "DELETE", path: "/api/v1/opd-visits/:id", description: "ลบ OPD visit", scope: "opd:write" },
      { method: "GET", path: "/api/v1/opd-visits/:id/labs", description: "ดึงผล Lab ของ visit", scope: "opd:read" },
      { method: "POST", path: "/api/v1/opd-visits/:id/labs", description: "เพิ่มผล Lab", scope: "opd:write", body: '{ "testName": "CBC", "result": "Normal", "unit": "mg/dL" }' },
    ],
  },
  {
    name: "การรักษา (Treatments)",
    scope: "treatments",
    endpoints: [
      { method: "GET", path: "/api/v1/treatments", description: "ดึงรายการรักษา", scope: "treatments:read", params: "?patientId=uuid" },
      { method: "GET", path: "/api/v1/treatments/:id", description: "ดึงข้อมูลการรักษา", scope: "treatments:read" },
      { method: "POST", path: "/api/v1/treatments", description: "สร้างรายการรักษา", scope: "treatments:write" },
      { method: "PUT", path: "/api/v1/treatments/:id", description: "แก้ไขการรักษา", scope: "treatments:write" },
      { method: "DELETE", path: "/api/v1/treatments/:id", description: "ลบการรักษา", scope: "treatments:write" },
    ],
  },
  {
    name: "คลังยา (Medications)",
    scope: "medications",
    endpoints: [
      { method: "GET", path: "/api/v1/medications", description: "ดึงรายการยา", scope: "medications:read" },
      { method: "GET", path: "/api/v1/medications/:id", description: "ดึงข้อมูลยา", scope: "medications:read" },
      { method: "POST", path: "/api/v1/medications", description: "เพิ่มยาใหม่", scope: "medications:write" },
      { method: "PUT", path: "/api/v1/medications/:id", description: "แก้ไขยา", scope: "medications:write" },
      { method: "DELETE", path: "/api/v1/medications/:id", description: "ลบยา", scope: "medications:write" },
    ],
  },
  {
    name: "สาขาคลินิก (Clinics)",
    scope: "clinics",
    endpoints: [
      { method: "GET", path: "/api/v1/clinics", description: "ดึงรายชื่อสาขา", scope: "clinics:read" },
      { method: "GET", path: "/api/v1/clinics/:id", description: "ดึงข้อมูลสาขา", scope: "clinics:read" },
      { method: "POST", path: "/api/v1/clinics", description: "สร้างสาขาใหม่", scope: "clinics:write" },
      { method: "PUT", path: "/api/v1/clinics/:id", description: "แก้ไขสาขา", scope: "clinics:write" },
      { method: "DELETE", path: "/api/v1/clinics/:id", description: "ลบสาขา", scope: "clinics:write" },
    ],
  },
  {
    name: "บริการ / หัตถการ (Clinic Services)",
    scope: "clinic-services",
    endpoints: [
      { method: "GET", path: "/api/v1/clinic-services", description: "ดึงรายการบริการ", scope: "clinic-services:read" },
      { method: "GET", path: "/api/v1/clinic-services/:id", description: "ดึงข้อมูลบริการ", scope: "clinic-services:read" },
      { method: "POST", path: "/api/v1/clinic-services", description: "สร้างบริการใหม่", scope: "clinic-services:write" },
      { method: "PUT", path: "/api/v1/clinic-services/:id", description: "แก้ไขบริการ", scope: "clinic-services:write" },
      { method: "DELETE", path: "/api/v1/clinic-services/:id", description: "ลบบริการ", scope: "clinic-services:write" },
    ],
  },
  {
    name: "ห้องตรวจ (Examination Rooms)",
    scope: "examination-rooms",
    endpoints: [
      { method: "GET", path: "/api/v1/examination-rooms", description: "ดึงรายการห้องตรวจ", scope: "examination-rooms:read" },
      { method: "POST", path: "/api/v1/examination-rooms", description: "สร้างห้องตรวจ", scope: "examination-rooms:write" },
      { method: "PUT", path: "/api/v1/examination-rooms/:id", description: "แก้ไขห้องตรวจ", scope: "examination-rooms:write" },
      { method: "DELETE", path: "/api/v1/examination-rooms/:id", description: "ลบห้องตรวจ", scope: "examination-rooms:write" },
    ],
  },
  {
    name: "การเงิน (Finance)",
    scope: "finance",
    endpoints: [
      { method: "GET", path: "/api/v1/finance", description: "ดึงรายการธุรกรรม", scope: "finance:read", params: "?type=income" },
      { method: "GET", path: "/api/v1/finance/:id", description: "ดึงข้อมูลธุรกรรม", scope: "finance:read" },
      { method: "POST", path: "/api/v1/finance", description: "สร้างธุรกรรม", scope: "finance:write", body: '{ "type": "income", "amount": 1500, "description": "ค่าตรวจ" }' },
      { method: "PUT", path: "/api/v1/finance/:id", description: "แก้ไขธุรกรรม", scope: "finance:write" },
      { method: "DELETE", path: "/api/v1/finance/:id", description: "ลบธุรกรรม", scope: "finance:write" },
      { method: "GET", path: "/api/v1/finance-categories", description: "ดึงหมวดหมู่การเงิน", scope: "finance:read" },
      { method: "GET", path: "/api/v1/bank-accounts", description: "ดึงบัญชีธนาคาร", scope: "finance:read" },
    ],
  },
  {
    name: "ชำระเงิน (Payments)",
    scope: "payments",
    endpoints: [
      { method: "GET", path: "/api/v1/payments", description: "ดึงรายการชำระเงิน", scope: "payments:read" },
      { method: "GET", path: "/api/v1/payments/:id", description: "ดึงข้อมูลการชำระ", scope: "payments:read" },
      { method: "POST", path: "/api/v1/payments", description: "สร้างรายการชำระ", scope: "payments:write" },
    ],
  },
  {
    name: "คลังสินค้า (Inventory)",
    scope: "inventory",
    endpoints: [
      { method: "GET", path: "/api/v1/inventory", description: "ดึงรายการสินค้า", scope: "inventory:read" },
      { method: "GET", path: "/api/v1/inventory/:id", description: "ดึงข้อมูลสินค้า", scope: "inventory:read" },
      { method: "POST", path: "/api/v1/inventory", description: "เพิ่มสินค้า", scope: "inventory:write" },
      { method: "PUT", path: "/api/v1/inventory/:id", description: "แก้ไขสินค้า", scope: "inventory:write" },
      { method: "DELETE", path: "/api/v1/inventory/:id", description: "ลบสินค้า", scope: "inventory:write" },
    ],
  },
  {
    name: "Stock Movements",
    scope: "stock",
    endpoints: [
      { method: "GET", path: "/api/v1/stock-movements", description: "ดึงรายการเคลื่อนไหวสต็อก", scope: "stock:read" },
      { method: "POST", path: "/api/v1/stock-movements", description: "สร้างรายการเคลื่อนไหว", scope: "stock:write" },
    ],
  },
  {
    name: "CRM ลูกค้า",
    scope: "crm",
    endpoints: [
      { method: "GET", path: "/api/v1/crm-customers", description: "ดึงรายชื่อลูกค้า CRM", scope: "crm:read" },
      { method: "GET", path: "/api/v1/crm-customers/:id", description: "ดึงข้อมูลลูกค้า CRM", scope: "crm:read" },
      { method: "POST", path: "/api/v1/crm-customers", description: "สร้างลูกค้า CRM", scope: "crm:write" },
      { method: "PUT", path: "/api/v1/crm-customers/:id", description: "แก้ไขลูกค้า CRM", scope: "crm:write" },
      { method: "DELETE", path: "/api/v1/crm-customers/:id", description: "ลบลูกค้า CRM", scope: "crm:write" },
      { method: "GET", path: "/api/v1/crm-segments", description: "ดึง Segments", scope: "crm:read" },
      { method: "GET", path: "/api/v1/crm-activities", description: "ดึง Activities", scope: "crm:read", params: "?customerId=uuid" },
      { method: "POST", path: "/api/v1/crm-activities", description: "สร้าง Activity", scope: "crm:write" },
    ],
  },
  {
    name: "Loyalty แต้ม",
    scope: "loyalty",
    endpoints: [
      { method: "GET", path: "/api/v1/crm-tiers", description: "ดึง Loyalty Tiers", scope: "loyalty:read" },
      { method: "GET", path: "/api/v1/crm-loyalty", description: "ดึงรายการธุรกรรมแต้ม", scope: "loyalty:read" },
    ],
  },
  {
    name: "คอร์ส / Bundle",
    scope: "courses",
    endpoints: [
      { method: "GET", path: "/api/v1/course-bundles", description: "ดึงรายการ Course Bundles", scope: "courses:read" },
      { method: "GET", path: "/api/v1/course-bundles/:id", description: "ดึงข้อมูล Bundle", scope: "courses:read" },
      { method: "GET", path: "/api/v1/course-purchases", description: "ดึงรายการซื้อคอร์ส", scope: "courses:read" },
      { method: "GET", path: "/api/v1/course-purchases/:id", description: "ดึงข้อมูลการซื้อ", scope: "courses:read" },
      { method: "GET", path: "/api/v1/course-usage-logs", description: "ดึงประวัติใช้คอร์ส", scope: "courses:read" },
      { method: "GET", path: "/api/v1/doctor-fees/summary", description: "สรุปค่ามือแพทย์", scope: "courses:read", params: "?from=2025-01-01&to=2025-01-31" },
    ],
  },
  {
    name: "โชว์รูม / ศูนย์ซ่อม (Cars)",
    scope: "cars",
    endpoints: [
      { method: "GET", path: "/api/v1/cars", description: "ดึงรายการรถ", scope: "cars:read", params: "?status=available&brand=Toyota" },
      { method: "GET", path: "/api/v1/cars/:id", description: "ดึงข้อมูลรถ", scope: "cars:read" },
      { method: "POST", path: "/api/v1/cars", description: "เพิ่มรถ", scope: "cars:write", body: '{ "brand": "Toyota", "model": "Camry", "year": 2024 }' },
      { method: "PUT", path: "/api/v1/cars/:id", description: "แก้ไขรถ", scope: "cars:write" },
      { method: "DELETE", path: "/api/v1/cars/:id", description: "ลบรถ", scope: "cars:write" },
      { method: "GET", path: "/api/v1/car-parts", description: "ดึงรายการอะไหล่", scope: "cars:read" },
      { method: "GET", path: "/api/v1/car-bookings", description: "ดึงรายการจองรถ", scope: "cars:read" },
      { method: "GET", path: "/api/v1/service-jobs", description: "ดึงรายการงานซ่อม", scope: "cars:read" },
      { method: "GET", path: "/api/v1/service-jobs/:id", description: "ดึงข้อมูลงานซ่อม", scope: "cars:read" },
      { method: "GET", path: "/api/v1/showrooms", description: "ดึงรายการโชว์รูม", scope: "cars:read" },
      { method: "GET", path: "/api/v1/car-customers", description: "ดึงรายการลูกค้ารถ", scope: "cars:read" },
    ],
  },
]

const methodColors: Record<string, string> = {
  GET: "bg-green-100 text-green-800 border-green-200",
  POST: "bg-blue-100 text-blue-800 border-blue-200",
  PUT: "bg-yellow-100 text-yellow-800 border-yellow-200",
  DELETE: "bg-red-100 text-red-800 border-red-200",
}

export default function APIDocsPage() {
  const [expandedGroups, setExpandedGroups] = React.useState<string[]>([])
  const [search, setSearch] = React.useState("")

  const toggleGroup = (name: string) => {
    setExpandedGroups(prev =>
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    )
  }

  const expandAll = () => setExpandedGroups(API_GROUPS.map(g => g.name))
  const collapseAll = () => setExpandedGroups([])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("คัดลอกแล้ว!")
  }

  const filteredGroups = search
    ? API_GROUPS.filter(g =>
        g.name.toLowerCase().includes(search.toLowerCase()) ||
        g.endpoints.some(e => e.path.toLowerCase().includes(search.toLowerCase()) || e.description.includes(search))
      )
    : API_GROUPS

  const totalEndpoints = API_GROUPS.reduce((sum, g) => sum + g.endpoints.length, 0)

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>API Documentation</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-6 w-6" />
            Public API v1 Documentation
          </h1>
          <p className="text-muted-foreground mt-1">
            REST API สำหรับบริษัทพาร์ทเนอร์ — {API_GROUPS.length} modules, {totalEndpoints} endpoints
          </p>
        </div>

        {/* Auth Guide */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Authentication</CardTitle>
            <CardDescription>ทุก request ต้องส่ง API Key</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="bg-gray-900 text-green-400 rounded-md p-3 font-mono text-xs">
              <p className="text-gray-500"># ตัวอย่าง cURL</p>
              <p>curl -H &quot;X-API-Key: clsk_your_key_here&quot; \</p>
              <p className="ml-4">https://your-domain.com/api/v1/patients</p>
            </div>
            <div className="flex gap-4 text-muted-foreground">
              <span><strong>Header:</strong> <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">X-API-Key</code></span>
              <span><strong>Rate Limit:</strong> 100 req/min</span>
              <span><strong>Format:</strong> JSON</span>
            </div>
          </CardContent>
        </Card>

        {/* Response Format */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Response Format</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-green-600 mb-1">Success Response</p>
              <pre className="bg-gray-900 text-green-400 rounded-md p-3 font-mono text-xs whitespace-pre">
{`{
  "data": { ... },
  "meta": {
    "total": 100,
    "limit": 50,
    "offset": 0,
    "requestId": "req_abc123"
  },
  "error": null
}`}
              </pre>
            </div>
            <div>
              <p className="text-xs font-semibold text-red-600 mb-1">Error Response</p>
              <pre className="bg-gray-900 text-red-400 rounded-md p-3 font-mono text-xs whitespace-pre">
{`{
  "data": null,
  "error": {
    "code": "NOT_FOUND",
    "message": "Patient not found"
  }
}`}
              </pre>
            </div>
          </CardContent>
        </Card>

        {/* Search + Controls */}
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="ค้นหา endpoint..."
            className="flex-1 px-3 py-2 border rounded-md text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="outline" size="sm" onClick={expandAll}>เปิดทั้งหมด</Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>ปิดทั้งหมด</Button>
        </div>

        {/* Endpoint Groups */}
        <div className="space-y-2">
          {filteredGroups.map((group) => {
            const isExpanded = expandedGroups.includes(group.name)
            const filteredEndpoints = search
              ? group.endpoints.filter(e =>
                  e.path.toLowerCase().includes(search.toLowerCase()) ||
                  e.description.includes(search)
                )
              : group.endpoints

            return (
              <div key={group.name} className="border rounded-lg overflow-hidden">
                <div
                  className="flex items-center gap-3 px-4 py-3 bg-gray-50 cursor-pointer hover:bg-gray-100"
                  onClick={() => toggleGroup(group.name)}
                >
                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  <span className="font-semibold text-sm">{group.name}</span>
                  <Badge variant="outline" className="text-xs ml-auto">{group.scope}</Badge>
                  <Badge variant="secondary" className="text-xs">{filteredEndpoints.length} endpoints</Badge>
                </div>

                {isExpanded && (
                  <div className="divide-y">
                    {filteredEndpoints.map((ep, i) => (
                      <div key={i} className="px-4 py-3 hover:bg-gray-50/50">
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold border ${methodColors[ep.method]}`}>
                            {ep.method}
                          </span>
                          <code className="text-sm font-mono">{ep.path}</code>
                          <Button variant="ghost" size="icon" className="h-6 w-6 ml-1" onClick={() => copyToClipboard(ep.path)}>
                            <Copy className="h-3 w-3" />
                          </Button>
                          <span className="text-sm text-muted-foreground ml-auto">{ep.description}</span>
                          <Badge variant="outline" className="text-[10px]">{ep.scope}</Badge>
                        </div>

                        {(ep.params || ep.body || ep.response) && (
                          <div className="mt-2 ml-16 space-y-1.5">
                            {ep.params && (
                              <p className="text-xs text-muted-foreground">
                                <strong>Params:</strong> <code className="bg-gray-100 px-1 py-0.5 rounded">{ep.params}</code>
                              </p>
                            )}
                            {ep.body && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-0.5"><strong>Body:</strong></p>
                                <pre className="bg-gray-900 text-green-400 rounded p-2 font-mono text-[11px] overflow-x-auto">{ep.body}</pre>
                              </div>
                            )}
                            {ep.response && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-0.5"><strong>Response:</strong></p>
                                <pre className="bg-gray-900 text-blue-400 rounded p-2 font-mono text-[11px] overflow-x-auto">{ep.response}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
