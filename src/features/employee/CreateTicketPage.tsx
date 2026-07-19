import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Wand2 } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/Spinner'
import { PriorityBadge } from '@/components/PriorityBadge'
import { ticketApi } from '@/api/ticketApi'
import { categoryApi } from '@/api/categoryApi'
import type { PriorityPreviewResponse } from '@/types/ticket'

export function CreateTicketPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [preview, setPreview] = useState<PriorityPreviewResponse | null>(null)

  const { data: categories, isLoading: catsLoading } = useQuery({
    queryKey: ['ticket-categories', { page: 0 }],
    queryFn: () => categoryApi.list({ page: 0, size: 100 }),
  })

  const previewMutation = useMutation({
    mutationFn: () => ticketApi.priorityPreview({ categoryId, description }),
    onSuccess: setPreview,
    onError: () => toast.error('Could not preview priority'),
  })

  const { mutate, isPending } = useMutation({
    mutationFn: ticketApi.create,
    onSuccess: (ticket) => {
      toast.success('Ticket created successfully')
      navigate(`/employee/tickets/${ticket.id}`)
    },
    onError: () => {
      toast.error('Failed to create ticket. Please try again.')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!categoryId) {
      toast.error('Please select a category')
      return
    }
    mutate({ title, description, categoryId })
  }

  return (
    <AppShell title="New Ticket">
      <div className="max-w-2xl animate-fade-in">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">Submit a support request</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Describe your issue and we'll route it to the right team. Priority is
            assigned automatically based on category and content.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ticket Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form id="create-ticket-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="ticket-title" className="text-xs font-medium text-foreground">
                  Title <span className="text-destructive">*</span>
                </label>
                <Input
                  id="ticket-title"
                  placeholder="Brief summary of the issue"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ticket-category" className="text-xs font-medium text-foreground">
                  Category <span className="text-destructive">*</span>
                </label>
                <Select
                  id="ticket-category"
                  value={categoryId}
                  onChange={(e) => { setCategoryId(e.target.value); setPreview(null) }}
                  required
                >
                  <option value="" disabled>
                    {catsLoading ? 'Loading categories…' : 'Select a category…'}
                  </option>
                  {(categories?.content ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ticket-description" className="text-xs font-medium text-foreground">
                  Description <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="ticket-description"
                  placeholder="Describe the issue in detail — steps to reproduce, error messages, affected systems..."
                  rows={5}
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setPreview(null) }}
                  required
                />
              </div>

              {/* Predicted priority (dry-run against the rules engine) */}
              <div className="flex items-center gap-3">
                <Button
                  id="btn-preview-priority"
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!categoryId || !description.trim() || previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                >
                  {previewMutation.isPending ? <Spinner size="sm" /> : <><Wand2 className="h-3.5 w-3.5" /> Preview priority</>}
                </Button>
                {preview && (
                  <span className="flex items-center gap-2 text-xs text-muted-foreground animate-fade-in">
                    Predicted: <PriorityBadge priority={preview.predictedPriority} />
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button id="submit-ticket-btn" type="submit" disabled={isPending}>
                  {isPending ? <Spinner size="sm" /> : 'Submit Ticket'}
                </Button>
                <Button
                  id="cancel-ticket-btn"
                  type="button"
                  variant="ghost"
                  onClick={() => navigate(-1)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
