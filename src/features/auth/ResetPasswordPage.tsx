import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { AuthLayout, authInputClass, authLabelClass, authSubmitClass } from './AuthLayout'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''

  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mismatch = form.confirmPassword.length > 0 && form.newPassword !== form.confirmPassword

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (mismatch) return
    setError(null)
    setLoading(true)
    try {
      await authApi.resetPassword({ token, newPassword: form.newPassword })
      toast.success('Password reset successfully. Please sign in.')
      navigate('/login', { replace: true })
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setError(axiosErr.response?.data?.message ?? 'Reset failed. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout
        heading="Invalid reset link"
        subheading="This password reset link is missing or malformed."
        footer={
          <Link to="/forgot-password" className="hover:text-zinc-300 transition-colors">
            Request a new reset link
          </Link>
        }
      >
        <p className="text-sm text-zinc-400 text-center py-2">
          Please request a new password reset email and follow the link it contains.
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      heading="Set a new password"
      subheading="Choose a strong password for your account."
      footer={
        <Link to="/login" className="hover:text-zinc-300 transition-colors">
          ← Back to sign in
        </Link>
      }
    >
      <form id="reset-password-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="reset-password" className={authLabelClass}>New Password</label>
          <Input
            id="reset-password"
            type="password"
            placeholder="••••••••"
            value={form.newPassword}
            onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
            required
            minLength={8}
            autoFocus
            className={authInputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="reset-confirm" className={authLabelClass}>Confirm Password</label>
          <Input
            id="reset-confirm"
            type="password"
            placeholder="••••••••"
            value={form.confirmPassword}
            onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
            required
            className={authInputClass}
          />
          {mismatch && <p className="text-xs text-red-400">Passwords do not match.</p>}
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 animate-fade-in">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <Button
          id="reset-submit-btn"
          type="submit"
          className={authSubmitClass}
          disabled={loading || mismatch || !form.newPassword}
        >
          {loading ? <Spinner size="sm" className="text-zinc-900" /> : 'Reset password'}
        </Button>
      </form>
    </AuthLayout>
  )
}
