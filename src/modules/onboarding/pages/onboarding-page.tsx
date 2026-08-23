import { useNavigate, Navigate } from "@tanstack/react-router"
import { DatabaseZapIcon } from "lucide-react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"
import { FullPageStatus, useOnboardingStatus } from "@/modules/shared"

import { OnboardingWizard } from "../components/onboarding-wizard"
import { useCompleteOnboarding } from "../hooks/use-complete-onboarding"
import type { CompleteOnboardingInput } from "../lib/types"

export function OnboardingPage() {
  const status = useOnboardingStatus()
  const navigate = useNavigate()
  const mutation = useCompleteOnboarding()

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
          <OnboardingWizard busy={mutation.isPending} onComplete={handleComplete} />
        </CardContent>
      </Card>
    </div>
  )
}
