import { eq } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import { tenantProfiles, tenants } from "@/lib/db/schema"

import type { InstitutionSettings, InstitutionSettingsInput } from "./types"

export async function fetchInstitutionSettings(): Promise<InstitutionSettings> {
  return runDb(async (db) => {
    const tenantRows = await db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .limit(1)
    const tenant = tenantRows[0]
    if (!tenant) throw new Error("no hay una institución configurada todavía")

    const profileRows = await db
      .select()
      .from(tenantProfiles)
      .where(eq(tenantProfiles.tenantId, tenant.id))
      .limit(1)
    const profile = profileRows[0]

    return {
      name: tenant.name,
      legalName: profile?.legalName ?? null,
      directorName: profile?.defaultDirectorName ?? null,
      address: profile?.address ?? null,
      logoUrl: profile?.logoUrl ?? null,
    }
  })
}

export async function saveInstitutionSettings(input: InstitutionSettingsInput): Promise<void> {
  return runDb(async (db) => {
    const tenantRows = await db.select({ id: tenants.id }).from(tenants).limit(1)
    const tenantId = tenantRows[0]?.id
    if (tenantId === undefined) throw new Error("no hay una institución configurada")

    await db.update(tenants).set({ name: input.name.trim() }).where(eq(tenants.id, tenantId))

    const profileRows = await db
      .select({ id: tenantProfiles.id })
      .from(tenantProfiles)
      .where(eq(tenantProfiles.tenantId, tenantId))
      .limit(1)
    const profileId = profileRows[0]?.id

    const profileValues = {
      legalName: input.legalName.trim() || null,
      defaultDirectorName: input.directorName.trim() || null,
      address: input.address.trim() || null,
      logoUrl: input.logoUrl,
    }

    if (profileId !== undefined) {
      await db.update(tenantProfiles).set(profileValues).where(eq(tenantProfiles.id, profileId))
    } else {
      await db.insert(tenantProfiles).values({ tenantId, ...profileValues })
    }
  })
}
