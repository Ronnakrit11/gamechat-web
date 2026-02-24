"use client"

import * as React from "react"
import { spaBranchApi, type SpaBranch } from "@/lib/api"

interface SpaBranchContextType {
  branches: SpaBranch[]
  selectedBranchId: string
  setSelectedBranchId: (id: string) => void
  selectedBranch: SpaBranch | undefined
  isLoading: boolean
  refresh: () => Promise<void>
}

const SpaBranchContext = React.createContext<SpaBranchContextType>({
  branches: [],
  selectedBranchId: "",
  setSelectedBranchId: () => {},
  selectedBranch: undefined,
  isLoading: true,
  refresh: async () => {},
})

export function SpaBranchProvider({ children }: { children: React.ReactNode }) {
  const [branches, setBranches] = React.useState<SpaBranch[]>([])
  const [selectedBranchId, setSelectedBranchIdState] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)

  const setSelectedBranchId = (id: string) => {
    setSelectedBranchIdState(id)
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedSpaBranchId", id)
    }
  }

  const refresh = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
    if (!token) {
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    const res = await spaBranchApi.list()
    const rawList = Array.isArray(res.data) ? res.data : (res.data as any)?.data || []
    if (rawList.length >= 0) {
      const active = rawList.filter((b: SpaBranch) => b.isActive)
      setBranches(active)
      const saved = typeof window !== "undefined" ? localStorage.getItem("selectedSpaBranchId") : null
      if (saved && active.some((b: SpaBranch) => b.id === saved)) {
        setSelectedBranchIdState(saved)
      } else if (active.length === 1) {
        setSelectedBranchId(active[0].id)
      } else if (active.length > 0 && !saved) {
        setSelectedBranchIdState("")
      }
    }
    setIsLoading(false)
  }

  React.useEffect(() => {
    refresh()
    const timer = setTimeout(() => { refresh() }, 1500)
    return () => clearTimeout(timer)
  }, [])

  const selectedBranch = branches.find((b) => b.id === selectedBranchId)

  return (
    <SpaBranchContext.Provider value={{ branches, selectedBranchId, setSelectedBranchId, selectedBranch, isLoading, refresh }}>
      {children}
    </SpaBranchContext.Provider>
  )
}

export function useSpaBranch() {
  return React.useContext(SpaBranchContext)
}
