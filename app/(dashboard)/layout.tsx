import { AuthGuard } from "@/components/auth-guard"
import { DashboardShell } from "@/components/dashboard-shell"
import { ClinicProvider } from "@/contexts/clinic-context"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <ClinicProvider>
        <DashboardShell>
          {children}
        </DashboardShell>
      </ClinicProvider>
    </AuthGuard>
  )
}
