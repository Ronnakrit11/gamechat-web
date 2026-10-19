import { authApi } from "./api"

export interface User {
  id: string
  email: string
  name: string
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("token")
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem("token", token)
}

export function removeToken(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem("token")
}

export function isAuthenticated(): boolean {
  return !!getToken()
}

export async function login(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  const response = await authApi.login(email, password)

  if (response.error) {
    return { success: false, error: response.error }
  }

  if (response.data) {
    setToken(response.data.token)
    return { success: true, user: response.data.user }
  }

  return { success: false, error: "Unknown error" }
}

export async function register(
  email: string,
  password: string,
  name: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  const response = await authApi.register(email, password, name)

  if (response.error) {
    return { success: false, error: response.error }
  }

  if (response.data) {
    setToken(response.data.token)
    return { success: true, user: response.data.user }
  }

  return { success: false, error: "Unknown error" }
}

export async function getCurrentUser(): Promise<User | null> {
  if (!isAuthenticated()) return null

  const response = await authApi.me()

  if (response.error) {
    removeToken()
    return null
  }

  return response.data || null
}

export function logout(): void {
  removeToken()
  if (typeof window !== "undefined") {
    window.location.href = "/login"
  }
}

/** Role claim of the logged-in token ("doctor", "admin", "owner", ...), or "" if none. */
export function getTokenRole(): string {
  const token = getToken()
  if (!token) return ""
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    return JSON.parse(atob(payload)).role || ""
  } catch {
    return ""
  }
}
