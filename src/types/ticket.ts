export type TicketStatus =
  | 'OPEN'
  | 'AUTO_ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_EMPLOYEE'
  | 'WAITING_FOR_APPROVAL'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED'
  | 'CANCELLED'

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface Ticket {
  id: string
  title: string
  status: TicketStatus
  priority: Priority
  categoryId: string
  categoryName: string
  reporterId: string
  assignedTo: string | null
  version: number
  createdAt: string
  updatedAt: string
}

export interface Comment {
  id: string
  authorId: string
  commentText: string
  isInternal: boolean
  createdAt: string
}

export interface AssignmentLog {
  id: string
  assignedTo: string | null
  assignedBy: string | null
  action: string
  reasonJson: string | null
  createdAt: string
}

export interface TicketDetail extends Ticket {
  description: string
  isSlaBreached: boolean
  slaDueAt: string | null
  comments: Comment[]
  assignmentHistory: AssignmentLog[]
}

export interface CreateTicketRequest {
  title: string
  description: string
  categoryId: string
  reporterDept?: string
}

export interface UpdateTicketStatusRequest {
  newStatus: TicketStatus
  version: number
}

export interface AddCommentRequest {
  commentText: string
  isInternal?: boolean
}

export interface PriorityPreviewRequest {
  categoryId: string
  description: string
  reporterDept?: string
}

export interface PriorityPreviewResponse {
  predictedPriority: Priority
  scoreBuckets: Record<string, number>
  conflictDetected: boolean
  matchedRuleIds: string[]
  defaultReason: string | null
}

export interface SuggestFixRequest {
  description: string
}

export interface SuggestFixResponse {
  title: string
  steps: string[]
}
