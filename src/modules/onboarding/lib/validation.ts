export function requiredText(value: string, message = "Este campo es obligatorio") {
  return value.trim().length === 0 ? message : undefined
}

export function optionalEmail(value: string) {
  const trimmed = value.trim()
  if (trimmed.length === 0) return undefined
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
    ? undefined
    : "Ingresa un correo electrónico válido"
}

export function validPeriodDates(startDate: string, endDate: string) {
  if (!startDate || !endDate) return undefined
  return endDate > startDate ? undefined : "La fecha final debe ser posterior a la inicial"
}

export function validatePeriods(periods: { name: string; startDate: string; endDate: string }[]) {
  if (periods.length === 0) {
    return "Agrega al menos un período"
  }
  for (const period of periods) {
    if (!period.name.trim()) {
      return "Todos los períodos necesitan un nombre"
    }
    if (!period.startDate || !period.endDate) {
      return "Completa las fechas de inicio y fin de cada período"
    }
    const orderError = validPeriodDates(period.startDate, period.endDate)
    if (orderError) return orderError
  }
  return undefined
}
