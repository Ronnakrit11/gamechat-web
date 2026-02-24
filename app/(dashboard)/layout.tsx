import * as React from "react"
import { AuthGuard } from "@/components/auth-guard"
import { DashboardShell } from "@/components/dashboard-shell"
import { ClinicProvider } from "@/contexts/clinic-context"
import { SpaBranchProvider } from "@/contexts/spa-branch-context"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <ClinicProvider>
        <SpaBranchProvider>
          <DashboardShell>
            <React.Suspense
              fallback={
                <div className="flex h-full items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              }
            >
              {children}
            </React.Suspense>
          </DashboardShell>
        </SpaBranchProvider>
      </ClinicProvider>
    </AuthGuard>
  )
}
