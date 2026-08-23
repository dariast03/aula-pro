import { CheckIcon, LoaderCircleIcon } from "lucide-react"
import { useState } from "react"

import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper"

import { buildTemplatePeriods, type PeriodTemplateId } from "../lib/period-templates"
import type {
  CompleteOnboardingInput,
  InstitutionInput,
  PeriodInput,
  TeacherInput,
} from "../lib/types"
import { StepInstitutionForm } from "./step-institution-form"
import { StepPeriodForm, type StepPeriodFormValue } from "./step-period-form"
import { StepTeacherForm } from "./step-teacher-form"

const STEPS = ["Docente", "Institución", "Período"] as const

const WIZARD_DEFAULTS = {
  teacher: { name: "", email: "" },
  institution: { name: "", legalName: "", address: "", directorName: "" },
} as const

interface OnboardingWizardProps {
  busy?: boolean
  onComplete: (input: CompleteOnboardingInput) => void
}

export function OnboardingWizard({ busy = false, onComplete }: OnboardingWizardProps) {
  const [activeStep, setActiveStep] = useState(1)
  const [teacher, setTeacher] = useState<TeacherInput>({ ...WIZARD_DEFAULTS.teacher })
  const [institution, setInstitution] = useState<InstitutionInput>({
    ...WIZARD_DEFAULTS.institution,
  })
  const [periodState, setPeriodState] = useState<StepPeriodFormValue>(() => {
    const year = new Date().getFullYear()
    return {
      templateId: "semester" as PeriodTemplateId,
      year,
      periods: buildTemplatePeriods("semester", year),
    }
  })

  function goToStep(step: number) {
    if (step >= 1 && step <= activeStep + 1) {
      setActiveStep(step)
    }
  }

  function handlePeriodsSubmit(periods: PeriodInput[]) {
    onComplete({
      teacher,
      institution,
      periods,
    })
  }

  return (
    <Stepper
      value={activeStep}
      onValueChange={goToStep}
      indicators={{
        completed: <CheckIcon className="size-3.5" />,
        loading: <LoaderCircleIcon className="size-3.5 animate-spin" />,
      }}
      className="w-full space-y-8"
    >
      <StepperNav className="gap-3">
        {STEPS.map((label, index) => {
          const step = index + 1
          return (
            <StepperItem
              key={label}
              step={step}
              disabled={step > activeStep + 1}
              loading={busy && step === STEPS.length}
              className="relative flex-1 items-start"
            >
              <StepperTrigger className="flex w-full grow flex-col items-start justify-center gap-3">
                <StepperIndicator>{step}</StepperIndicator>
                <StepperTitle className="text-start font-semibold group-data-[state=inactive]/step:text-muted-foreground">
                  {label}
                </StepperTitle>
              </StepperTrigger>
              {step < STEPS.length ? (
                <StepperSeparator className="absolute inset-x-[calc(50%+24px)] top-3 h-0.5 shrink-0 rounded-full group-data-[orientation=vertical]/stepper-nav:hidden" />
              ) : null}
            </StepperItem>
          )
        })}
      </StepperNav>

      <StepperPanel className="text-sm">
        <StepperContent value={1}>
          <StepTeacherForm
            value={teacher}
            onSubmit={(nextValue) => {
              setTeacher(nextValue)
              setActiveStep(2)
            }}
          />
        </StepperContent>
        <StepperContent value={2}>
          <StepInstitutionForm
            value={institution}
            onBack={() => setActiveStep(1)}
            onSubmit={(nextValue) => {
              setInstitution(nextValue)
              setActiveStep(3)
            }}
          />
        </StepperContent>
        <StepperContent value={3}>
          <StepPeriodForm
            value={periodState}
            busy={busy}
            onBack={() => setActiveStep(2)}
            onSubmit={(periods) => {
              setPeriodState((previous) => ({ ...previous, periods }))
              handlePeriodsSubmit(periods)
            }}
          />
        </StepperContent>
      </StepperPanel>
    </Stepper>
  )
}
