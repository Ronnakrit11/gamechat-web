"use client"

import * as React from "react"
import { clinicApi, type Clinic } from "@/lib/api"

interface ClinicContextType {
  clinics: Clinic[]
  selectedClinicId: string
  setSelectedClinicId: (id: string) => void
  selectedClinic: Clinic | undefined
  isLoading: boolean
  refresh: () => Promise<void>
}

const ClinicContext = React.createContext<ClinicContextType>({
  clinics: [],
  selectedClinicId: "",
  setSelectedClinicId: () => {},
  selectedClinic: undefined,
  isLoading: true,
  refresh: async () => {},
})

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [clinics, setClinics] = React.useState<Clinic[]>([])
  const [selectedClinicId, setSelectedClinicIdState] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)

  const setSelectedClinicId = (id: string) => {
    setSelectedClinicIdState(id)
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedClinicId", id)
    }
  }

  const refresh = React.useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
    if (!token) {
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    const res = await clinicApi.list()
    const rawList = Array.isArray(res.data) ? res.data : (res.data as any)?.data || []
    if (rawList.length >= 0) {
      const active = rawList.filter((c: Clinic) => c.isActive)
      setClinics(active)
      const saved = typeof window !== "undefined" ? localStorage.getItem("selectedClinicId") : null
      if (saved && active.some((c: Clinic) => c.id === saved)) {
        setSelectedClinicIdState(saved)
      } else if (active.length === 1) {
        setSelectedClinicId(active[0].id)
      } else if (active.length > 0 && !saved) {
        setSelectedClinicIdState("")
      }
    }
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    refresh()
  }, [refresh])

  const selectedClinic = clinics.find((c) => c.id === selectedClinicId)

  return (
    <ClinicContext.Provider value={{ clinics, selectedClinicId, setSelectedClinicId, selectedClinic, isLoading, refresh }}>
      {children}
    </ClinicContext.Provider>
  )
}

export function useClinic() {
  return React.useContext(ClinicContext)
}
