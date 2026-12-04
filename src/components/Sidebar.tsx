import React from 'react';
import { 
  Users, 
  Calendar, 
  DollarSign, 
  FileText, 
  Settings, 
  LogOut, 
  Briefcase, 
  TrendingUp, 
  Inbox, 
  Shield, 
  Activity,
  X
} from 'lucide-react';
import { User, UserRole } from '../types';

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  onLogout: () => void;
}

export default function Sidebar({ user, activeTab, setActiveTab, isOpen, setIsOpen, onLogout }: SidebarProps) {
  // Define navigation items based on User Role
  const getNavItems = () => {
    const role = user.role;

    if (role === UserRole.EMPLOYEE) {
      return [
        { id: 'portal-dashboard', label: 'My Dashboard', icon: TrendingUp },
        { id: 'portal-attendance', label: 'My Attendance', icon: Calendar },
        { id: 'portal-leaves', label: 'My Leaves', icon: Inbox },
        { id: 'portal-payslips', label: 'My Payslips', icon: FileText }
      ];
    }

    const items = [];

    // All management/administrative roles get access to the dashboard
    items.push({ id: 'dashboard', label: 'Dashboard', icon: TrendingUp });
    
    // Employees Management (Super Admin, HR Admin, Faculty Admin, Accountant)
    if (
      role === UserRole.SUPER_ADMIN || 
      role === UserRole.HR_ADMIN || 
      role === UserRole.FACULTY_ADMIN || 
      role === UserRole.ACCOUNTANT
    ) {
      items.push({ id: 'employees', label: 'Employees', icon: Users });
    }
    
    // Attendance & Leaves (Super Admin, HR, Faculty, Accountant, Payroll Manager)
    if (
      role === UserRole.SUPER_ADMIN || 
      role === UserRole.HR_ADMIN || 
      role === UserRole.FACULTY_ADMIN || 
      role === UserRole.ACCOUNTANT || 
      role === UserRole.PAYROLL_MANAGER
    ) {
      items.push({ id: 'attendance', label: 'Attendance', icon: Calendar });
      items.push({ id: 'leaves', label: 'Leave Requests', icon: Inbox });
    }
    
    // Payroll Engine (Super Admin, Payroll Manager, Accountant)
    if (
      role === UserRole.SUPER_ADMIN || 
      role === UserRole.PAYROLL_MANAGER || 
      role === UserRole.ACCOUNTANT
    ) {
      items.push({ id: 'payroll', label: 'Payroll Engine', icon: DollarSign });
    }
    
    // Auditing (Auditor, Accountant, Super Admin)
    if (
      role === UserRole.SUPER_ADMIN || 
      role === UserRole.AUDITOR || 
      role === UserRole.ACCOUNTANT
    ) {
      items.push({ id: 'auditing', label: 'Auditing Quality', icon: Shield });
    }

    // Reports (Everyone except basic employee has reports)
    items.push({ id: 'reports', label: 'Reports', icon: FileText });
    
    // Settings (Super Admin, Payroll Manager, Accountant)
    if (
      role === UserRole.SUPER_ADMIN || 
      role === UserRole.PAYROLL_MANAGER || 
      role === UserRole.ACCOUNTANT
    ) {
      items.push({ id: 'settings', label: 'Settings', icon: Settings });
    }

    return items;
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          id="sidebar-backdrop"
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-64 flex-col bg-slate-900 text-slate-100 transition-all duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Company Header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white shadow-lg shadow-indigo-600/30">
              SM
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-wide uppercase text-white leading-none">SalaryFlow</h1>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider">v1.2 Enterprise</span>
            </div>
          </div>
          <button 
            id="close-sidebar-btn"
            onClick={() => setIsOpen(false)} 
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-850 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Badge Info */}
        <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 font-semibold text-indigo-400 border border-slate-700 uppercase">
              {user.name.substring(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span className="truncate text-xs text-slate-400 font-mono font-medium">{user.role}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Nav Navigation */}
        <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-item-${item.id}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-150 ${
                  isActive 
                    ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/20' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <IconComponent size={18} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout Action footer */}
        <div className="p-4 border-t border-slate-850 bg-slate-950/20">
          <button
            id="sidebar-logout-btn"
            onClick={onLogout}
            className="flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-all duration-150"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
