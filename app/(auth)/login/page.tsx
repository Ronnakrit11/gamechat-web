"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { MessageSquare, KeyRound, ArrowLeft } from "lucide-react"
import { authApi, adminApi } from "@/lib/api"

function getRoleFromToken(token: string): string {
  try {
    const payload = token.split(".")[1]
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")))
    return decoded.role || ""
  } catch {
    return ""
  }
}

function redirectPathForRole(role: string): string {
  return role === "platform_owner" ? "/platform-accounts" : "/inbox"
}

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState("")
  
  // OTP state
  const [requireOTP, setRequireOTP] = React.useState(false)
  const [adminId, setAdminId] = React.useState("")
  const [adminName, setAdminName] = React.useState("")
  const [otpCode, setOtpCode] = React.useState("")

  // Clear any old/invalid token when visiting login page
  React.useEffect(() => {
    localStorage.removeItem("token")
  }, [])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    setError("")

    const formData = new FormData(event.currentTarget)
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    // Try main user login first
    const response = await authApi.login(email, password)
    
    if (response.data) {
      localStorage.setItem("token", response.data.token)
      router.push(redirectPathForRole(getRoleFromToken(response.data.token)))
      return
    }

    // If main user login fails, try admin login
    const adminResponse = await adminApi.login(email, password)
    
    if (adminResponse.data) {
      // Check if OTP is required
      if (adminResponse.data.requireOTP) {
        setRequireOTP(true)
        setAdminId(adminResponse.data.adminId || "")
        setAdminName(adminResponse.data.adminName || "")
        setIsLoading(false)
        return
      }
      
      // No OTP required, login directly
      if (adminResponse.data.token) {
        localStorage.setItem("token", adminResponse.data.token)
        router.push("/inbox")
        return
      }
    }

    // Both failed
    setError(adminResponse.error || "อีเมลหรือรหัสผ่านไม่ถูกต้อง")
    setIsLoading(false)
  }

  async function onVerifyOTP(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    setError("")

    const response = await adminApi.verifyOTP(adminId, otpCode)
    
    if (response.data) {
      localStorage.setItem("token", response.data.token)
      router.push("/inbox")
      return
    }

    setError(response.error || "รหัส OTP ไม่ถูกต้องหรือหมดอายุ")
    setIsLoading(false)
  }

  function resetToLogin() {
    setRequireOTP(false)
    setAdminId("")
    setAdminName("")
    setOtpCode("")
    setError("")
  }

  // OTP verification form
  if (requireOTP) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-primary text-primary-foreground p-3 rounded-xl">
                <KeyRound className="h-8 w-8" />
              </div>
            </div>
            <CardTitle className="text-2xl">ยืนยัน OTP</CardTitle>
            <CardDescription>
              รหัส OTP ถูกส่งไปยังกลุ่ม Telegram แล้ว
              <br />
              <span className="font-medium">{adminName}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onVerifyOTP} className="space-y-4">
              {error && (
                <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="otp">รหัส OTP (6 หลัก)</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  required
                  disabled={isLoading}
                  className="text-center text-2xl tracking-widest"
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading || otpCode.length !== 6}>
                {isLoading ? "กำลังตรวจสอบ..." : "ยืนยัน OTP"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={resetToLogin}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                กลับไปหน้าเข้าสู่ระบบ
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary text-primary-foreground p-3 rounded-xl">
              <MessageSquare className="h-8 w-8" />
            </div>
          </div>
          <CardTitle className="text-2xl">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to manage your LINE OA conversations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="name@example.com"
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </CardContent>
{/* <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            ยังไม่มีบัญชี?{" "}
            <Link href="/register" className="text-primary hover:underline">
              สมัครสมาชิก
            </Link>
          </p>
        </CardFooter> */}
      </Card>
    </div>
  )
}
