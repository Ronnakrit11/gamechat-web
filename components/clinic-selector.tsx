"use client"

import { Building2 } from "lucide-react"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useClinic } from "@/contexts/clinic-context"

export function ClinicSelector() {
  const { clinics, selectedClinicId, setSelectedClinicId, isLoading } = useClinic()

  if (isLoading || clinics.length === 0) return null

  // If only 1 clinic, auto-select and don't show selector
  if (clinics.length === 1) return null

  return (
    <div className="px-3 py-2">
      <div className="flex items-center gap-2 mb-1 text-xs text-muted-foreground">
        <Building2 className="h-3 w-3" />
        <span>สาขาคลินิก</span>
      </div>
      <Select value={selectedClinicId || "__all__"} onValueChange={(v) => setSelectedClinicId(v === "__all__" ? "" : v)}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue placeholder="เลือกสาขา" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">ทุกสาขา</SelectItem>
          {clinics.map((c) => (
            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
