export { OnboardingPage } from "./pages"
export { useCompleteOnboarding } from "./hooks/use-complete-onboarding"
export type {
  CompleteOnboardingInput,
  InstitutionInput,
  PeriodInput,
  TeacherInput,
} from "./lib/types"
export {
  buildTemplatePeriods,
  PERIOD_TEMPLATES,
  type PeriodTemplateId,
} from "./lib/period-templates"
