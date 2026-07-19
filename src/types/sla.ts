import type { Priority } from '@/types/ticket'

export interface SlaPolicy {
  id: string
  categoryId: string
  priority: Priority
  responseTimeHours: number
  resolutionTimeHours: number
}

export interface SlaPolicyRequest {
  categoryId: string
  priority: Priority
  responseTimeHours: number
  resolutionTimeHours: number
}

export type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'

export interface WorkingHours {
  id?: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  isWorkingDay: boolean
}

export interface Holiday {
  id: string
  holidayDate: string
  label: string | null
}

export interface HolidayRequest {
  holidayDate: string
  label?: string
}
