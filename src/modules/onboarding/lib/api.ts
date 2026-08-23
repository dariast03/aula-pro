import { runDb } from "@/lib/db/run-db"
import {
  ACTIVE_PERIOD_SETTING_KEY,
  appSettings,
  attendanceStatuses,
  DEFAULT_ATTENDANCE_STATUS_NAMES,
  DEFAULT_ENROLLMENT_STATUS_NAMES,
  enrollmentStatuses,
  membershipRoleValues,
  memberships,
  periods,
  tenantProfiles,
  tenants,
  users,
} from "@/lib/db/schema"

import type { CompleteOnboardingInput } from "./types"

export async function completeOnboarding(input: CompleteOnboardingInput): Promise<void> {
  await runDb(async (db) => {
    const insertedUsers = await db
      .insert(users)
      .values({
        name: input.teacher.name.trim(),
        email: input.teacher.email.trim() || null,
      })
      .returning({ id: users.id })
    const userId = insertedUsers[0]?.id
    if (userId === undefined) throw new Error("no se pudo crear el usuario")

    const insertedTenants = await db
      .insert(tenants)
      .values({ name: input.institution.name.trim() })
      .returning({ id: tenants.id })
    const tenantId = insertedTenants[0]?.id
    if (tenantId === undefined) throw new Error("no se pudo crear la institución")

    await db.insert(tenantProfiles).values({
      tenantId,
      legalName: input.institution.legalName.trim() || null,
      address: input.institution.address.trim() || null,
      defaultDirectorName: input.institution.directorName.trim() || null,
    })

    await db.insert(memberships).values({
      userId,
      tenantId,
      role: membershipRoleValues.teacher,
    })

    let activePeriodId: number | undefined
    for (const period of input.periods) {
      const insertedPeriods = await db
        .insert(periods)
        .values({
          tenantId,
          name: period.name.trim(),
          startDate: period.startDate,
          endDate: period.endDate,
        })
        .returning({ id: periods.id })
      const periodId = insertedPeriods[0]?.id
      if (periodId === undefined) throw new Error("no se pudo crear un período")
      activePeriodId ??= periodId
    }

    await db
      .insert(enrollmentStatuses)
      .values(DEFAULT_ENROLLMENT_STATUS_NAMES.map((name) => ({ tenantId, name })))
    await db
      .insert(attendanceStatuses)
      .values(DEFAULT_ATTENDANCE_STATUS_NAMES.map((name) => ({ tenantId, name })))

    if (activePeriodId !== undefined) {
      await db
        .insert(appSettings)
        .values({ key: ACTIVE_PERIOD_SETTING_KEY, value: String(activePeriodId) })
        .onConflictDoUpdate({
          target: appSettings.key,
          set: { value: String(activePeriodId) },
        })
    }
  })
}
