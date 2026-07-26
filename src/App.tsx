import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { RoleBasedRoute } from '@/routes/RoleBasedRoute'

import { LoginPage } from '@/features/auth/LoginPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { AcceptInvitePage } from '@/features/auth/AcceptInvitePage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'

import { EmployeeDashboard } from '@/features/employee/EmployeeDashboard'
import { CreateTicketPage } from '@/features/employee/CreateTicketPage'
import { MyTicketsPage } from '@/features/employee/MyTicketsPage'
import { MyGadgetRequestsPage } from '@/features/employee/MyGadgetRequestsPage'
import { MyAssetsPage } from '@/features/employee/MyAssetsPage'

import { StaffDashboard } from '@/features/it-staff/StaffDashboard'
import { AssignedTicketsPage } from '@/features/it-staff/AssignedTicketsPage'
import { AssetLookupPage } from '@/features/it-staff/AssetLookupPage'
import { GadgetFulfillmentPage } from '@/features/it-staff/GadgetFulfillmentPage'

import { ManagerDashboard } from '@/features/it-manager/ManagerDashboard'
import { AllTicketsPage } from '@/features/it-manager/AllTicketsPage'
import { StaffWorkloadPage } from '@/features/it-manager/StaffWorkloadPage'
import { GadgetApprovalsPage } from '@/features/it-manager/GadgetApprovalsPage'

import { TicketDetailPage } from '@/features/ticket/TicketDetailPage'

import { UsersPage } from '@/features/admin/UsersPage'
import { OrganizationPage } from '@/features/admin/OrganizationPage'
import { SlaSettingsPage } from '@/features/admin/SlaSettingsPage'
import { ReportsPage } from '@/features/admin/ReportsPage'
import { AuditLogPage } from '@/features/admin/AuditLogPage'

import { SuperAdminDashboard } from '@/features/super-admin/SuperAdminDashboard'
import { TenantsPage } from '@/features/super-admin/TenantsPage'
import { SystemHealthPage } from '@/features/super-admin/SystemHealthPage'

const EMPLOYEE_ROLES = ['EMPLOYEE']
const STAFF_ROLES = ['IT_STAFF']
const MANAGER_ROLES = ['IT_MANAGER', 'COMPANY_ADMIN']
const ADMIN_ROLES = ['COMPANY_ADMIN']
const SUPER_ADMIN_ROLES = ['SUPER_ADMIN']

function RootRedirect() {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'EMPLOYEE') return <Navigate to="/employee" replace />
  if (user?.role === 'IT_STAFF') return <Navigate to="/it-staff" replace />
  if (user?.role === 'SUPER_ADMIN') return <Navigate to="/super-admin" replace />
  return <Navigate to="/it-manager" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />
      <Route path="/" element={<RootRedirect />} />

      {/* Employee portal */}
      <Route
        path="/employee"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><EmployeeDashboard /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/employee/tickets/new"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><CreateTicketPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/employee/tickets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><MyTicketsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/employee/tickets/:id"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><TicketDetailPage basePath="/employee" /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/employee/gadgets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><MyGadgetRequestsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/employee/assets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={EMPLOYEE_ROLES}><MyAssetsPage /></RoleBasedRoute></ProtectedRoute>}
      />

      {/* IT Staff portal */}
      <Route
        path="/it-staff"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={STAFF_ROLES}><StaffDashboard /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-staff/tickets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={STAFF_ROLES}><AssignedTicketsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-staff/tickets/:id"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={STAFF_ROLES}><TicketDetailPage basePath="/it-staff" /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-staff/assets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={STAFF_ROLES}><AssetLookupPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-staff/gadgets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={STAFF_ROLES}><GadgetFulfillmentPage /></RoleBasedRoute></ProtectedRoute>}
      />

      {/* IT Manager portal */}
      <Route
        path="/it-manager"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><ManagerDashboard /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/tickets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><AllTicketsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/tickets/:id"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><TicketDetailPage basePath="/it-manager" /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/workload"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><StaffWorkloadPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/gadgets"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><GadgetApprovalsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/gadgets/fulfillment"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><GadgetFulfillmentPage /></RoleBasedRoute></ProtectedRoute>}
      />

      {/* Manager / Company Admin shared tools */}
      <Route
        path="/it-manager/sla"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><SlaSettingsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/reports"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><ReportsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/it-manager/audit"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={MANAGER_ROLES}><AuditLogPage /></RoleBasedRoute></ProtectedRoute>}
      />

      {/* Company Admin */}
      <Route
        path="/admin/users"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={ADMIN_ROLES}><UsersPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/admin/organization"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={ADMIN_ROLES}><OrganizationPage /></RoleBasedRoute></ProtectedRoute>}
      />

      {/* Super Admin */}
      <Route
        path="/super-admin"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={SUPER_ADMIN_ROLES}><SuperAdminDashboard /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/super-admin/tenants"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={SUPER_ADMIN_ROLES}><TenantsPage /></RoleBasedRoute></ProtectedRoute>}
      />
      <Route
        path="/super-admin/health"
        element={<ProtectedRoute><RoleBasedRoute allowedRoles={SUPER_ADMIN_ROLES}><SystemHealthPage /></RoleBasedRoute></ProtectedRoute>}
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
