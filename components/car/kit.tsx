"use client"

import * as React from "react"
import Link from "next/link"
import { Bai_Jamjuree, IBM_Plex_Sans_Thai, IBM_Plex_Mono } from "next/font/google"
import { Search, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const display = Bai_Jamjuree({ subsets: ["thai", "latin"], weight: ["500", "600", "700"], variable: "--font-car-display" })
const body = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600"], variable: "--font-car-body" })
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-car-mono" })
const FONT_CLASSES = [display.variable, body.variable, mono.variable]

export type Tone = "green" | "amber" | "blue" | "orange" | "violet" | "red" | "teal" | "slate"

/* ─────────── page frame ─────────── */
export function CarPage({
  crumb, kicker, title, subtitle, actions, children,
}: {
  crumb: string; kicker: string; title: string; subtitle?: string
  actions?: React.ReactNode; children: React.ReactNode
}) {
  // Portaled dialogs/sheets live under <body>, so scope fonts + tokens there.
  React.useEffect(() => {
    const cls = ["car-ui", ...FONT_CLASSES]
    document.body.classList.add(...cls)
    return () => document.body.classList.remove(...cls)
  }, [])

  return (
    <>
      <header className="car-ui sticky top-0 z-20 flex shrink-0 items-center gap-2 border-b px-4 py-3 backdrop-blur"
        style={{ background: "color-mix(in oklab, var(--car-surface) 88%, transparent)", borderColor: "var(--car-line)" }}>
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem>
          <BreadcrumbPage className="car-body text-sm font-medium">{crumb}</BreadcrumbPage>
        </BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className={cn("car-ui car-canvas car-body h-[calc(100svh-57px)] shrink-0 overflow-y-auto overscroll-contain", FONT_CLASSES.join(" "))}>
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-8 sm:py-9 space-y-7">
          <div className="car-rise flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="car-hazard w-10" aria-hidden />
                <span className="car-display text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: "var(--car-muted)" }}>{kicker}</span>
              </div>
              <h1 className="car-display mt-2 text-3xl font-bold leading-tight sm:text-[2.5rem]">{title}</h1>
              {subtitle && <p className="mt-1 max-w-xl text-sm" style={{ color: "var(--car-muted)" }}>{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </>
  )
}

/* ─────────── primitives ─────────── */
export function StatusPill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return <span data-tone={tone} className={cn("car-pill", className)}>{children}</span>
}

export function Plate({ value, className }: { value?: string; className?: string }) {
  return (
    <span data-empty={!value} className={cn("car-plate car-mono", className)}>
      {value || "ไม่มีทะเบียน"}
    </span>
  )
}

export function Stat({
  label, value, tone = "slate", icon, hint, href, index = 0, emphasis,
}: {
  label: string; value: React.ReactNode; tone?: Tone; icon?: React.ReactNode
  hint?: React.ReactNode; href?: string; index?: number; emphasis?: boolean
}) {
  const inner = (
    <div data-tone={tone} style={{ ["--i" as string]: index }}
      className={cn("car-card car-rise group relative h-full overflow-hidden p-4 transition-transform duration-200",
        href && "hover:-translate-y-0.5", emphasis && "ring-1 ring-[color:var(--tone)]")}>
      <span className="car-tone-bg absolute inset-y-0 left-0 w-1" aria-hidden />
      <div className="flex items-start justify-between gap-2 pl-2">
        <p className="text-xs font-medium" style={{ color: "var(--car-muted)" }}>{label}</p>
        {icon && <span className="car-tone-text [&>svg]:size-4">{icon}</span>}
      </div>
      <p className="car-display car-mono mt-2 pl-2 text-3xl font-semibold leading-none">{value}</p>
      {hint && <p className="mt-2 pl-2 text-xs" style={{ color: "var(--car-muted)" }}>{hint}</p>}
    </div>
  )
  return href ? <Link href={href} className="block h-full">{inner}</Link> : inner
}

export function FilterTabs<T extends string>({
  value, onChange, options,
}: {
  value: T; onChange: (v: T) => void
  options: { value: T; label: string; count?: number; tone?: Tone }[]
}) {
  return (
    <div role="tablist" className="no-scrollbar -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 py-1">
      {options.map(o => {
        const active = o.value === value
        return (
          <button key={o.value} role="tab" aria-selected={active} data-tone={o.tone || "slate"} onClick={() => onChange(o.value)}
            className={cn(
              "car-body inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--car-accent)]",
              active ? "border-transparent" : "hover:bg-[var(--car-raised)]",
            )}
            style={active
              ? { background: "var(--car-ink)", color: "var(--car-canvas)" }
              : { background: "transparent", borderColor: "var(--car-line)", color: "var(--car-ink)" }}>
            {o.tone && <span className="car-tone-bg size-1.5 rounded-full" />}
            {o.label}
            {o.count !== undefined && (
              <span className="car-mono rounded-full px-1.5 text-[11px]"
                style={{ background: active ? "color-mix(in oklab, var(--car-canvas) 22%, transparent)" : "var(--car-line-soft)" }}>
                {o.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder, className }: {
  value: string; onChange: (v: string) => void; placeholder?: string; className?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" style={{ color: "var(--car-muted)" }} />
      <Input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-10 rounded-full border-[color:var(--car-line)] bg-[var(--car-surface)] pl-9 shadow-none" />
    </div>
  )
}

export function Field({ label, required, children, className }: {
  label: string; required?: boolean; children: React.ReactNode; className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="car-body text-[13px] font-medium">
        {label}{required && <span style={{ color: "var(--car-accent)" }}> *</span>}
      </Label>
      {children}
    </div>
  )
}

export function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="car-display mb-1 flex w-full items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--car-muted)" }}>
        {title}<span className="h-px flex-1" style={{ background: "var(--car-line)" }} />
      </legend>
      {children}
    </fieldset>
  )
}

export function EmptyState({ icon, title, hint, action }: {
  icon: React.ReactNode; title: string; hint?: string; action?: React.ReactNode
}) {
  return (
    <div className="car-card car-rise flex flex-col items-center gap-3 border-dashed px-6 py-16 text-center" style={{ boxShadow: "none" }}>
      <span className="grid size-14 place-items-center rounded-2xl [&>svg]:size-6"
        style={{ background: "var(--car-line-soft)", color: "var(--car-muted)" }}>{icon}</span>
      <div>
        <p className="car-display text-lg font-semibold">{title}</p>
        {hint && <p className="mt-1 text-sm" style={{ color: "var(--car-muted)" }}>{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)} aria-busy aria-label="กำลังโหลด">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="car-card h-40 animate-pulse" style={{ animationDelay: `${i * 80}ms`, boxShadow: "none" }} />
      ))}
    </div>
  )
}

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = "ลบ", onConfirm,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string
  confirmLabel?: string; onConfirm: () => void | Promise<void>
}) {
  const [busy, setBusy] = React.useState(false)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="car-body">
        <AlertDialogHeader>
          <AlertDialogTitle className="car-display">{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction disabled={busy}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={async e => { e.preventDefault(); setBusy(true); try { await onConfirm() } finally { setBusy(false); onOpenChange(false) } }}>
            {busy && <Loader2 className="size-4 animate-spin" />}{confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** primary CTA matching the garage accent */
export const accentBtn = "car-body h-10 rounded-full border-0 px-5 font-semibold shadow-none bg-[var(--car-accent)] text-[color:var(--car-accent-ink)] hover:bg-[var(--car-accent)] hover:brightness-110"
