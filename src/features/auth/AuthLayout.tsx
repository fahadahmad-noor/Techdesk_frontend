import type { ReactNode } from 'react'

interface AuthLayoutProps {
  heading: string
  subheading: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({ heading, subheading, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-zinc-950 overflow-hidden selection:bg-primary/30">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '12s' }} />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      <div className="relative z-10 w-full max-w-[420px] px-6">
        <div className="flex flex-col items-center mb-8 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 shadow-2xl mb-4">
            <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
              TD
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">{heading}</h1>
          <p className="text-sm text-zinc-500 mt-2 text-center">{subheading}</p>
        </div>

        <div
          className="backdrop-blur-xl bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-8 shadow-2xl animate-fade-in"
          style={{ animationDelay: '100ms', animationFillMode: 'both' }}
        >
          {children}
        </div>

        {footer && <div className="mt-8 text-center text-xs text-zinc-600">{footer}</div>}
      </div>
    </div>
  )
}

export const authInputClass =
  'bg-zinc-950/50 border-zinc-800 focus-visible:ring-primary/50 text-zinc-100 h-11 transition-all duration-300'

export const authLabelClass = 'text-xs font-medium text-zinc-400 uppercase tracking-wider'

export const authSubmitClass =
  'w-full h-11 bg-zinc-100 text-zinc-900 hover:bg-white font-medium text-sm transition-all duration-300 rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] mt-2'
