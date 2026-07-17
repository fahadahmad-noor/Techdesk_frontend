export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'ON_HOLD' | 'RESOLVED' | 'CLOSED'
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type TicketCategory = 'HARDWARE' | 'SOFTWARE' | 'NETWORK' | 'ACCESS' | 'OTHER'

export interface Ticket {
  id: string
  title: string
  description: string
  status: TicketStatus
  priority: Priority
  category: TicketCategory
  reporterId: string
  reporterName: string
  assigneeId: string | null
  assigneeName: string | null
  createdAt: string
  updatedAt: string
  version: number
}

export interface Comment {
  id: string
  ticketId: string
  authorId: string
  authorName: string
  content: string
  isInternal: boolean
  createdAt: string
}

export interface TicketDetail extends Ticket {
  comments: Comment[]
}

export interface CreateTicketRequest {
  title: string
  description: string
  category: TicketCategory
  priority?: Priority
}

export interface UpdateTicketStatusRequest {
  status: TicketStatus
  version: number
}

export interface AddCommentRequest {
  content: string
  isInternal?: boolean
}

export interface AssignTicketRequest {
  assigneeId: string
}
