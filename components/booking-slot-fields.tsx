"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { clinicBookingApi, type BookingItem } from "@/lib/api"

export interface SlotFieldsValue {
  slotCapacity: string
  depositAmount: string
  durationMinutes: string
}

export const emptySlotFields: SlotFieldsValue = { slotCapacity: "1", depositAmount: "0", durationMinutes: "" }

export function slotFieldsFromItem(item?: BookingItem): SlotFieldsValue {
  if (!item) return emptySlotFields
  return {
    slotCapacity: String(item.slotCapacity),
    depositAmount: String(item.depositAmount),
    durationMinutes: String(item.durationMinutes),
  }
}

/** Persists the owner's slot capacity / deposit (and duration, for bundles) for a service or bundle. */
export async function saveSlotFields(type: "service" | "bundle", id: string, v: SlotFieldsValue, durationFallback = 0) {
  return clinicBookingApi.saveItemConfig(type, id, {
    slotCapacity: Math.max(1, parseInt(v.slotCapacity) || 1),
    depositAmount: Math.max(0, parseFloat(v.depositAmount) || 0),
    durationMinutes: type === "bundle" ? parseInt(v.durationMinutes) || durationFallback : 0,
  })
}

interface Props {
  type: "service" | "bundle"
  value: SlotFieldsValue
  onChange: (v: SlotFieldsValue) => void
}

export function BookingSlotFields({ type, value, onChange }: Props) {
  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
      <div>
        <p className="text-sm font-medium">การจองคิวผ่านบอท</p>
        <p className="text-xs text-muted-foreground">ใช้คำนวณ slot ว่างและมัดจำเมื่อลูกค้าจองผ่าน LINE / Facebook / Instagram</p>
      </div>
      <div className={`grid gap-3 ${type === "bundle" ? "grid-cols-3" : "grid-cols-2"}`}>
        <div className="space-y-1.5">
          <Label className="text-xs">รับกี่คิวต่อ slot</Label>
          <Input type="number" min="1" value={value.slotCapacity} onChange={(e) => onChange({ ...value, slotCapacity: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">ค่ามัดจำ (บาท)</Label>
          <Input type="number" min="0" step="1" value={value.depositAmount} onChange={(e) => onChange({ ...value, depositAmount: e.target.value })} />
        </div>
        {type === "bundle" && (
          <div className="space-y-1.5">
            <Label className="text-xs">ใช้เวลาต่อครั้ง (นาที)</Label>
            <Input type="number" min="5" step="5" placeholder="60" value={value.durationMinutes} onChange={(e) => onChange({ ...value, durationMinutes: e.target.value })} />
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">ใส่มัดจำ 0 = ไม่ต้องมัดจำ ยืนยันคิวทันที</p>
    </div>
  )
}
