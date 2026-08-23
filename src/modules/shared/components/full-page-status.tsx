import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

interface FullPageStatusProps {
  title: string
  description?: string
  icon?: ReactNode
  actionLabel?: string
  onAction?: () => void
  busy?: boolean
}

export function FullPageStatus({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  busy = false,
}: FullPageStatusProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      {busy ? <Spinner className="size-6" /> : icon}
      <div className="space-y-1">
        <p className="text-lg font-semibold">{title}</p>
        {description ? (
          <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actionLabel && onAction ? (
        <Button onClick={onAction} disabled={busy}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}
