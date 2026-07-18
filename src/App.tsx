import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { RoleBasedRoute } from '@/routes/RoleBasedRoute'

import { LoginPage } from '@/features/auth/LoginPage'

import { EmployeeDashboard } from '@/features/employee/EmployeeDashboard'
import { CreateTicketPage } from '@/features/employee/CreateTicketPage'
import { MyTicketsPage } from '@/features/employee/MyTicketsPage'
import { MyGadgetRequestsPage } from '@/features/employee/MyGadgetRequestsPage'

import { StaffDashboard } from '@/features/it-staff/StaffDashboard'
import { AssignedTicketsPage } from '@/features/it-staff/AssignedTicketsPage'
import { AssetLookupPage } from '@/features/it-staff/AssetLookupPage'

import { ManagerDashboard } from '@/features/it-manager/ManagerDashboard'
import { AllTicketsPage } from '@/features/it-manager/AllTicketsPage'
import { StaffWorkloadPage } from '@/features/it-manager/StaffWorkloadPage'
import { GadgetApprovalsPage } from '@/features/it-manager/GadgetApprovalsPage'

import { TicketDetailPage } from '@/features/ticket/TicketDetailPage'

const EMPLOYEE_ROLES = ['EMPLOYEE']
const STAFF_ROLES = ['IT_STAFF']
const MANAGER_ROLES = ['IT_MANAGER', 'COMPANY_ADMIN']

function RootRedirect() {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'EMPLOYEE') return <Navigate to="/employee" replace />
  if (user?.role === 'IT_STAFF') return <Navigate to="/it-staff" replace />
  return <Navigate to="/it-manager" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
