import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  AlertCircle, 
  MessageSquare, 
  UserCheck, 
  TrendingUp, 
  FileCheck,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Search,
  Filter
} from 'lucide-react';
import { PayrollRun, User } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface AuditingProps {
  user: User;
}

export default function Auditing({ user }: AuditingProps) {
  const { formatCurrency } = useCurrency();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NA' | 'Passed' | 'Failed'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Comment input state for the "Failed" trigger
  const [activeComments, setActiveComments] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPayrollRuns();
  }, [selectedMonth, selectedYear]);

  const fetchPayrollRuns = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/payroll?month=${selectedMonth}&year=${selectedYear}`);
      const data = await res.json();
      setRuns(data);
      
      // Seed comment states with existing comments
      const comments: Record<string, string> = {};
      data.forEach((r: PayrollRun) => {
        if (r.auditComment) {
          comments[r.id] = r.auditComment;
        }
      });
      setActiveComments(comments);
    } catch (e) {
      console.error("Failed to load payroll runs for audit:", e);
      setError("Failed to fetch payroll runs from the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleAuditDecision = async (id: string, decision: 'NA' | 'Passed' | 'Failed', commentText?: string) => {
    setSavingId(id);
    setError(null);
    setSuccess(null);
    const finalComment = commentText !== undefined ? commentText : (activeComments[id] || '');
    
    try {
      const res = await fetch(`/api/payroll/${id}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auditStatus: decision,
          auditComment: finalComment,
          auditorName: user.name
        })
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      // Update local state
      setRuns(prev => prev.map(r => r.id === id ? {
        ...r, 
        auditStatus: decision, 
        auditComment: finalComment,
        auditorName: user.name,
        auditedAt: new Date().toISOString()
      } : r));

      setSuccess(`Audit status updated for employee record.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update audit decision.");
    } finally {
      setSavingId(null);
    }
  };

  const handleCommentChange = (id: string, text: string) => {
    setActiveComments(prev => ({ ...prev, [id]: text }));
  };

  // Filter runs
  const filteredRuns = runs.filter(r => {
    // Matches search query
    const matchSearch = r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        r.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        r.department.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Matches status filter
    const currentStatus = r.auditStatus || 'NA';
    const matchStatus = statusFilter === 'ALL' || currentStatus === statusFilter;

    return matchSearch && matchStatus;
  });

  // Aggregate stats
  const totalDraftCount = runs.length;
  const passedCount = runs.filter(r => r.auditStatus === 'Passed').length;
  const failedCount = runs.filter(r => r.auditStatus === 'Failed').length;
  const pendingCount = runs.filter(r => !r.auditStatus || r.auditStatus === 'NA').length;

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div>
          <span className="text-[10px] text-indigo-600 font-bold tracking-wider font-mono uppercase bg-indigo-50 px-2.5 py-1 rounded-full">AUDITING & COMPLIANCE MODULE</span>
          <h2 className="font-display text-xl font-extrabold text-slate-900 mt-2 font-sans">Quality Assurance & Audit Ledger</h2>
          <p className="text-xs text-slate-400 mt-1">Review payroll runs, verify calculations, and flag discrepancies for accountant corrections.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-150 rounded-xl px-3 py-1.5 text-xs text-slate-600">
            <span className="font-semibold">Period:</span>
            <select 
              id="audit-month-select"
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
            >
              {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                <option key={m} value={m}>Month {m}</option>
              ))}
            </select>
            <select 
              id="audit-year-select"
              value={selectedYear} 
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
            >
              {[2025, 2026, 2027].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Audit Stats Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center">
            <TrendingUp size={18} />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Total Draft Runs</span>
            <p className="text-xl font-bold text-slate-800 mt-0.5">{totalDraftCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Passed / Verified</span>
            <p className="text-xl font-bold text-emerald-600 mt-0.5">{passedCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 bg-rose-50 text-rose-500 rounded-xl flex items-center justify-center">
            <XCircle size={18} />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Errors Identified</span>
            <p className="text-xl font-bold text-rose-600 mt-0.5">{failedCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center gap-4 bg-gradient-to-br from-amber-50/20 to-white">
          <div className="h-10 w-10 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center">
            <HelpCircle size={18} />
          </div>
          <div>
            <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider block">Pending Review</span>
            <p className="text-xl font-bold text-amber-600 mt-0.5">{pendingCount}</p>
          </div>
        </div>
      </div>

      {/* Flowchart Diagram Banner - Highly Professional */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-indigo-600/35 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h4 className="text-xs font-bold font-display text-white">WPMS Fig. 7 Compliant Auditing Flow</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Auditors have read-only audit oversight. Failed items flag accountants to make corrections and re-submit.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
          <span className="text-indigo-400">Payroll Run Drafted</span>
          <ArrowRight size={10} className="text-slate-500" />
          <span className="text-amber-400">Auditor Reviews</span>
          <ArrowRight size={10} className="text-slate-500" />
          <span className="text-rose-400">✗ Failed: Retained/Edit</span>
          <span className="text-slate-600 font-sans px-1">or</span>
          <span className="text-emerald-400">✓ Passed: Safe to Disburse</span>
        </div>
      </div>

      {/* Filters & Search Control */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-3 h-3.5 w-3.5 text-slate-400" />
          <input
            id="audit-search-input"
            type="text"
            placeholder="Search employee or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-150 bg-slate-50/50 py-2 pl-9 pr-4 text-xs focus:bg-white outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
          <button
            id="filter-btn-all"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              statusFilter === 'ALL' 
                ? 'bg-slate-900 border-slate-900 text-white shadow-sm' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Runs
          </button>
          <button
            id="filter-btn-na"
            onClick={() => setStatusFilter('NA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              statusFilter === 'NA' 
                ? 'bg-amber-500 border-amber-500 text-white shadow-sm' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Pending Audit ({pendingCount})
          </button>
          <button
            id="filter-btn-passed"
            onClick={() => setStatusFilter('Passed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              statusFilter === 'Passed' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Passed ({passedCount})
          </button>
          <button
            id="filter-btn-failed"
            onClick={() => setStatusFilter('Failed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              statusFilter === 'Failed' 
                ? 'bg-rose-600 border-rose-600 text-white shadow-sm' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Failed / Flagged ({failedCount})
          </button>
        </div>
      </div>

      {/* Success/Error Alerts */}
      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800 animate-in fade-in duration-200">
          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex gap-3 rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-xs font-semibold text-rose-800 animate-in fade-in duration-200">
          <AlertCircle size={15} className="text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Matrix Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-150 bg-slate-50/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="py-3 px-6">Employee ID & Details</th>
                <th className="py-3 px-6">Earning Breakdown</th>
                <th className="py-3 px-6">Deduction Breakdown</th>
                <th className="py-3 px-6">Net Take-Home</th>
                <th className="py-3 px-6 text-center">Audit Decision (Fig. 8 Selector)</th>
                <th className="py-3 px-6 min-w-[200px]">Audit Comments & Discrepancies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
                      <span className="font-semibold text-xs mt-2">Loading payroll runs for quality auditing...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRuns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-semibold">
                    No matching draft payroll runs registered in Month {selectedMonth} - {selectedYear}.
                  </td>
                </tr>
              ) : (
                filteredRuns.map((run) => {
                  const currentStatus = run.auditStatus || 'NA';
                  return (
                    <tr key={run.id} className="hover:bg-slate-50/20 transition-all">
                      {/* Details Column */}
                      <td className="py-4 px-6 valign-top">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-800">{run.employeeName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{run.employeeCode} • {run.designation}</p>
                          <span className="inline-block text-[9px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded mt-1">{run.department}</span>
                          {run.status === 'Paid' && (
                            <span className="inline-block text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-100 font-semibold px-2 py-0.5 rounded ml-1">Disbursed (Finalized)</span>
                          )}
                        </div>
                      </td>

                      {/* Earnings breakdown */}
                      <td className="py-4 px-6 font-mono text-[11px] space-y-0.5 text-slate-600">
                        <p>Basic: {formatCurrency(run.earnings.basic)}</p>
                        <p>Allowances: {formatCurrency(run.earnings.hra + run.earnings.da + (run.earnings.ta || 0) + (run.earnings.specialAllowance || 0) + run.earnings.bonus + (run.earnings.incentives || 0))}</p>
                        <p className="font-bold text-slate-800 border-t border-slate-100 pt-0.5 mt-0.5">Total: {formatCurrency(run.earnings.totalEarnings)}</p>
                      </td>

                      {/* Deductions breakdown */}
                      <td className="py-4 px-6 font-mono text-[11px] space-y-0.5 text-slate-600">
                        <p>Provident Fund: {formatCurrency(run.deductions.pf)}</p>
                        <p>Taxes, ESI & Loans: {formatCurrency((run.deductions.incomeTax || 0) + (run.deductions.esi || 0) + (run.deductions.profTax || 0) + (run.deductions.loan || 0) + (run.deductions.other || 0))}</p>
                        {run.lopDays > 0 && <p className="text-rose-500">LOP ({run.lopDays}d): {formatCurrency(run.deductions.lopDeduction)}</p>}
                        <p className="font-bold text-slate-800 border-t border-slate-100 pt-0.5 mt-0.5">Total: {formatCurrency(run.deductions.totalDeductions)}</p>
                      </td>

                      {/* Net Salary */}
                      <td className="py-4 px-6 valign-middle">
                        <span className="font-mono font-bold text-slate-800 text-sm bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100">
                          {formatCurrency(run.netSalary)}
                        </span>
                      </td>

                      {/* Check / Cross Buttons Selector (Matching Figure 8) */}
                      <td className="py-4 px-6 text-center">
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                          {/* NA Button */}
                          <button
                            id={`audit-na-${run.id}`}
                            onClick={() => handleAuditDecision(run.id, 'NA')}
                            disabled={savingId === run.id || run.status === 'Paid'}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                              currentStatus === 'NA'
                                ? 'bg-amber-400 text-slate-900 shadow-sm'
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                            title="Pending Audit / NA"
                          >
                            N/A
                          </button>
                          
                          {/* Passed Button Checkmark */}
                          <button
                            id={`audit-pass-${run.id}`}
                            onClick={() => handleAuditDecision(run.id, 'Passed')}
                            disabled={savingId === run.id || run.status === 'Paid'}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                              currentStatus === 'Passed'
                                ? 'bg-emerald-500 text-white shadow-sm'
                                : 'text-slate-400 hover:text-emerald-500'
                            }`}
                            title="Mark as Audited & Verified"
                          >
                            ✓
                          </button>

                          {/* Failed Button Cross */}
                          <button
                            id={`audit-fail-${run.id}`}
                            onClick={() => handleAuditDecision(run.id, 'Failed')}
                            disabled={savingId === run.id || run.status === 'Paid'}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                              currentStatus === 'Failed'
                                ? 'bg-rose-500 text-white shadow-sm'
                                : 'text-slate-400 hover:text-rose-500'
                            }`}
                            title="Mark as Failed / Contains Errors"
                          >
                            ✗
                          </button>
                        </div>
                      </td>

                      {/* Audit Comment Box (Fig. 7 Auditor Note) */}
                      <td className="py-4 px-6 text-left">
                        {currentStatus === 'Failed' ? (
                          <div className="space-y-2">
                            <div className="relative">
                              <textarea
                                id={`comment-area-${run.id}`}
                                rows={2}
                                value={activeComments[run.id] || ''}
                                onChange={(e) => handleCommentChange(run.id, e.target.value)}
                                placeholder="State the error details (e.g. basic salary incorrect)..."
                                className="w-full rounded-xl border border-rose-200 bg-rose-50/20 p-2 text-xs outline-none focus:bg-white focus:border-indigo-500 transition-colors"
                              />
                            </div>
                            <button
                              id={`save-comment-btn-${run.id}`}
                              onClick={() => handleAuditDecision(run.id, 'Failed', activeComments[run.id])}
                              disabled={savingId === run.id || run.status === 'Paid'}
                              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                            >
                              <MessageSquare size={10} />
                              <span>Update Note</span>
                            </button>
                          </div>
                        ) : currentStatus === 'Passed' ? (
                          <div className="text-slate-400 text-[10px] flex items-center gap-1.5">
                            <CheckCircle2 size={13} className="text-emerald-500" />
                            <span>Verified by {run.auditorName || 'Marcus Vance'}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px] italic">No discrepancy flags registered yet.</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
