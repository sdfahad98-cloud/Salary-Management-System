import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  FileText, 
  Inbox, 
  Send, 
  CheckCircle, 
  AlertCircle,
  HelpCircle,
  Timer,
  ChevronRight
} from 'lucide-react';
import { User, LeaveType, PayrollRun } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface EmployeePortalProps {
  user: User;
  onViewPayslip: (run: PayrollRun) => void;
}

export default function EmployeePortal({ user, onViewPayslip }: EmployeePortalProps) {
  const { formatCurrency } = useCurrency();
  const [profile, setProfile] = useState<any>(null);
  const [balances, setBalances] = useState<any>(null);
  
  // Attendance clock state
  const [clockedIn, setClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<string | null>(null);
  const [clockOutTime, setClockOutTime] = useState<string | null>(null);

  // Leave Form State
  const [leaveType, setLeaveType] = useState<LeaveType>('Annual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  
  // History collections
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
  const [leaveHistory, setLeaveHistory] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<PayrollRun[]>([]);

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEmployeeProfile();
  }, []);

  const fetchEmployeeProfile = async () => {
    if (!user.employeeProfileId) return;
    try {
      // Profile and Leave balances
      const profileRes = await fetch(`/api/employees/${user.employeeProfileId}`);
      const profileData = await profileRes.json();
      setProfile(profileData.employee);
      setBalances(profileData.leaveBalance);

      // Payslips history
      const payRes = await fetch(`/api/payroll`);
      const payData = await payRes.json();
      const myPayslips = payData.filter((p: any) => p.employeeId === user.employeeProfileId);
      setPayslips(myPayslips);

      // Leaves history
      const leaveRes = await fetch(`/api/leaves`);
      const leaveData = await leaveRes.json();
      const myLeaves = leaveData.filter((l: any) => l.employeeId === user.employeeProfileId);
      setLeaveHistory(myLeaves);

      // Clock attendance log for current month
      const todayStr = new Date().toISOString().split('T')[0];
      const attRes = await fetch(`/api/attendance?date=${todayStr}`);
      const attData = await attRes.json();
      const myTodayRecord = attData.find((a: any) => a.employeeId === user.employeeProfileId);
      
      if (myTodayRecord) {
        if (myTodayRecord.clockIn) {
          setClockedIn(true);
          setClockInTime(myTodayRecord.clockIn);
        }
        if (myTodayRecord.clockOut) {
          setClockOutTime(myTodayRecord.clockOut);
        }
      }
    } catch (e) {
      console.error("Failed to load employee details:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleClockAction = async (type: 'in' | 'out') => {
    setError(null);
    setSuccess(null);
    if (!user.employeeProfileId) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toTimeString().split(' ')[0].substring(0, 5); // HH:MM

    try {
      const res = await fetch('/api/attendance/clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: user.employeeProfileId,
          date: todayStr,
          time: nowTime,
          type
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (type === 'in') {
        setClockedIn(true);
        setClockInTime(nowTime);
        setSuccess(`Successfully clocked in at ${nowTime}. Stay productive!`);
      } else {
        setClockOutTime(nowTime);
        setSuccess(`Successfully clocked out at ${nowTime}. Great work today!`);
      }
      fetchEmployeeProfile();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRequestLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!startDate || !endDate || !reason) {
      setError("Please complete all fields of the leave form.");
      return;
    }

    try {
      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: user.employeeProfileId,
          leaveType,
          startDate,
          endDate,
          reason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`Leave request for ${data.totalDays} days filed successfully and routed for HR review.`);
      setStartDate('');
      setEndDate('');
      setReason('');
      fetchEmployeeProfile();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-350">
      
      {/* Portal Greeting Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1.5">
          <p className="text-[10px] text-indigo-400 font-mono tracking-wider font-semibold uppercase">EMPLOYEE SELF-SERVICE PORTAL</p>
          <h2 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight">
            Hello, {profile.firstName}!
          </h2>
          <p className="text-xs text-slate-300">
            {profile.designation} • {profile.department} (Employee ID: {profile.employeeId})
          </p>
        </div>

        {/* Live Clock Check-in Trigger */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-6 shadow-md w-full md:w-auto">
          <div className="space-y-0.5">
            <span className="text-[9px] text-slate-400 font-mono uppercase tracking-wider">DAILY SHIFT RECORDER</span>
            <p className="text-xs font-bold text-slate-100 mt-1">
              {clockedIn ? `Clocked in: ${clockInTime}` : 'Shift Logged: None'}
            </p>
            {clockOutTime && <p className="text-[10px] text-emerald-400 font-mono">Clocked out: {clockOutTime}</p>}
          </div>
          <div className="flex gap-2">
            {!clockedIn ? (
              <button
                id="clock-in-btn"
                onClick={() => handleClockAction('in')}
                className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md active:scale-[0.98]"
              >
                <Timer size={14} />
                <span>Clock In</span>
              </button>
            ) : (
              <button
                id="clock-out-btn"
                disabled={!!clockOutTime}
                onClick={() => handleClockAction('out')}
                className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md active:scale-[0.98]"
              >
                <Clock size={14} />
                <span>Clock Out</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success/Error Banners */}
      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
          <CheckCircle size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex gap-3 rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-xs font-semibold text-rose-800 animate-in fade-in">
          <AlertCircle size={15} className="text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Leave Balance Overview cards */}
      <div className="space-y-4">
        <h3 className="font-display font-bold text-slate-900 text-xs">My Statutory Leave Balances</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Annual Paid Leaves</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{balances?.Annual || 15} Days</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Sick Leaves</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{balances?.Sick || 10} Days</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Casual Leaves</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{balances?.Casual || 8} Days</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm bg-gradient-to-br from-indigo-50/50 to-white">
            <span className="text-[10px] text-indigo-500 font-bold tracking-wider uppercase">Approved Take-Home Rate</span>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{formatCurrency(profile.salaryStructure.basic)}</p>
          </div>
        </div>
      </div>

      {/* Columns: Request Leave, Leave History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Request Leave Form Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
          <h3 className="font-display font-bold text-slate-900 text-xs">File Leave Application</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Your balance will automatically update on admin approval.</p>

          <form onSubmit={handleRequestLeave} className="space-y-4 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Leave Type Category</label>
              <select
                id="portal-leave-type-select"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as any)}
                className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2 px-3.5 text-xs text-slate-600 outline-none focus:bg-white"
              >
                <option value="Annual">Annual Vacation Leave</option>
                <option value="Sick">Sick / Medical Leave</option>
                <option value="Casual">Casual Personal Absence</option>
                <option value="Maternity/Paternity">Maternity/Paternity Leave</option>
                <option value="Unpaid">Unpaid Personal Sabbatical</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Start Date</label>
                <input
                  id="portal-leave-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2 px-3.5 text-xs outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">End Date</label>
                <input
                  id="portal-leave-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2 px-3.5 text-xs outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Absence Justification Reason</label>
              <textarea
                id="portal-leave-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Brief reason for your manager..."
                className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs outline-none focus:bg-white"
                required
              />
            </div>

            <button
              id="portal-leave-submit-btn"
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2.5 shadow-md shadow-indigo-600/10"
            >
              <Send size={14} />
              <span>Submit Leave Request</span>
            </button>
          </form>
        </div>

        {/* Leave application history panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
          <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2">Absence Request History</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[9px] font-bold text-slate-400 uppercase">
                  <th className="py-2.5 px-4">Period Dates</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Days</th>
                  <th className="py-2.5 px-4">Review Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaveHistory.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">No leaves applied for in this session.</td>
                  </tr>
                ) : (
                  leaveHistory.map((lh) => (
                    <tr key={lh.id} className="hover:bg-slate-50/20">
                      <td className="py-3 px-4 font-mono text-slate-500">{lh.startDate} to {lh.endDate}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{lh.leaveType}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">{lh.totalDays} Days</td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-0.5 text-[9px] font-bold rounded-full ${
                          lh.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' :
                          lh.status === 'Pending' ? 'bg-amber-50 text-amber-600' :
                          'bg-rose-50 text-rose-600'
                        }`}>
                          {lh.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Historical Payslips Table */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
        <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2">My Disbursed Payslip Records</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                <th className="py-3 px-6">Transaction ID</th>
                <th className="py-3 px-6">Period Run</th>
                <th className="py-3 px-6">Absence Deductions (LOP)</th>
                <th className="py-3 px-6">Take-Home Amount</th>
                <th className="py-3 px-6">Security Key Log</th>
                <th className="py-3 px-6 text-right font-semibold">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payslips.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No paycheck registers compiled yet. Speak to HR or Payroll Managers.
                  </td>
                </tr>
              ) : (
                payslips.map((ps) => (
                  <tr key={ps.id} className="hover:bg-slate-50/20">
                    <td className="py-3.5 px-6 font-mono font-semibold text-slate-600">{ps.id}</td>
                    <td className="py-3.5 px-6 font-semibold text-slate-700">Month {ps.month} - {ps.year}</td>
                    <td className="py-3.5 px-6 font-mono text-rose-500">-{formatCurrency(ps.deductions.lopDeduction)}</td>
                    <td className="py-3.5 px-6 font-mono font-bold text-slate-800">{formatCurrency(ps.netSalary)}</td>
                    <td className="py-3.5 px-6 font-mono text-[9px] text-slate-400 truncate max-w-[150px]">{ps.digitalSignature}</td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        id={`portal-view-slip-${ps.id}`}
                        onClick={() => onViewPayslip(ps)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-500 bg-indigo-50 hover:bg-indigo-100 py-1.5 px-3.5 rounded-xl"
                      >
                        <span>View Verified Slip</span>
                        <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
