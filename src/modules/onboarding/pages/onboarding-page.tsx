import { useQueryClient } from "@tanstack/react-query"
import { useNavigate, Navigate } from "@tanstack/react-router"
import { DatabaseZapIcon } from "lucide-react"
import { FlaskConicalIcon, LoaderCircleIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"
import { useSessionStore } from "@/lib/stores/session"
import { FullPageStatus, sharedKeys, useOnboardingStatus } from "@/modules/shared"

import { OnboardingWizard } from "../components/onboarding-wizard"
import { useCompleteOnboarding } from "../hooks/use-complete-onboarding"
import { seedDemoData } from "../lib/demo-seed"
import type { CompleteOnboardingInput } from "../lib/types"

export function OnboardingPage() {
  const status = useOnboardingStatus()
  const navigate = useNavigate()
  const mutation = useCompleteOnboarding()
  const queryClient = useQueryClient()
  const [demoPending, setDemoPending] = useState(false)
  const busy = mutation.isPending || demoPending

  if (status.isPending) {
    return <FullPageStatus title="Preparando tu aula…" busy />
  }

  if (status.isError) {
    return (
      <FullPageStatus
        icon={<DatabaseZapIcon className="size-8 text-muted-foreground" />}
        title="No se pudo abrir la base de datos"
        description={formatDbError(status.error)}
        actionLabel="Reintentar"
        onAction={() => void status.refetch()}
      />
    )
  }

  if (status.data.onboarded) {
    return <Navigate to="/" replace />
  }

  function handleComplete(input: CompleteOnboardingInput) {
    mutation.mutate(input, {
      onSuccess: () => {
        void navigate({ to: "/" })
      },
      onError: (error) => {
        toast.error(formatDbError(error))
      },
    })
  }

  async function handleDemo() {
    if (demoPending || mutation.isPending) return
    setDemoPending(true)
    try {
      const result = await seedDemoData()
      const session = useSessionStore.getState()
      session.setUser(result.userId)
      session.setTenantId(result.tenantId)
      session.setActivePeriodId(result.activePeriodId)
      await queryClient.invalidateQueries({ queryKey: sharedKeys.onboardingStatus })
      void navigate({ to: "/" })
      toast.success("Modo demostración listo")
    } catch (error) {
      toast.error(formatDbError(error))
    } finally {
      setDemoPending(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-xl py-8">
        <CardContent>
          <div className="mb-6 space-y-1 text-center">
            <h1 className="text-2xl font-bold tracking-tight">Bienvenido a Aula Pro</h1>
            <p className="text-sm text-muted-foreground">
              Configura tu perfil, tu institución y tu período de trabajo. Tres pasos y listo.
            </p>
          </div>
          <OnboardingWizard busy={busy} onComplete={handleComplete} />
          <div className="mt-6 flex flex-col items-center gap-3 border-t pt-6">
            <p className="text-xs text-muted-foreground">¿Quieres probar sin configurar todo?</p>
            <Button
              variant="outline"
              onClick={() => void handleDemo()}
              disabled={busy}
              className="gap-2"
            >
              {demoPending ? (
                <LoaderCircleIcon className="size-4 animate-spin" />
              ) : (
                <FlaskConicalIcon className="size-4" />
              )}
              Iniciar modo demostración
            </Button>
            <p className="max-w-sm text-center text-[11px] leading-4 text-muted-foreground">
              Crea un docente demo, institución, área Confección Textil con 4 niveles, 2 semestres
              del año actual, 4 cursos y ~20 estudiantes matriculados de forma alternada.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
