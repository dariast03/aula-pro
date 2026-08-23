import { createFileRoute } from "@tanstack/react-router"

import { OnboardingPage } from "@/modules/onboarding/pages"

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  ssr: false,
})
