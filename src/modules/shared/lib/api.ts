import { asc, eq } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import {
  ACTIVE_PERIOD_SETTING_KEY,
  appSettings,
  periods,
  tenantProfiles,
  tenants,
  users,
} from "@/lib/db/schema"

export interface OnboardingStatus {
  onboarded: boolean
  tenantId: number | null
}

export async function fetchOnboardingStatus(): Promise<OnboardingStatus> {
  return runDb(async (db) => {
    const rows = await db.select({ id: tenants.id }).from(tenants).limit(1)
    const tenant = rows[0]
    return { onboarded: tenant !== undefined, tenantId: tenant?.id ?? null }
  })
}

export interface WorkspaceContext {
  tenantId: number
  tenantName: string
  legalName: string | null
  directorName: string | null
  userName: string | null
  userEmail: string | null
  periodId: number | null
  periodName: string | null
  periodStartDate: string | null
  periodEndDate: string | null
}

export async function fetchWorkspaceContext(): Promise<WorkspaceContext> {
  return runDb(async (db) => {
    const tenantRows = await db.select().from(tenants).limit(1)
    const tenant = tenantRows[0]
    if (!tenant) {
      throw new Error("no hay una institución configurada todavía")
    }

    const profileRows = await db
      .select()
      .from(tenantProfiles)
      .where(eq(tenantProfiles.tenantId, tenant.id))
      .limit(1)
    const userRows = await db.select().from(users).limit(1)

    const settingRows = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, ACTIVE_PERIOD_SETTING_KEY))
      .limit(1)
    const setting = settingRows[0]

    let period: typeof periods.$inferSelect | undefined
    if (setting) {
      const periodId = Number(setting.value)
      if (Number.isInteger(periodId)) {
        const periodRows = await db.select().from(periods).where(eq(periods.id, periodId)).limit(1)
        period = periodRows[0]
      }
    }

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      legalName: profileRows[0]?.legalName ?? null,
      directorName: profileRows[0]?.defaultDirectorName ?? null,
      userName: userRows[0]?.name ?? null,
      userEmail: userRows[0]?.email ?? null,
      periodId: period?.id ?? null,
      periodName: period?.name ?? null,
      periodStartDate: period?.startDate ?? null,
      periodEndDate: period?.endDate ?? null,
    }
  })
}

export interface PeriodSummary {
  id: number
  name: string
  startDate: string
  endDate: string
}

export async function listPeriods(): Promise<PeriodSummary[]> {
  return runDb(async (db) => {
    return db
      .select({
        id: periods.id,
        name: periods.name,
        startDate: periods.startDate,
        endDate: periods.endDate,
      })
      .from(periods)
      .orderBy(asc(periods.startDate), asc(periods.name))
  })
}

export async function setActivePeriod(periodId: number): Promise<void> {
  await runDb(async (db) => {
    await db
      .insert(appSettings)
      .values({ key: ACTIVE_PERIOD_SETTING_KEY, value: String(periodId) })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: String(periodId) },
      })
  })
}
