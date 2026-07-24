import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type { Category, CreateCategoryRequest, CreatePriorityRuleRequest, PriorityRule } from '@/types/category'

export const categoryApi = {
  list: (params?: { page?: number; size?: number }) =>
    axiosInstance.get<Page<Category>>('/ticket-categories', { params }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<Category>(`/ticket-categories/${id}`).then((r) => r.data),

  create: (data: CreateCategoryRequest) =>
    axiosInstance.post<Category>('/ticket-categories', data).then((r) => r.data),

  listPriorityRules: (categoryId: string) =>
    axiosInstance.get<PriorityRule[]>(`/ticket-categories/${categoryId}/priority-rules`).then((r) => r.data),

  addPriorityRule: (categoryId: string, data: CreatePriorityRuleRequest) =>
    axiosInstance.post<PriorityRule>(`/ticket-categories/${categoryId}/priority-rules`, data).then((r) => r.data),

  deactivatePriorityRule: (categoryId: string, ruleId: string) =>
    axiosInstance.patch(`/ticket-categories/${categoryId}/priority-rules/${ruleId}/deactivate`),
}
