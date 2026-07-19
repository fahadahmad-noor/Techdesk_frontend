import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ScrollText, Lock, ShieldCheck, ShieldAlert, ChevronDown, ChevronUp } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { Spinner } from '@/components/Spinner'
import { auditApi } from '@/api/auditApi'
import { cn } from '@/lib/utils'
import type { AuditLog, AuditVerificationResult } from '@/types/audit'

const ENTITY_TYPES = ['', 'TICKET', 'GADGET_REQUEST', 'ASSET', 'USER', 'SLA_POLICY', 'AUTH']

function formatTs(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function prettyJson(raw: string | null): string | null {
  if (!raw) return null
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

function LogRow({ log, tampered }: { log: AuditLog; tampered: boolean }) {
  const [open, setOpen] = useState(false)
  const oldVal = prettyJson(log.oldValue)
  const newVal = prettyJson(log.newValue)

  return (
    <div id={`audit-row-${log.id}`} className={cn('py-2.5', tampered && 'bg-red-500/5 -mx-2 px-2 rounded')}>
      <button
        className="w-full grid grid-cols-[auto_1fr_auto_auto_auto] gap-x-3 items-center text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {tampered ? (
          <span title="Signature verification FAILED — record may have been tampered with">
            <ShieldAlert className="h-4 w-4 text-red-400" />
          </span>
        ) : log.signature ? (
          <span title="HMAC-SHA256 signed">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
          </span>
        ) : (
          <span className="h-3.5 w-3.5" />
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground truncate">
            {log.action.replace(/_/g, ' ')}
            <span className="text-muted-foreground font-normal"> · {log.entityType}</span>
          </p>
          <p className="text-[10px] text-muted-foreground truncate">
            {log.actorEmail ?? log.actorId ?? 'system'}{log.ipAddress ? ` · ${log.ipAddress}` : ''}
          </p>
        </div>
        <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">
          {log.entityId ? `#${log.entityId.slice(0, 8)}` : ''}
        </span>
        <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">{formatTs(log.timestamp)}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade-in">
          {oldVal && (
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground mb-1">Before</p>
              <pre className="text-[10px] font-mono bg-muted rounded-md p-2.5 overflow-x-auto scrollbar-thin max-h-48">{oldVal}</pre>
            </div>
          )}
          {newVal && (
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground mb-1">After</p>
              <pre className="text-[10px] font-mono bg-muted rounded-md p-2.5 overflow-x-auto scrollbar-thin max-h-48">{newVal}</pre>
            </div>
          )}
          {!oldVal && !newVal && <p className="text-xs text-muted-foreground">No payload recorded for this event.</p>}
        </div>
      )}
    </div>
  )
}

export function AuditLogPage() {
  const [page, setPage] = useState(0)
  const [entityType, setEntityType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [verification, setVerification] = useState<AuditVerificationResult | null>(null)

  const { data: logs, isLoading } = useQuery({
    queryKey: ['audit-logs', { page, entityType, from, to }],
    queryFn: () => auditApi.list({
      page, size: 50,
      entityType: entityType || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
  })

  const verifyMutation = useMutation({
    mutationFn: () => {
      const vFrom = from || '1970-01-01'
      const vTo = to || new Date().toISOString().slice(0, 10)
      return auditApi.verify(vFrom, vTo)
    },
    onSuccess: (result) => {
      setVerification(result)
      if (result.tamperedCount === 0) {
        toast.success(`Integrity verified — ${result.totalChecked} records, no tampering detected`)
      } else {
        toast.error(`${result.tamperedCount} tampered record(s) detected!`)
      }
    },
    onError: () => toast.error('Verification failed'),
  })

  const tamperedIds = new Set(verification?.tamperedRecordIds ?? [])
  const hasFilters = entityType || from || to

  return (
    <AppShell title="Audit Log">
      <div className="space-y-4 animate-fade-in">
        {/* Filters + verify */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="audit-entity">Entity type</Label>
            <Select id="audit-entity" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(0) }} className="w-44 h-8">
              {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t === '' ? 'All entities' : t.replace(/_/g, ' ')}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-from">From</Label>
            <Input id="audit-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0) }} className="h-8 w-40" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-to">To</Label>
            <Input id="audit-to" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0) }} className="h-8 w-40" />
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setEntityType(''); setFrom(''); setTo(''); setPage(0) }}>
              Clear
            </Button>
          )}
          <div className="ml-auto">
            <Button id="btn-verify-integrity" variant="outline" size="sm" onClick={() => verifyMutation.mutate()} disabled={verifyMutation.isPending}>
              {verifyMutation.isPending ? <Spinner size="sm" /> : <><ShieldCheck className="h-3.5 w-3.5" /> Verify integrity</>}
            </Button>
          </div>
        </div>

        {/* Verification banner */}
        {verification && (
          <div
            id="verification-banner"
            className={cn(
              'flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-xs animate-fade-in',
              verification.tamperedCount === 0
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-red-500/30 bg-red-500/10 text-red-400'
            )}
          >
            {verification.tamperedCount === 0 ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
            <span>
              {verification.tamperedCount === 0
                ? `All ${verification.totalChecked} audit records passed HMAC-SHA256 signature verification.`
                : `${verification.tamperedCount} of ${verification.totalChecked} records FAILED signature verification — flagged below.`}
            </span>
            <button className="ml-auto underline-offset-2 hover:underline" onClick={() => setVerification(null)}>Dismiss</button>
          </div>
        )}

        {/* Log list */}
        <Card>
          <CardContent className="pt-5">
            {isLoading ? (
              <div className="space-y-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : !logs?.content.length ? (
              <EmptyState icon={ScrollText} title="No audit events" description={hasFilters ? 'Try widening the filters.' : 'System events will appear here as they happen.'} />
            ) : (
              <>
                <div className="divide-y divide-border">
                  {logs.content.map((log) => (
                    <LogRow key={log.id} log={log} tampered={tamperedIds.has(log.id)} />
                  ))}
                </div>
                <Pagination page={logs} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
