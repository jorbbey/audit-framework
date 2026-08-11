import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login            from './pages/Login'
import Signup           from './pages/Signup'
import SystemSimulation from './pages/SystemSimulation'
import Dashboard        from './pages/Dashboard'
import ApprovalPage from './pages/ApprovalPage'
import ParticipantManager from './pages/ParticipantManager'
import EvaluationReport from './pages/EvaluationReport'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user)   return <Navigate to="/" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/" element={
        user
          ? <Navigate to={user.role === 'regular_user' ? '/system' : '/dashboard'} replace />
          : <Login />
      } />
      <Route path="/signup" element={<Signup />} />
      <Route path="/system" element={
        <ProtectedRoute roles={['regular_user']}>
          <SystemSimulation />
        </ProtectedRoute>
      } />
      <Route path="/dashboard" element={
        <ProtectedRoute roles={['audit_officer', 'senior_approver']}>
          <Dashboard />
        </ProtectedRoute>
      } />
      <Route path="/approvals" element={
        <ProtectedRoute roles={['senior_approver']}>
          <ApprovalPage />
        </ProtectedRoute>
      } />
      <Route path="/participants" element={
        <ProtectedRoute roles={['audit_officer']}>
          <ParticipantManager />
        </ProtectedRoute>
      } />
      <Route path="/report" element={
        <ProtectedRoute roles={['audit_officer', 'senior_approver']}>
          <EvaluationReport />
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}