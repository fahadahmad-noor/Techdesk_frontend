import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'

export function LoginPage() {
  const { login, setAuthFromResponse, isAuthenticated, portalPath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location })?.from?.pathname ?? portalPath

  const [form, setForm] = useState({ email: '', password: '', tenantIdentifier: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lockedFor, setLockedFor] = useState(0)

  // Temporary password change state
  const [showTempModal, setShowTempModal] = useState(false)
  const [tempNewPassword, setTempNewPassword] = useState('')
  const [tempConfirmPassword, setTempConfirmPassword] = useState('')
  const [tempError, setTempError] = useState<string | null>(null)
  const [tempLoading, setTempLoading] = useState(false)

  // Account-lockout countdown (HTTP 423 from auth-service)
  useEffect(() => {
    if (lockedFor <= 0) return
    const t = setTimeout(() => setLockedFor((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [lockedFor])

  useEffect(() => {
    if (isAuthenticated) {
      const target = from === '/login' ? portalPath : from
      navigate(target === '/login' ? '/' : target, { replace: true })
    }
  }, [isAuthenticated, from, portalPath, navigate])

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await login(form.email, form.password, form.tenantIdentifier)
      if (res?.mustChangePassword) {
        setShowTempModal(true)
        return
      }
      navigate(from === '/login' ? portalPath : from, { replace: true })
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          status?: number
          headers?: Record<string, string>
          data?: { message?: string; retryAfterSeconds?: number }
        }
      }
      const status = axiosErr.response?.status
      if (status === 423) {
        const retry = Number(axiosErr.response?.headers?.['retry-after']) || 900
        setLockedFor(retry)
        setError(null)
      } else if (status === 429) {
        const retry = axiosErr.response?.data?.retryAfterSeconds ?? 60
        setError(`Too many attempts from your network. Please wait ${retry} seconds and try again.`)
      } else if (status === 403) {
        setError(axiosErr.response?.data?.message ?? 'This account is disabled. Contact your administrator.')
      } else {
        setError(axiosErr.response?.data?.message ?? 'Invalid credentials. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleTempPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTempError(null)
    if (tempNewPassword.length < 8) {
      setTempError('New password must be at least 8 characters long.')
      return
    }
    if (tempNewPassword !== tempConfirmPassword) {
      setTempError('Passwords do not match.')
      return
    }
    setTempLoading(true)
    try {
      const res = await authApi.changeTempPassword({
        email: form.email,
        currentPassword: form.password,
        newPassword: tempNewPassword,
        tenantIdentifier: form.tenantIdentifier,
      })
      setAuthFromResponse(res)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setTempError(axiosErr.response?.data?.message ?? 'Failed to update password. Please try again.')
    } finally {
      setTempLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-zinc-950 overflow-hidden selection:bg-primary/30">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '12s' }} />
        {/* Subtle grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      <div className="relative z-10 w-full max-w-[420px] px-6">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 shadow-2xl mb-4">
            <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
              TD
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Welcome to TechDesk</h1>
          <p className="text-sm text-zinc-500 mt-2">Sign in to your enterprise workspace</p>
        </div>

        {/* Card */}
        <div className="backdrop-blur-xl bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-8 shadow-2xl animate-fade-in" style={{ animationDelay: '100ms', animationFillMode: 'both' }}>
          
          {showTempModal ? (
            <form onSubmit={handleTempPasswordSubmit} className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg font-medium text-zinc-100">Set New Password</h2>
                <p className="text-xs text-zinc-400">
                  Your account was created with a temporary password. Please choose a new permanent password to activate your account.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">New Password</label>
                <Input
                  type="password"
                  placeholder="At least 8 characters"
                  value={tempNewPassword}
                  onChange={(e) => setTempNewPassword(e.target.value)}
                  required
                  autoFocus
                  className="bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Confirm New Password</label>
                <Input
                  type="password"
                  placeholder="Repeat new password"
                  value={tempConfirmPassword}
                  onChange={(e) => setTempConfirmPassword(e.target.value)}
                  required
                  className="bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11"
                />
              </div>

              {tempError && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 flex items-start gap-3">
                  <p className="text-sm text-red-400">{tempError}</p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 bg-zinc-100 text-zinc-900 hover:bg-white font-medium text-sm transition-all duration-300 rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] mt-2"
                disabled={tempLoading}
              >
                {tempLoading ? <Spinner size="sm" className="text-zinc-900" /> : 'Save Password & Continue'}
              </Button>
            </form>
          ) : (
            <form id="login-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="login-tenant" className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                  Workspace ID <span className="normal-case tracking-normal text-zinc-600">(blank for platform admin)</span>
                </label>
                <Input
                  id="login-tenant"
                  type="text"
                  placeholder="acme-corp"
                  value={form.tenantIdentifier}
                  onChange={handleChange('tenantIdentifier')}
                  autoFocus
                  className="bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11 transition-all duration-300"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="login-email" className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                  Work Email
                </label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={handleChange('email')}
                  required
                  className="bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11 transition-all duration-300"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-xs text-primary hover:text-primary/80 transition-colors">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange('password')}
                  required
                  className="bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11 transition-all duration-300"
                />
              </div>

              {lockedFor > 0 && (
                <div id="lockout-banner" className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 flex items-start gap-3 animate-fade-in">
                  <ShieldAlert className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-amber-400 font-medium">Account temporarily locked</p>
                    <p className="text-xs text-amber-400/80 mt-0.5">
                      Too many failed sign-in attempts. Try again in{' '}
                      <span className="tabular-nums font-medium">
                        {Math.floor(lockedFor / 60)}:{String(lockedFor % 60).padStart(2, '0')}
                      </span>
                      , or reset your password.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 flex items-start gap-3 animate-fade-in">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              <Button
                id="login-submit-btn"
                type="submit"
                className="w-full h-11 bg-zinc-100 text-zinc-900 hover:bg-white font-medium text-sm transition-all duration-300 rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] mt-2"
                disabled={loading || lockedFor > 0}
              >
                {loading ? <Spinner size="sm" className="text-zinc-900" /> : 'Continue'}
              </Button>
            </form>
          )}

        </div>

        {/* Footer text */}
        <p className="mt-8 text-center text-xs text-zinc-600">
          By signing in, you agree to our <a href="#" className="hover:text-zinc-300 transition-colors">Terms of Service</a> and <a href="#" className="hover:text-zinc-300 transition-colors">Privacy Policy</a>.
        </p>
      </div>
    </div>
  )
}
