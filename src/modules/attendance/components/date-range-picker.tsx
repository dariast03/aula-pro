import { format } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import type { DateRange, Matcher } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DateRangePickerProps {
  value: DateRange | undefined
  onChange: (range: DateRange | undefined) => void
  /** Días no seleccionables (ej. fuera del período activo). */
  disabled?: Matcher | Matcher[]
  className?: string
}

function formatLabel(value: DateRange | undefined): string {
  if (!value?.from) return "Rango de fechas"
  const from = format(value.from, "d MMM y", { locale: es })
  if (!value.to) return from
  return `${from} – ${format(value.to, "d MMM y", { locale: es })}`
}

export function DateRangePicker({ value, onChange, disabled, className }: DateRangePickerProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("justify-start font-normal", className)}
            aria-label="Rango de fechas"
          />
        }
      >
        <CalendarIcon />
        {formatLabel(value)}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={value}
          onSelect={onChange}
          numberOfMonths={2}
          defaultMonth={value?.from}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  )
}
