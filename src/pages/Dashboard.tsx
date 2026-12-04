import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  DollarSign, 
  Plus, 
  Clock, 
  HelpCircle, 
  CheckCircle,
  Activity,
  ArrowRight,
  AlertTriangle,
  Bell,
  ShieldAlert
} from 'lucide-react';
import { User, UserRole } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface DashboardProps {
  user: User;
  setActiveTab: (tab: string) => void;
}

export default function Dashboard({ user, setActiveTab }: DashboardProps) {
  const { formatCurrency } = useCurrency();
  const [stats, setStats] = useState({
    employeesCount: 0,
    attendanceToday: 0,
    attendanceRate: 100,
    pendingLeaves: 0,
    disbursedBudget: 0,
    draftPayrollCount: 0
  });
  const [activities, setActivities] = useState<any[]>([]);
  const [taxLiabilities, setTaxLiabilities] = useState({
    tds: 0,
    pf: 0,
    esi: 0,
    pt: 0,
    tdsDays: 0,
    pfEsiDays: 0,
    ptDays: 0
  });
  const [showNotifications, setShowNotifications] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        // Fetch employees
        const empRes = await fetch(`/api/employees?limit=100`);
        const empData = await empRes.json();
        const activeEmps = empData.data || [];
        
        // Fetch leaves
        const leaveRes = await fetch(`/api/leaves`);
        const leaves = await leaveRes.json();
        const pendingLeaves = leaves.filter((l: any) => l.status === 'Pending').length;

        // Fetch payroll
        const payRes = await fetch(`/api/payroll`);
        const payrollRuns = await payRes.json();
        const paidRuns = payrollRuns.filter((p: any) => p.status === 'Paid');
        const draftRuns = payrollRuns.filter((p: any) => p.status === 'Draft');
        const totalBudget = paidRuns.reduce((sum: number, run: any) => sum + run.netSalary, 0);

        // Fetch attendance for today
        const todayStr = new Date().toISOString().split('T')[0];
        const attRes = await fetch(`/api/attendance?date=${todayStr}`);
        const attData = await attRes.json();
        const checkedInToday = attData.filter((a: any) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day').length;
        const rate = activeEmps.length > 0 ? Math.round((checkedInToday / activeEmps.length) * 100) : 100;

        // Fetch activities/audit logs
        const auditRes = await fetch(`/api/reports/audit`);
        const auditLogs = await auditRes.json();

        setStats({
          employeesCount: activeEmps.length,
          attendanceToday: checkedInToday,
          attendanceRate: rate,
          pendingLeaves,
          disbursedBudget: totalBudget,
          draftPayrollCount: draftRuns.length
        });

        // Compute dynamic tax liabilities based on current active employee salary structures
        let totalPf = 0;
        let totalEsi = 0;
        let totalProfTax = 0;
        let totalIncomeTax = 0;

        activeEmps.forEach((emp: any) => {
          if (emp.salaryStructure) {
            totalPf += emp.salaryStructure.pf || 0;
            totalEsi += emp.salaryStructure.esi || 0;
            totalProfTax += emp.salaryStructure.profTax || 0;
            totalIncomeTax += emp.salaryStructure.incomeTax || 0;
          }
        });

        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth();

        const getDaysRemaining = (dueDate: Date) => {
          const diffTime = dueDate.getTime() - today.getTime();
          return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        };

        const nextMonthYear = currentMonth === 11 ? currentYear + 1 : currentYear;
        const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;

        const tdsDueDate = new Date(nextMonthYear, nextMonth, 7);
        const pfEsiDueDate = new Date(nextMonthYear, nextMonth, 15);
        const ptDueDate = new Date(nextMonthYear, nextMonth, 20);

        setTaxLiabilities({
          tds: totalIncomeTax,
          pf: totalPf,
          esi: totalEsi,
          pt: totalProfTax,
          tdsDays: getDaysRemaining(tdsDueDate),
          pfEsiDays: getDaysRemaining(pfEsiDueDate),
          ptDays: getDaysRemaining(ptDueDate)
        });

        setActivities(auditLogs.slice(0, 5));
      } catch (e) {
        console.error("Error fetching dashboard counters:", e);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 md:p-8 shadow-xl">
        <div className="space-y-1.5">
          <p className="text-xs text-indigo-300 font-mono tracking-wider font-semibold uppercase">ADMIN MANAGEMENT OVERVIEW</p>
          <h2 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight">
            Welcome back, {user.name}!
          </h2>
          <p className="text-xs text-slate-300 max-w-lg">
            Your corporate tenant is active. You have full oversight of salaries, biometric daily check-ins, and tax audit compliance.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="text-[11px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-3.5 py-1.5 rounded-xl font-mono">
            Role: {user.role}
          </span>
        </div>
      </div>

      {/* Statutory Tax Deadlines Warnings Block */}
      {showNotifications && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 space-y-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 animate-pulse">
                <Bell size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Statutory Compliance Warning Ledger</h4>
                <p className="text-xs text-slate-600 mt-0.5">Critical tax deposit deadlines approaching for the current active payroll cycles.</p>
              </div>
            </div>
            <button 
              id="dismiss-deadlines-btn"
              onClick={() => setShowNotifications(false)}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold underline px-2 py-1"
            >
              Dismiss Alerts
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5 pt-1">
            
            {/* TDS Alert */}
            <div className="bg-white rounded-2xl border border-amber-200/60 p-4 space-y-2.5 shadow-sm">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono bg-red-50 text-red-700 px-2 py-0.5 rounded-md font-bold uppercase">
                  TDS / INCOME TAX
                </span>
                <span className={`text-[10px] font-semibold font-mono ${taxLiabilities.tdsDays <= 10 ? 'text-rose-600 font-bold' : 'text-slate-500'}`}>
                  Due in {taxLiabilities.tdsDays} days
                </span>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Withholding Tax Liability</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">{formatCurrency(taxLiabilities.tds)}</p>
              </div>
              <div className="flex gap-2 items-center text-[10px] text-slate-500">
                <AlertTriangle size={12} className="text-amber-500 shrink-0" />
                <span>Due by the 7th of next month. Late payments incur 1.5% interest/mo.</span>
              </div>
            </div>

            {/* PF / ESI Alert */}
            <div className="bg-white rounded-2xl border border-amber-200/60 p-4 space-y-2.5 shadow-sm">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md font-bold uppercase">
                  PF & ESI DEPOSIT
                </span>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Due in {taxLiabilities.pfEsiDays} days
                </span>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Social Security Funds</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">{formatCurrency(taxLiabilities.pf + taxLiabilities.esi)}</p>
              </div>
              <div className="flex gap-2 items-center text-[10px] text-slate-500">
                <AlertTriangle size={12} className="text-amber-500 shrink-0" />
                <span>PF: {formatCurrency(taxLiabilities.pf)} | ESI: {formatCurrency(taxLiabilities.esi)} due on the 15th.</span>
              </div>
            </div>

            {/* Professional Tax Alert */}
            <div className="bg-white rounded-2xl border border-amber-200/60 p-4 space-y-2.5 shadow-sm">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono bg-slate-50 text-slate-700 px-2 py-0.5 rounded-md font-bold uppercase">
                  PROFESSIONAL TAX
                </span>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Due in {taxLiabilities.ptDays} days
                </span>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">State PT Liability</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">{formatCurrency(taxLiabilities.pt)}</p>
              </div>
              <div className="flex gap-2 items-center text-[10px] text-slate-500">
                <AlertTriangle size={12} className="text-amber-500 shrink-0" />
                <span>State level employment tax deposits are due on the 20th.</span>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Counters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Active Employees */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active Employees</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-1">{stats.employeesCount}</h3>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><Users size={20} /></div>
          </div>
          <p className="text-[10px] text-indigo-600 font-semibold mt-4 cursor-pointer hover:underline flex items-center gap-1" onClick={() => setActiveTab('employees')}>
            <span>View directory</span>
            <ArrowRight size={10} />
          </p>
        </div>

        {/* Today's Attendance */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Today's Attendance</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-1">{stats.attendanceToday}</h3>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><Calendar size={20} /></div>
          </div>
          <p className="text-[10px] text-slate-400 mt-4 font-mono font-medium">
            Daily rate: <span className="font-bold text-emerald-600">{stats.attendanceRate}%</span> of active staff
          </p>
        </div>

        {/* Pending Leaves */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Pending Leaves</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-1">{stats.pendingLeaves}</h3>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600"><HelpCircle size={20} /></div>
          </div>
          <p className="text-[10px] text-amber-600 font-semibold mt-4 cursor-pointer hover:underline flex items-center gap-1" onClick={() => setActiveTab('leaves')}>
            <span>Review requests</span>
            <ArrowRight size={10} />
          </p>
        </div>

        {/* Total Disbursed Payroll */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Disbursed Payroll</p>
              <h3 className="text-3xl font-bold text-indigo-600 mt-1">{formatCurrency(stats.disbursedBudget)}</h3>
            </div>
            <div className="rounded-xl bg-purple-50 p-3 text-purple-600"><DollarSign size={20} /></div>
          </div>
          <p className="text-[10px] text-slate-400 mt-4 font-mono">
            Pending approvals: <span className="font-bold text-purple-600">{stats.draftPayrollCount} drafts</span>
          </p>
        </div>

      </div>

      {/* Dynamic Visual Dashboard Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Charts & Graphs Panel */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Enterprise Budget Analytics</h3>
              <p className="text-xs text-slate-400">Payroll distributions by Department (INR)</p>
            </div>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2.5 py-1 rounded-lg uppercase">FY 2026</span>
          </div>

          {/* Pure Visual SVG/CSS Department distribution bars */}
          <div className="space-y-4.5 py-2">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Engineering & Development</span>
                <span className="text-slate-900">{formatCurrency(950000)} / mo</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: '75%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Finance & Payroll Operations</span>
                <span className="text-slate-900">{formatCurrency(480000)} / mo</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: '45%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Sales & Strategic Marketing</span>
                <span className="text-slate-900">{formatCurrency(400000)} / mo</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: '38%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Human Resources & Recruitment</span>
                <span className="text-slate-900">{formatCurrency(500000)} / mo</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: '42%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick actions panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-4">Quick Executive Actions</h3>
            <div className="space-y-2.5">
              
              {user.role !== UserRole.PAYROLL_MANAGER && (
                <button 
                  id="dash-quick-add-emp"
                  onClick={() => setActiveTab('employees')}
                  className="w-full flex items-center gap-3 rounded-xl p-3 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 text-left transition-colors"
                >
                  <div className="rounded-lg bg-indigo-600 text-white p-2"><Plus size={16} /></div>
                  <div>
                    <p className="text-xs font-bold text-indigo-900">Add New Employee</p>
                    <p className="text-[10px] text-indigo-500">Establish standard payroll profile</p>
                  </div>
                </button>
              )}

              <button 
                id="dash-quick-attendance"
                onClick={() => setActiveTab('attendance')}
                className="w-full flex items-center gap-3 rounded-xl p-3 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 text-left transition-colors"
              >
                <div className="rounded-lg bg-emerald-600 text-white p-2"><Calendar size={16} /></div>
                <div>
                  <p className="text-xs font-bold text-emerald-900 font-sans">Biometric Attendance</p>
                  <p className="text-[10px] text-emerald-500">Log biometric CSV lists</p>
                </div>
              </button>

              {user.role !== UserRole.HR_ADMIN && (
                <button 
                  id="dash-quick-payroll"
                  onClick={() => setActiveTab('payroll')}
                  className="w-full flex items-center gap-3 rounded-xl p-3 bg-purple-50/50 hover:bg-purple-50 border border-purple-100 text-left transition-colors"
                >
                  <div className="rounded-lg bg-purple-600 text-white p-2"><DollarSign size={16} /></div>
                  <div>
                    <p className="text-xs font-bold text-purple-900">Process Payroll Runs</p>
                    <p className="text-[10px] text-purple-500">Calculate component breakdowns</p>
                  </div>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>SECURE SYSTEM ACTIVE</span>
            <span>v1.2</span>
          </div>
        </div>

      </div>

      {/* Recent Activities Section */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Recent Security Audit Logs</h3>
          </div>
          <button 
            onClick={() => setActiveTab('settings')} 
            className="text-xs font-bold text-indigo-600 hover:text-indigo-500"
          >
            Full audit log
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {activities.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No activities tracked in this session yet.</p>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">{act.userName}</span>
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono uppercase">{act.userRole}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{act.module}</span>: {act.details}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] text-slate-400 font-mono">
                    {new Date(act.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
