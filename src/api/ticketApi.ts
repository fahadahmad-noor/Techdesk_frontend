import axiosInstance from '@/lib/axiosInstance'
import type { Page } from '@/types/common'
import type {
  Ticket, TicketDetail, CreateTicketRequest,
  UpdateTicketStatusRequest, AddCommentRequest, Comment,
  PriorityPreviewRequest, PriorityPreviewResponse
} from '@/types/ticket'

interface TicketListParams {
  page?: number
  size?: number
  status?: string
  priority?: string
  category?: string
  sortBy?: string
  sortDir?: string
  assignedTo?: string
}

export const ticketApi = {
  list: (params?: TicketListParams) =>
    axiosInstance.get<Page<Ticket>>('/tickets', { params }).then((r) => r.data),

  myTickets: (params?: TicketListParams) =>
    axiosInstance.get<Page<Ticket>>('/tickets', { params }).then((r) => r.data),

  // Uses assignedTo query param supported by GET /api/tickets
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

  staffWorkload: () =>
    axiosInstance.get<{ staffId: string; staffName: string; openCount: number }[]>('/tickets/staff-workload').then((r) => r.data),
}
