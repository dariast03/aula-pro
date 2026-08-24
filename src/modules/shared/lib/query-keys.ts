export const sharedKeys = {
  onboardingStatus: ["shared", "onboarding-status"] as const,
  workspace: (periodId: number | null) => ["shared", "workspace", { periodId }] as const,
  periods: ["shared", "periods"] as const,
}
