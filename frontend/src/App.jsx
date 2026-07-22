import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import Login from './pages/Login';
import VoucherDetails from './pages/VoucherDetails';

import EmployeeDashboard from './pages/employee/Dashboard';
import CreateVoucher from './pages/employee/CreateVoucher';
import EditVoucher from './pages/employee/EditVoucher';
import MyVouchers from './pages/employee/MyVouchers';

import DirectorDashboard from './pages/director/Dashboard';
import PendingApprovals from './pages/director/PendingApprovals';
import DirectorAllVouchers from './pages/director/AllVouchers';

import AccountsDashboard from './pages/accounts/Dashboard';
import AccountsAllVouchers from './pages/accounts/AllVouchers';

const DASHBOARD_BY_ROLE = {
  employee: '/employee/dashboard',
  director: '/director/dashboard',
  accounts: '/accounts/dashboard',
};

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={DASHBOARD_BY_ROLE[user.role]} replace />;
}

function Layout({ children }) {
  return (
    <>
      <Navbar />
      <main className="app-content">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<HomeRedirect />} />

          {/* Employee */}
          <Route path="/employee/dashboard" element={
            <ProtectedRoute roles={['employee']}><Layout><EmployeeDashboard /></Layout></ProtectedRoute>
          } />
          <Route path="/employee/create" element={
            <ProtectedRoute roles={['employee']}><Layout><CreateVoucher /></Layout></ProtectedRoute>
          } />
          <Route path="/employee/vouchers" element={
            <ProtectedRoute roles={['employee']}><Layout><MyVouchers /></Layout></ProtectedRoute>
          } />
          <Route path="/employee/vouchers/:id/edit" element={
            <ProtectedRoute roles={['employee']}><Layout><EditVoucher /></Layout></ProtectedRoute>
          } />
          <Route path="/employee/vouchers/:id" element={
            <ProtectedRoute roles={['employee']}><Layout><VoucherDetails /></Layout></ProtectedRoute>
          } />

          {/* Director */}
          <Route path="/director/dashboard" element={
            <ProtectedRoute roles={['director']}><Layout><DirectorDashboard /></Layout></ProtectedRoute>
          } />
          <Route path="/director/pending" element={
            <ProtectedRoute roles={['director']}><Layout><PendingApprovals /></Layout></ProtectedRoute>
          } />
          <Route path="/director/vouchers" element={
            <ProtectedRoute roles={['director']}><Layout><DirectorAllVouchers /></Layout></ProtectedRoute>
          } />
          <Route path="/director/vouchers/:id" element={
            <ProtectedRoute roles={['director']}><Layout><VoucherDetails /></Layout></ProtectedRoute>
          } />

          {/* Accounts */}
          <Route path="/accounts/dashboard" element={
            <ProtectedRoute roles={['accounts']}><Layout><AccountsDashboard /></Layout></ProtectedRoute>
          } />
          <Route path="/accounts/vouchers" element={
            <ProtectedRoute roles={['accounts']}><Layout><AccountsAllVouchers /></Layout></ProtectedRoute>
          } />
          <Route path="/accounts/vouchers/:id" element={
            <ProtectedRoute roles={['accounts']}><Layout><VoucherDetails /></Layout></ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
