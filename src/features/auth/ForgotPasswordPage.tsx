import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { AuthLayout, authInputClass, authLabelClass, authSubmitClass } from './AuthLayout'

export function ForgotPasswordPage() {
  const [form, setForm] = useState({ email: '', tenantIdentifier: '' })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await authApi.forgotPassword(form)
      setSent(true)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setError(axiosErr.response?.data?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      heading="Forgot your password?"
      subheading="Enter your workspace and email — we'll send you a reset link."
      footer={
        <Link to="/login" className="hover:text-zinc-300 transition-colors">
          ← Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center text-center py-4 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
            <MailCheck className="h-6 w-6 text-emerald-400" />
          </div>
          <p className="text-sm text-zinc-200 font-medium">Check your inbox</p>
          <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
            If an account exists for <span className="text-zinc-300">{form.email}</span>, a password
            reset link has been sent. The link expires shortly, so use it soon.
          </p>
        </div>
      ) : (
        <form id="forgot-password-form" onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="forgot-tenant" className={authLabelClass}>Workspace ID</label>
            <Input
              id="forgot-tenant"
              type="text"
              placeholder="acme-corp"
              value={form.tenantIdentifier}
              onChange={(e) => setForm((f) => ({ ...f, tenantIdentifier: e.target.value }))}
              required
              autoFocus
              className={authInputClass}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="forgot-email" className={authLabelClass}>Work Email</label>
            <Input
              id="forgot-email"
              type="email"
              placeholder="name@company.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
              className={authInputClass}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 animate-fade-in">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <Button id="forgot-submit-btn" type="submit" className={authSubmitClass} disabled={loading}>
            {loading ? <Spinner size="sm" className="text-zinc-900" /> : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
