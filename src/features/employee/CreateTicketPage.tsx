import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/Spinner'
import { ticketApi } from '@/api/ticketApi'
import type { CreateTicketRequest, TicketCategory, Priority } from '@/types/ticket'

export function CreateTicketPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<CreateTicketRequest>({
    title: '',
    description: '',
    category: 'SOFTWARE',
    priority: 'MEDIUM',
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

  const handleChange = (field: keyof CreateTicketRequest) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    mutate(form)
  }

  return (
    <AppShell title="New Ticket">
      <div className="max-w-2xl animate-fade-in">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">Submit a support request</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Describe your issue and we'll route it to the right team.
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
                  value={form.title}
                  onChange={handleChange('title')}
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="ticket-category" className="text-xs font-medium text-foreground">
                    Category
                  </label>
                  <Select
                    id="ticket-category"
                    value={form.category}
                    onChange={handleChange('category')}
                  >
                    {(['HARDWARE', 'SOFTWARE', 'NETWORK', 'ACCESS', 'OTHER'] as TicketCategory[]).map((c) => (
                      <option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ticket-priority" className="text-xs font-medium text-foreground">
                    Priority
                  </label>
                  <Select
                    id="ticket-priority"
                    value={form.priority}
                    onChange={handleChange('priority')}
                  >
                    {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                      <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ticket-description" className="text-xs font-medium text-foreground">
                  Description <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="ticket-description"
                  placeholder="Describe the issue in detail — steps to reproduce, error messages, affected systems..."
                  rows={5}
                  value={form.description}
                  onChange={handleChange('description')}
                  required
                />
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
