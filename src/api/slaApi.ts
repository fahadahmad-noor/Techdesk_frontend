import axiosInstance from '@/lib/axiosInstance'
import type { SlaPolicy, SlaPolicyRequest, WorkingHours, Holiday, HolidayRequest } from '@/types/sla'

export const slaApi = {
  listPolicies: (categoryId?: string) =>
    axiosInstance.get<SlaPolicy[]>('/sla/policies', { params: categoryId ? { categoryId } : undefined }).then((r) => r.data),

  upsertPolicy: (data: SlaPolicyRequest) =>
    axiosInstance.post<SlaPolicy>('/sla/policies', data).then((r) => r.data),

  deletePolicy: (id: string) =>
    axiosInstance.delete<void>(`/sla/policies/${id}`).then((r) => r.data),

  getWorkingHours: () =>
    axiosInstance.get<WorkingHours[]>('/sla/working-hours').then((r) => r.data),

  updateWorkingHours: (data: WorkingHours[]) =>
    axiosInstance.put<WorkingHours[]>('/sla/working-hours', data).then((r) => r.data),

  listHolidays: () =>
    axiosInstance.get<Holiday[]>('/sla/holidays').then((r) => r.data),

  addHoliday: (data: HolidayRequest) =>
    axiosInstance.post<Holiday>('/sla/holidays', data).then((r) => r.data),

  deleteHoliday: (id: string) =>
    axiosInstance.delete<void>(`/sla/holidays/${id}`).then((r) => r.data),
}
