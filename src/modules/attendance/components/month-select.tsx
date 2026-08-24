import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { formatMonthLabel, monthKey, type MonthOption } from "../lib/calendar"

interface MonthSelectProps {
  options: MonthOption[]
  value: MonthOption | null
  onValueChange: (option: MonthOption) => void
  disabled?: boolean
  className?: string
}

export function MonthSelect({
  options,
  value,
  onValueChange,
  disabled = false,
  className,
}: MonthSelectProps) {
  return (
    <Select
      value={value ? monthKey(value) : null}
      onValueChange={(key) => {
        if (!key) return
        const [year, month] = key.split("-").map(Number)
        if (Number.isInteger(year) && Number.isInteger(month)) {
          onValueChange({ year, month })
        }
      }}
      disabled={disabled || options.length === 0}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder="Mes">{value ? formatMonthLabel(value) : "Mes"}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={monthKey(option)} value={monthKey(option)}>
            {formatMonthLabel(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
