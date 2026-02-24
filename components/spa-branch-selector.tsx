"use client"

import { Building2 } from "lucide-react"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export function SpaBranchSelector() {
  const { branches, selectedBranchId, setSelectedBranchId, isLoading } = useSpaBranch()

  if (isLoading) return null
  if (branches.length === 0) return null

  return (
    <div className="px-3 py-2">
      <div className="flex items-center gap-2 mb-1 text-xs text-muted-foreground">
        <Building2 className="h-3 w-3" />
        <span>สาขาสปา</span>
      </div>
      <Select value={selectedBranchId || "__all__"} onValueChange={(v) => setSelectedBranchId(v === "__all__" ? "" : v)}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue placeholder="เลือกสาขา" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">ทุกสาขา</SelectItem>
          {branches.map((b) => (
            <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
