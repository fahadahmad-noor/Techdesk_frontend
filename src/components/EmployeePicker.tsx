import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { assetApi } from '@/api/assetApi'
import { cn } from '@/lib/utils'

// A searchable single-select of tenant users. Replaces raw "type a UUID" fields — nobody knows
// an employee's UUID by memory. Backed by asset-service's /assignable-users (its own users
// mirror), so it needs only ASSET_ASSIGN, not a cross-service user-view permission. Loads once
// (tenant user counts are small) and filters client-side by name/email as you type.
export function EmployeePicker({
  value,
  onChange,
}: {
  value: string | null
  onChange: (userId: string) => void
}) {
  const [query, setQuery] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['assignable-users'],
    queryFn: assetApi.assignableUsers,
  })

  const users = data ?? []

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) =>
      u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    )
  }, [users, query])

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          id="employee-picker-search"
          className="pl-8"
          placeholder="Search employee by name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      <div className="max-h-56 overflow-y-auto scrollbar-thin rounded-md border border-border divide-y divide-border">
        {isLoading ? (
          <div className="flex items-center justify-center py-6"><Spinner size="sm" /></div>
        ) : !filtered.length ? (
          <p className="text-xs text-muted-foreground px-3 py-4">No matching employees.</p>
        ) : (
          filtered.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => onChange(u.id)}
              className={cn(
                'flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent/40 transition-colors',
                value === u.id && 'bg-accent/60'
              )}
            >
              <div className="min-w-0">
                <p className="text-sm text-foreground truncate">{u.fullName}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {u.email}{u.role ? ` · ${u.role.replace('_', ' ')}` : ''}
                </p>
              </div>
              {value === u.id && <Check className="h-4 w-4 text-primary flex-shrink-0" />}
            </button>
          ))
        )}
      </div>
    </div>
  )
}
