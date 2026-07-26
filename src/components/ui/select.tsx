import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          'flex h-9 w-full appearance-none rounded-md border border-input bg-card px-3 pr-8 py-1 text-sm text-foreground',
          'transition-colors duration-150 ease-out cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:cursor-not-allowed disabled:opacity-50',
          // The native option list is rendered by the OS/browser, not the DOM, so Tailwind
          // classes can't reach it — these color props are the only cross-browser way to make
          // the dropdown items match the dark theme instead of defaulting to white.
          '[&>option]:bg-card [&>option]:text-foreground',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
    </div>
  )
)
Select.displayName = 'Select'

export { Select }
