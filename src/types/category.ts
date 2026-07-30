import type { Priority } from './ticket'

export interface Category {
  id: string
  name: string
  description: string | null
  requiredSkill: string | null
  createdAt: string
}

export interface CreateCategoryRequest {
  name: string
  description?: string
  requiredSkill?: string
}

export interface PriorityRule {
  id: string
  categoryId: string
  keywords: string[]
  reporterDept: string | null
  resultPriority: Priority
  weight: number
  isActive: boolean
}

export interface CreatePriorityRuleRequest {
  keywords?: string
  reporterDept?: string
  resultPriority: Priority
  weight: number
}
