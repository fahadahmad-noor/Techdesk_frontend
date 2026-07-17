export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export interface ErrorResponse {
  status: number
  error: string
  message: string
  timestamp: string
}

export interface SortParams {
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}

export interface PaginationParams {
  page?: number
  size?: number
}
