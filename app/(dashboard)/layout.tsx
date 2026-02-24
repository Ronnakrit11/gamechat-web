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
            {children}
          </DashboardShell>
        </SpaBranchProvider>
      </ClinicProvider>
    </AuthGuard>
  )
}
