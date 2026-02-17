"use client"

import * as React from "react"
import { Send, Loader2, Users, CheckCircle, XCircle, Code, Type, History, MessageSquare, Clock } from "lucide-react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { tagApi, lineAccountApi, broadcastApi, type Tag, type LineAccount, type BroadcastResult, type BroadcastHistory, type LineAccountQuota } from "@/lib/api"
import { toast } from "sonner"

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatNumber(num: number): string {
  if (num < 0) return "Unlimited"
  return num.toLocaleString()
}

export default function BroadcastPage() {
  const [tags, setTags] = React.useState<Tag[]>([])
  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [selectedTagId, setSelectedTagId] = React.useState("")
  const [selectedLineAccountId, setSelectedLineAccountId] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [messageType, setMessageType] = React.useState<"text" | "flex">("text")
  const [flexJson, setFlexJson] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)
  const [result, setResult] = React.useState<BroadcastResult | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [jsonError, setJsonError] = React.useState<string | null>(null)

  // History and Quota state
  const [activeTab, setActiveTab] = React.useState("send")
  const [history, setHistory] = React.useState<BroadcastHistory[]>([])
  const [historyTotal, setHistoryTotal] = React.useState(0)
  const [historyLoading, setHistoryLoading] = React.useState(false)
  const [quotas, setQuotas] = React.useState<LineAccountQuota[]>([])
  const [quotasLoading, setQuotasLoading] = React.useState(false)
  const [historyFilterAccount, setHistoryFilterAccount] = React.useState("all")

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const [tagsResponse, accountsResponse] = await Promise.all([
        tagApi.list(),
        lineAccountApi.list(),
      ])

      if (tagsResponse.data) {
        setTags(tagsResponse.data)
      }
      if (accountsResponse.data) {
        setLineAccounts(accountsResponse.data)
        if (accountsResponse.data.length > 0) {
          setSelectedLineAccountId(accountsResponse.data[0].id)
        }
      }
      setIsLoading(false)
    }
    fetchData()

    // Fetch quotas in background (non-blocking)
    const fetchQuotasBackground = async () => {
      setQuotasLoading(true)
      const quotasResponse = await broadcastApi.getQuotas()
      if (quotasResponse.data) {
        setQuotas(quotasResponse.data)
      }
      setQuotasLoading(false)
    }
    fetchQuotasBackground()
  }, [])

  // Fetch history when tab changes or filter changes
  React.useEffect(() => {
    if (activeTab === "history") {
      fetchHistory()
    }
  }, [activeTab, historyFilterAccount])

  // Quotas are prefetched on page load, no need to fetch on tab change

  const fetchHistory = async () => {
    setHistoryLoading(true)
    const params: { lineAccountId?: string; limit: number } = { limit: 50 }
    if (historyFilterAccount !== "all") {
      params.lineAccountId = historyFilterAccount
    }
    const response = await broadcastApi.getHistory(params)
    if (response.data) {
      setHistory(response.data.history || [])
      setHistoryTotal(response.data.total)
    }
    setHistoryLoading(false)
  }

  const fetchQuotas = async () => {
    setQuotasLoading(true)
    const response = await broadcastApi.getQuotas()
    if (response.data) {
      setQuotas(response.data)
    }
    setQuotasLoading(false)
  }

  const validateFlexJson = (json: string): boolean => {
    try {
      const parsed = JSON.parse(json)
      if (!parsed.type) {
        setJsonError("Flex JSON ต้องมี 'type' field (bubble หรือ carousel)")
        return false
      }
      setJsonError(null)
      return true
    } catch {
      setJsonError("JSON ไม่ถูกต้อง")
      return false
    }
  }

  const handleFlexJsonChange = (value: string) => {
    setFlexJson(value)
    if (value.trim()) {
      validateFlexJson(value)
    } else {
      setJsonError(null)
    }
  }

  const handleSend = async () => {
    if (!selectedTagId || !selectedLineAccountId) {
      toast.error("กรุณาเลือก Tag และ LINE OA")
      return
    }

    if (messageType === "text" && !message.trim()) {
      toast.error("กรุณากรอกข้อความ")
      return
    }

    if (messageType === "flex") {
      if (!flexJson.trim()) {
        toast.error("กรุณากรอก Flex JSON")
        return
      }
      if (!validateFlexJson(flexJson)) {
        toast.error("Flex JSON ไม่ถูกต้อง")
        return
      }
    }

    setIsSending(true)
    setResult(null)

    try {
      const response = await broadcastApi.send({
        tagId: selectedTagId,
        lineAccountId: selectedLineAccountId,
        message: messageType === "text" ? message.trim() : "",
        messageType,
        flexJson: messageType === "flex" ? flexJson : undefined,
      })

      if (response.error) {
        toast.error(response.error)
      } else if (response.data) {
        setResult(response.data)
        if (response.data.successCount > 0) {
          toast.success(`ส่งสำเร็จ ${response.data.successCount} คน`)
        }
        if (response.data.totalUsers === 0) {
          toast.warning("ไม่พบผู้ใช้ที่มี Tag นี้")
        }
        // Refresh quotas after sending
        fetchQuotas()
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด")
    } finally {
      setIsSending(false)
    }
  }

  const selectedTag = tags.find((t) => t.id === selectedTagId)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Broadcast</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold">LINE Broadcast</h1>
            <p className="text-muted-foreground">ส่งข้อความถึงลูกค้าตาม Tag ที่เลือก</p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="send" className="gap-2">
                  <Send className="h-4 w-4" />
                  ส่ง Broadcast
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-2">
                  <History className="h-4 w-4" />
                  ประวัติ
                </TabsTrigger>
                <TabsTrigger value="quota" className="gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Quota
                </TabsTrigger>
              </TabsList>

              {/* Send Tab */}
              <TabsContent value="send" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>ส่งข้อความ Broadcast</CardTitle>
                    <CardDescription>เลือก Tag และ LINE OA ที่ต้องการส่ง</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>เลือก Tag</Label>
                        <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                          <SelectTrigger>
                            <SelectValue placeholder="เลือก Tag" />
                          </SelectTrigger>
                          <SelectContent>
                            {tags.length === 0 ? (
                              <SelectItem value="none" disabled>ยังไม่มี Tag</SelectItem>
                            ) : (
                              tags.map((tag) => (
                                <SelectItem key={tag.id} value={tag.id}>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="w-3 h-3 rounded-full"
                                      style={{ backgroundColor: tag.color }}
                                    />
                                    {tag.name}
                                  </div>
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>เลือก LINE OA</Label>
                        <Select value={selectedLineAccountId} onValueChange={setSelectedLineAccountId}>
                          <SelectTrigger>
                            <SelectValue placeholder="เลือก LINE OA" />
                          </SelectTrigger>
                          <SelectContent>
                            {lineAccounts.map((account) => (
                              <SelectItem key={account.id} value={account.id}>
                                {account.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {selectedTag && (
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          จะส่งถึงลูกค้าที่มี Tag{" "}
                          <span
                            className="px-1.5 py-0.5 rounded text-xs"
                            style={{ backgroundColor: `${selectedTag.color}20`, color: selectedTag.color }}
                          >
                            {selectedTag.name}
                          </span>
                        </span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>ประเภทข้อความ</Label>
                      <Tabs value={messageType} onValueChange={(v) => setMessageType(v as "text" | "flex")}>
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="text" className="gap-2">
                            <Type className="h-4 w-4" />
                            ข้อความ
                          </TabsTrigger>
                          <TabsTrigger value="flex" className="gap-2">
                            <Code className="h-4 w-4" />
                            Flex Message
                          </TabsTrigger>
                        </TabsList>
                        <TabsContent value="text" className="mt-4">
                          <Textarea
                            placeholder="พิมพ์ข้อความที่ต้องการส่ง..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={5}
                          />
                        </TabsContent>
                        <TabsContent value="flex" className="mt-4 space-y-2">
                          <textarea
                            placeholder="วาง Flex Message JSON ที่นี่..."
                            value={flexJson}
                            onChange={(e) => handleFlexJsonChange(e.target.value)}
                            rows={15}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-xs resize-y min-h-[200px] max-h-[500px] overflow-auto"
                          />
                          {jsonError && (
                            <p className="text-sm text-red-500">{jsonError}</p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            สร้าง Flex Message ได้ที่{" "}
                            <a
                              href="https://developers.line.biz/flex-simulator/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary underline"
                            >
                              LINE Flex Message Simulator
                            </a>
                          </p>
                        </TabsContent>
                      </Tabs>
                    </div>

                    <Button
                      onClick={handleSend}
                      disabled={
                        isSending ||
                        !selectedTagId ||
                        !selectedLineAccountId ||
                        (messageType === "text" && !message.trim()) ||
                        (messageType === "flex" && (!flexJson.trim() || !!jsonError))
                      }
                      className="w-full"
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          กำลังส่ง...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          ส่ง Broadcast
                        </>
                      )}
                    </Button>

                    {result && (
                      <div className="p-4 bg-muted rounded-lg space-y-2">
                        <h4 className="font-medium">ผลการส่ง</h4>
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <p className="text-2xl font-bold">{result.totalUsers}</p>
                            <p className="text-xs text-muted-foreground">ทั้งหมด</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-green-600">{result.successCount}</p>
                            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                              <CheckCircle className="h-3 w-3" /> สำเร็จ
                            </p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-red-600">{result.failedCount}</p>
                            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                              <XCircle className="h-3 w-3" /> ล้มเหลว
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* History Tab */}
              <TabsContent value="history" className="mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>ประวัติการ Broadcast</CardTitle>
                        <CardDescription>ทั้งหมด {historyTotal} รายการ</CardDescription>
                      </div>
                      <Select value={historyFilterAccount} onValueChange={setHistoryFilterAccount}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="เลือก LINE OA" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">ทุก LINE OA</SelectItem>
                          {lineAccounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {historyLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : history.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <History className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>ยังไม่มีประวัติการ Broadcast</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>วันที่</TableHead>
                            <TableHead>LINE OA</TableHead>
                            <TableHead>Tag</TableHead>
                            <TableHead>ข้อความ</TableHead>
                            <TableHead className="text-center">ส่ง</TableHead>
                            <TableHead className="text-center">สำเร็จ</TableHead>
                            <TableHead className="text-center">ล้มเหลว</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {history.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDate(item.createdAt)}
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">{item.lineAccountName}</TableCell>
                              <TableCell>
                                <span
                                  className="px-2 py-0.5 rounded text-xs"
                                  style={{ backgroundColor: `${item.tagColor}20`, color: item.tagColor }}
                                >
                                  {item.tagName}
                                </span>
                              </TableCell>
                              <TableCell className="max-w-[200px] truncate text-sm">
                                {item.messageType === "flex" ? "[Flex Message]" : item.message || "-"}
                              </TableCell>
                              <TableCell className="text-center">{item.totalUsers}</TableCell>
                              <TableCell className="text-center text-green-600">{item.successCount}</TableCell>
                              <TableCell className="text-center text-red-600">{item.failedCount}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Quota Tab */}
              <TabsContent value="quota" className="mt-6">
                <div className="grid gap-4">
                  {quotasLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : quotas.length === 0 ? (
                    <Card>
                      <CardContent className="py-8">
                        <div className="text-center text-muted-foreground">
                          <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>ไม่พบ LINE OA</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    quotas.map((quota) => {
                      const usagePercent = quota.totalQuota > 0
                        ? Math.min((quota.usedQuota / quota.totalQuota) * 100, 100)
                        : 0
                      const isLow = quota.totalQuota > 0 && quota.remaining < quota.totalQuota * 0.2
                      const isUnlimited = quota.totalQuota < 0

                      return (
                        <Card key={quota.id}>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-lg">{quota.name}</CardTitle>
                              <span className={`text-xs px-2 py-1 rounded ${
                                quota.quotaType === "none" ? "bg-green-100 text-green-700" :
                                quota.quotaType === "limited" ? "bg-blue-100 text-blue-700" :
                                "bg-purple-100 text-purple-700"
                              }`}>
                                {quota.quotaType === "none" ? "Free" :
                                 quota.quotaType === "limited" ? "Limited" : "Premium"}
                              </span>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div>
                                <p className="text-2xl font-bold">{formatNumber(quota.totalQuota)}</p>
                                <p className="text-xs text-muted-foreground">Quota ทั้งหมด/เดือน</p>
                              </div>
                              <div>
                                <p className="text-2xl font-bold text-blue-600">{formatNumber(quota.usedQuota)}</p>
                                <p className="text-xs text-muted-foreground">ใช้ไปแล้ว</p>
                              </div>
                              <div>
                                <p className={`text-2xl font-bold ${isLow ? "text-red-600" : "text-green-600"}`}>
                                  {formatNumber(quota.remaining)}
                                </p>
                                <p className="text-xs text-muted-foreground">เหลือ</p>
                              </div>
                            </div>

                            {!isUnlimited && (
                              <div className="space-y-1">
                                <div className="flex justify-between text-xs text-muted-foreground">
                                  <span>การใช้งาน</span>
                                  <span>{usagePercent.toFixed(1)}%</span>
                                </div>
                                <Progress
                                  value={usagePercent}
                                  className={`h-2 ${isLow ? "[&>div]:bg-red-500" : ""}`}
                                />
                              </div>
                            )}

                            {isLow && !isUnlimited && (
                              <p className="text-xs text-red-600 flex items-center gap-1">
                                <XCircle className="h-3 w-3" />
                                Quota เหลือน้อยกว่า 20%
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })
                  )}

                  <Card className="bg-muted/50">
                    <CardContent className="py-4">
                      <p className="text-xs text-muted-foreground">
                        * Quota จะถูกรีเซ็ตทุกวันที่ 1 ของเดือน ตามเวลา UTC
                        <br />
                        * ข้อมูลดึงจาก LINE Messaging API โดยตรง
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </>
  )
}
