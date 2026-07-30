import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/Spinner'

/**
 * Forced first-login password change. ProtectedRoute redirects here while the
 * `mustChangePassword` flag (set from the login response) is present; the flag is
 * cleared only after the backend confirms the change.
 */
export function ChangePasswordPage() {
  const navigate = useNavigate()
  const { user, portalPath } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  const email = localStorage.getItem('mcpEmail') ?? user?.email ?? ''
  const tenant = localStorage.getItem('mcpTenant') ?? undefined

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (next !== confirm) {
      toast.error('New passwords do not match')
      return
    }
    if (next === current) {
      toast.error('New password must differ from the temporary password')
      return
    }
    setLoading(true)
    try {
      await authApi.changePassword({ email, currentPassword: current, newPassword: next }, tenant)
      localStorage.removeItem('mustChangePassword')
      localStorage.removeItem('mcpEmail')
      localStorage.removeItem('mcpTenant')
      toast.success('Password updated — welcome to TechDesk!')
      navigate(portalPath, { replace: true })
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr.response?.data?.message ?? 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="flex flex-col items-center mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 mb-3">
            <KeyRound className="h-5 w-5 text-primary" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Set your password</h1>
          <p className="text-xs text-muted-foreground mt-1 text-center">
            You signed in with a temporary password. Choose your own before continuing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cp-current">Temporary password</Label>
            <Input id="cp-current" type="password" required value={current} onChange={(e) => setCurrent(e.target.value)} autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-new">New password</Label>
            <Input id="cp-new" type="password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">Confirm new password</Label>
            <Input id="cp-confirm" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <Button id="btn-change-password" type="submit" className="w-full" disabled={loading}>
            {loading ? <Spinner size="sm" /> : <><ShieldCheck className="h-4 w-4" /> Update password</>}
          </Button>
        </form>
      </div>
    </div>
  )
}
