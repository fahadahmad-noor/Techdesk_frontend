import { NavLink, useNavigate } from 'react-router-dom'
import {
  Ticket, Package, Cpu, LayoutDashboard, Users,
  CheckSquare, LogOut, ChevronLeft, ChevronRight,
  ClipboardList, Timer, BarChart3, ScrollText,
  UserCog, Building2, Activity
} from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  icon: React.ElementType
  label: string
  roles: string[]
}

const navItems: NavItem[] = [
  { to: '/employee', icon: LayoutDashboard, label: 'Dashboard', roles: ['EMPLOYEE'] },
  { to: '/employee/tickets/new', icon: Ticket, label: 'New Ticket', roles: ['EMPLOYEE'] },
  { to: '/employee/tickets', icon: ClipboardList, label: 'My Tickets', roles: ['EMPLOYEE'] },
  { to: '/employee/gadgets', icon: Cpu, label: 'Gadget Requests', roles: ['EMPLOYEE'] },
  { to: '/employee/assets', icon: Package, label: 'My Assets', roles: ['EMPLOYEE'] },

  { to: '/it-staff', icon: LayoutDashboard, label: 'Dashboard', roles: ['IT_STAFF'] },
  { to: '/it-staff/tickets', icon: Ticket, label: 'Assigned Tickets', roles: ['IT_STAFF'] },
  { to: '/it-staff/assets', icon: Package, label: 'Asset Lookup', roles: ['IT_STAFF'] },
  { to: '/it-staff/gadgets', icon: Cpu, label: 'Gadget Fulfillment', roles: ['IT_STAFF'] },

  { to: '/it-manager', icon: LayoutDashboard, label: 'Dashboard', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/tickets', icon: Ticket, label: 'All Tickets', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/workload', icon: Users, label: 'Staff Workload', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/gadgets', icon: CheckSquare, label: 'Gadget Approvals', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/gadgets/fulfillment', icon: Cpu, label: 'Gadget Fulfillment', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/reports', icon: BarChart3, label: 'Reports', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/sla', icon: Timer, label: 'SLA Settings', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },
  { to: '/it-manager/audit', icon: ScrollText, label: 'Audit Log', roles: ['IT_MANAGER', 'COMPANY_ADMIN'] },

  { to: '/admin/users', icon: UserCog, label: 'Users', roles: ['COMPANY_ADMIN'] },
  { to: '/admin/organization', icon: Building2, label: 'Organization', roles: ['COMPANY_ADMIN'] },

  { to: '/super-admin', icon: LayoutDashboard, label: 'Dashboard', roles: ['SUPER_ADMIN'] },
  { to: '/super-admin/tenants', icon: Building2, label: 'Tenants', roles: ['SUPER_ADMIN'] },
  { to: '/super-admin/health', icon: Activity, label: 'System Health', roles: ['SUPER_ADMIN'] },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const role = user?.role ?? ''

  const visible = navItems.filter((item) => item.roles.includes(role))

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <aside
      className={cn(
        'flex flex-col h-full border-r border-border bg-card transition-all duration-200 ease-out',
        collapsed ? 'w-14' : 'w-56'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-14 px-3 border-b border-border gap-2', collapsed && 'justify-center')}>
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary flex-shrink-0">
          <span className="text-xs font-bold text-primary-foreground">TD</span>
        </div>
        {!collapsed && (
          <span className="text-sm font-semibold text-foreground truncate animate-fade-in">
            TechDesk
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        <div className="space-y-0.5 px-2">
          {visible.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/employee' || item.to === '/it-staff' || item.to === '/it-manager' || item.to === '/super-admin'}
              id={`nav-${item.label.toLowerCase().replace(/\s/g, '-')}`}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors duration-150 ease-out',
                  'hover:bg-accent hover:text-accent-foreground group',
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground',
                  collapsed && 'justify-center px-2'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn(
                      'h-4 w-4 flex-shrink-0 transition-colors duration-150',
                      isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    )}
                  />
                  {!collapsed && (
                    <span className="truncate animate-fade-in">{item.label}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-2 space-y-1">
        {!collapsed && user && (
          <div className="px-2 py-1.5 animate-fade-in">
            <p className="text-xs font-medium text-foreground truncate">{user.email}</p>
            <p className="text-[10px] text-muted-foreground">{user.role.replace(/_/g, ' ')}</p>
          </div>
        )}
        <Button
          id="btn-logout"
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          className={cn('w-full text-muted-foreground hover:text-destructive', !collapsed && 'justify-start gap-2')}
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && 'Sign out'}
        </Button>
        <Button
          id="btn-sidebar-toggle"
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          className={cn('w-full text-muted-foreground', !collapsed && 'justify-start gap-2')}
          onClick={onToggle}
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && 'Collapse'}
        </Button>
      </div>
    </aside>
  )
}
