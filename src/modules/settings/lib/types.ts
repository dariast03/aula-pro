/** Datos de la institución: lo que aparece en el encabezado de los reportes. */
export interface InstitutionSettings {
  name: string
  legalName: string | null
  directorName: string | null
  address: string | null
  logoUrl: string | null
}

export interface InstitutionSettingsInput {
  name: string
  legalName: string
  directorName: string
  address: string
  logoUrl: string | null
}
