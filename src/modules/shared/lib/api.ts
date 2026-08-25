import { asc, eq } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import { periods, tenantProfiles, tenants, users } from "@/lib/db/schema"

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
  logoUrl: string | null
  userName: string | null
  userEmail: string | null
  periodId: number | null
  periodName: string | null
  periodStartDate: string | null
  periodEndDate: string | null
}

export async function fetchWorkspaceContext(
  activePeriodId: number | null
): Promise<WorkspaceContext> {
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

    let period: typeof periods.$inferSelect | undefined
    if (activePeriodId !== null) {
      const periodRows = await db
        .select()
        .from(periods)
        .where(eq(periods.id, activePeriodId))
        .limit(1)
      period = periodRows[0]
    }

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      legalName: profileRows[0]?.legalName ?? null,
      directorName: profileRows[0]?.defaultDirectorName ?? null,
      logoUrl: profileRows[0]?.logoUrl ?? null,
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
