import React, { useState, useEffect } from 'react';
import { User, UserRole, PayrollRun } from './types';

// Importing Page Modules
import LandingPage from './pages/LandingPage';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import EmployeeManagement from './pages/EmployeeManagement';
import Attendance from './pages/Attendance';
import Leaves from './pages/Leaves';
import Payroll from './pages/Payroll';
import Payslips from './pages/Payslips';
import Reports from './pages/Reports';
import EmployeePortal from './pages/EmployeePortal';
import Settings from './pages/Settings';
import Auditing from './pages/Auditing';
import Layout from './components/Layout';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [activePayslip, setActivePayslip] = useState<PayrollRun | null>(null);
  const [loading, setLoading] = useState(true);

  // Load session from sessionStorage to survive simple refreshes
  useEffect(() => {
    const cachedUser = sessionStorage.getItem('sms_session_user');
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        setUser(parsed);
        // Default entry tab for non-Employee roles is 'dashboard', for Employees is 'employee-portal'
        if (parsed.role === UserRole.EMPLOYEE) {
          setActiveTab('employee-portal');
        } else {
          setActiveTab('dashboard');
        }
      } catch (e) {
        console.error("Session restoration error:", e);
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    sessionStorage.setItem('sms_session_user', JSON.stringify(loggedInUser));
    
    if (loggedInUser.role === UserRole.EMPLOYEE) {
      setActiveTab('employee-portal');
    } else {
      setActiveTab('dashboard');
    }
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('sms_session_user');
    setActivePayslip(null);
    setActiveTab('landing');
  };

  const handleSelectTab = (tab: string) => {
    setActivePayslip(null);
    setActiveTab(tab);
  };

  const handleViewPayslip = (run: PayrollRun) => {
    setActivePayslip(run);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  // Render Payslip receipt overlay first if active
  if (activePayslip) {
    return (
      <div className="min-h-screen bg-slate-50/50 p-6 md:p-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <Payslips 
            run={activePayslip} 
            onBack={() => setActivePayslip(null)} 
          />
        </div>
      </div>
    );
  }

  // Render Non-authenticated views
  if (!user) {
    if (activeTab === 'auth' || activeTab === 'register') {
      return (
        <Auth 
          initialMode={activeTab === 'register' ? 'register' : 'login'}
          onAuthSuccess={handleLoginSuccess}
          onBackToLanding={() => setActiveTab('landing')}
        />
      );
    }
    return (
      <LandingPage 
        onGetStarted={(mode) => setActiveTab(mode)}
      />
    );
  }

  // Render Authenticated views
  return (
    <Layout 
      user={user} 
      activeTab={activeTab} 
      setActiveTab={handleSelectTab}
      onLogout={handleLogout}
    >
      <div className="animate-in fade-in duration-300">
        {activeTab === 'dashboard' && (
          <Dashboard 
            user={user} 
            setActiveTab={handleSelectTab} 
          />
        )}
        {activeTab === 'employees' && <EmployeeManagement />}
        {activeTab === 'attendance' && <Attendance />}
        {activeTab === 'leaves' && <Leaves />}
        {activeTab === 'payroll' && (
          <Payroll 
            user={user}
            onViewPayslip={handleViewPayslip} 
            setActiveTab={handleSelectTab}
          />
        )}
        {activeTab === 'reports' && <Reports />}
        {activeTab === 'auditing' && <Auditing user={user} />}
        {activeTab === 'employee-portal' && (
          <EmployeePortal 
            user={user} 
            onViewPayslip={handleViewPayslip} 
          />
        )}
        {activeTab === 'settings' && <Settings user={user} />}
      </div>
    </Layout>
  );
}
