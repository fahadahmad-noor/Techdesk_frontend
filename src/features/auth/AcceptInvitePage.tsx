import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { userApi } from '@/api/userApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { AuthLayout, authInputClass, authLabelClass, authSubmitClass } from './AuthLayout'

function errMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { message?: string } } }
  return e.response?.data?.message ?? fallback
}

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()

  const [form, setForm] = useState({
    firstName: '', lastName: '', password: '', confirmPassword: '', tenantIdentifier: '',
  })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError('This invite link is missing its token — please use the link from your invite email.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await userApi.acceptInvite({
        token,
        firstName: form.firstName,
        lastName: form.lastName,
        password: form.password,
        tenantIdentifier: form.tenantIdentifier || undefined,
      })
      setDone(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err: unknown) {
      setError(errMessage(err, 'Could not accept this invite. It may be expired or already used.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      heading="Set up your account"
      subheading="Finish setting up your TechDesk account to get started."
      footer={
        <Link to="/login" className="hover:text-zinc-300 transition-colors">
          Already have an account? Sign in
        </Link>
      }
    >
      {done ? (
        <div className="flex flex-col items-center text-center py-4 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
          </div>
          <p className="text-sm text-zinc-200 font-medium">Account activated</p>
          <p className="text-xs text-zinc-500 mt-2">Redirecting you to sign in…</p>
        </div>
      ) : (
        <form id="accept-invite-form" onSubmit={handleSubmit} className="space-y-5">
          {!token && (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3">
              <p className="text-sm text-amber-400">
                No invite token found in this link. Open the link from your invite email directly.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="invite-tenant" className={authLabelClass}>Workspace ID</label>
            <Input
              id="invite-tenant"
              type="text"
              placeholder="acme-corp"
              value={form.tenantIdentifier}
              onChange={(e) => setForm((f) => ({ ...f, tenantIdentifier: e.target.value }))}
              autoFocus
              className={authInputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label htmlFor="invite-first-name" className={authLabelClass}>First name</label>
              <Input
                id="invite-first-name"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                required
                className={authInputClass}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="invite-last-name" className={authLabelClass}>Last name</label>
              <Input
                id="invite-last-name"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                required
                className={authInputClass}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="invite-password" className={authLabelClass}>Password</label>
            <Input
              id="invite-password"
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              required
              className={authInputClass}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="invite-confirm-password" className={authLabelClass}>Confirm password</label>
            <Input
              id="invite-confirm-password"
              type="password"
              minLength={8}
              value={form.confirmPassword}
              onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              required
              className={authInputClass}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 animate-fade-in">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <Button id="accept-invite-submit-btn" type="submit" className={authSubmitClass} disabled={loading}>
            {loading ? <Spinner size="sm" className="text-zinc-900" /> : 'Activate account'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
