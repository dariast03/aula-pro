export interface PeriodInput {
  name: string
  startDate: string
  endDate: string
}

export interface TeacherInput {
  name: string
  email: string
}

export interface InstitutionInput {
  name: string
  legalName: string
  address: string
  directorName: string
}

export interface CompleteOnboardingInput {
  teacher: TeacherInput
  institution: InstitutionInput
  periods: PeriodInput[]
}
