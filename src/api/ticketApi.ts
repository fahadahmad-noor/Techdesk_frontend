import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type {
  Ticket, TicketDetail, CreateTicketRequest,
  UpdateTicketStatusRequest, AddCommentRequest, Comment,
  PriorityPreviewRequest, PriorityPreviewResponse, SuggestFixResponse
} from '@/types/ticket'

interface TicketListParams {
  page?: number
  size?: number
  status?: string
  priority?: string
  categoryId?: string
  sortBy?: string
  sortDir?: string
}

export const ticketApi = {
  list: (params?: TicketListParams) =>
    axiosInstance.get<Page<Ticket>>('/tickets', { params }).then((r) => r.data),

  // Backend has no /tickets/my route — GET /tickets auto-scopes to the caller's own
  // tickets server-side when the caller's role is EMPLOYEE (TicketService.listTickets).
  myTickets: (params?: TicketListParams) =>
    axiosInstance.get<Page<Ticket>>('/tickets', { params }).then((r) => r.data),

  // Backend has no /tickets/assigned-to-me route either — pass the current user's id as
  // the assignedTo filter GET /tickets already supports.
  assignedToMe: (userId: string, params?: TicketListParams) =>
    axiosInstance.get<Page<Ticket>>('/tickets', { params: { ...params, assignedTo: userId } }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<TicketDetail>(`/tickets/${id}`).then((r) => r.data),

  create: (data: CreateTicketRequest) =>
    axiosInstance.post<Ticket>('/tickets', data).then((r) => r.data),

  updateStatus: (id: string, data: UpdateTicketStatusRequest) =>
    axiosInstance.patch<Ticket>(`/tickets/${id}/status`, data).then((r) => r.data),

  addComment: (id: string, data: AddCommentRequest) =>
    axiosInstance.post<Comment>(`/tickets/${id}/comments`, data).then((r) => r.data),

  priorityPreview: (data: PriorityPreviewRequest) =>
    axiosInstance.post<PriorityPreviewResponse>('/tickets/priority-preview', data).then((r) => r.data),

  // AI-generated self-service troubleshooting steps — always returns 200 with a safe fallback
  // payload even if the AI backend is disabled/unavailable (never surfaces a 5xx to the caller).
  suggestFix: (description: string) =>
    axiosInstance.post<SuggestFixResponse>('/tickets/ai/suggest-fix', { description }).then((r) => r.data),

  staffWorkload: () =>
    axiosInstance.get<{ staffId: string; staffName: string; openCount: number }[]>('/tickets/staff-workload').then((r) => r.data),
}
