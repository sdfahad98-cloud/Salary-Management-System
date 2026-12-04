import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  ChevronRight, 
  CheckCircle, 
  AlertCircle, 
  Calculator, 
  Plus, 
  FileSpreadsheet, 
  Lock,
  RefreshCw,
  QrCode,
  Edit,
  X,
  Save,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { Employee, PayrollRun, User } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface PayrollProps {
  user: User;
  onViewPayslip: (run: PayrollRun) => void;
  setActiveTab: (tab: string) => void;
}

export default function Payroll({ user, onViewPayslip, setActiveTab }: PayrollProps) {
  const { formatCurrency, currency, currencySymbol } = useCurrency();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [month, setMonth] = useState('6'); // Default June
  const [year, setYear] = useState('2026');
  
  // Selection
  const [selectedEmpId, setSelectedEmpId] = useState('All');
  
  // LOP inputs keyed by Employee ID
  const [lopDays, setLopDays] = useState<Record<string, number>>({});

  // Calculation previews state
  const [previews, setPreviews] = useState<any[]>([]);
  const [showGenerateConfirm, setShowGenerateConfirm] = useState(false);
  const [drafts, setDrafts] = useState<PayrollRun[]>([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Edit Correction Modal States
  const [editingRun, setEditingRun] = useState<PayrollRun | null>(null);
  const [editBasic, setEditBasic] = useState(0);
  const [editHra, setEditHra] = useState(0);
  const [editDa, setEditDa] = useState(0);
  const [editTa, setEditTa] = useState(0);
  const [editSpecialAllowance, setEditSpecialAllowance] = useState(0);
  const [editBonus, setEditBonus] = useState(0);
  const [editIncentives, setEditIncentives] = useState(0);
  const [editOvertime, setEditOvertime] = useState(0);
  
  const [editPf, setEditPf] = useState(0);
  const [editEsi, setEditEsi] = useState(0);
  const [editProfTax, setEditProfTax] = useState(0);
  const [editIncomeTax, setEditIncomeTax] = useState(0);
  const [editLoan, setEditLoan] = useState(0);
  const [editOther, setEditOther] = useState(0);

  useEffect(() => {
    fetchActiveEmployees();
    fetchExistingDrafts();
  }, [month, year]);

  const fetchActiveEmployees = async () => {
    try {
      const res = await fetch('/api/employees?limit=100');
      const data = await res.json();
      setEmployees(data.data || []);
    } catch (e) {
      console.error("Error loading employees:", e);
    }
  };

  const fetchExistingDrafts = async () => {
    try {
      const res = await fetch(`/api/payroll?month=${month}&year=${year}`);
      const data = await res.json();
      setDrafts(data);
    } catch (e) {
      console.error("Error loading drafts:", e);
    }
  };

  const handleLopChange = (empId: string, days: number) => {
    setLopDays(prev => ({
      ...prev,
      [empId]: Math.max(0, Math.min(31, days))
    }));
  };

  const calculatePreview = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      // Send individual inputs
      const promises = employees
        .filter(emp => selectedEmpId === 'All' || emp.id === selectedEmpId)
        .map(async emp => {
          const lops = lopDays[emp.id] || 0;
          const res = await fetch('/api/payroll/calculate-preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              employeeId: emp.id,
              month,
              year,
              lopDays: lops
            })
          });
          const previewData = await res.json();
          return previewData[0];
        });

      const calculated = await Promise.all(promises);
      setPreviews(calculated);
    } catch (e) {
      setError("Failed to run calculation model on the server.");
    } finally {
      setLoading(false);
    }
  };

  const confirmAndGenerateDrafts = async () => {
    setError(null);
    setSuccess(null);
    if (previews.length === 0) {
      setError("Please calculate preview cards first.");
      return;
    }

    try {
      const res = await fetch('/api/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          runs: previews,
          operatorId: user.id,
          operatorName: user.name,
          operatorRole: user.role
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess("Draft payslips generated successfully! Please verify audit clearance before disbursement.");
      setPreviews([]);
      fetchExistingDrafts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSelectAllDrafts = (checked: boolean) => {
    if (checked) {
      // Pre-select ONLY runs that passed quality audit! This protects company assets (WPMS compliance constraint!)
      const passedRuns = drafts.filter(d => d.status === 'Draft' && d.auditStatus === 'Passed');
      if (passedRuns.length === 0) {
        setError("Only draft payslips with 'Passed' Quality Audit status can be processed for disbursement.");
        return;
      }
      setSelectedDraftIds(passedRuns.map(d => d.id));
    } else {
      setSelectedDraftIds([]);
    }
  };

  const handleSelectDraft = (run: PayrollRun, checked: boolean) => {
    setError(null);
    // Security Guard: Prevent selecting failed or non-audited records (compliance protection)
    if (checked && run.auditStatus !== 'Passed') {
      setError(`Cannot disburse payroll for ${run.employeeName}. Quality Audit status is currently "${run.auditStatus || 'NA'}" (Passed is required).`);
      return;
    }

    if (checked) {
      setSelectedDraftIds(prev => [...prev, run.id]);
    } else {
      setSelectedDraftIds(prev => prev.filter(x => x !== run.id));
    }
  };

  const handleDisbursePayment = async () => {
    setError(null);
    setSuccess(null);
    if (selectedDraftIds.length === 0) {
      setError("Please select at least one audited draft payslip to disburse.");
      return;
    }

    try {
      const res = await fetch('/api/payroll/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedDraftIds,
          paymentMethod,
          operatorId: user.id,
          operatorName: user.name,
          operatorRole: user.role
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`Disbursed salary for ${selectedDraftIds.length} employees successfully.`);
      setSelectedDraftIds([]);
      fetchExistingDrafts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Open Correction Drawer
  const openEditor = (run: PayrollRun) => {
    setEditingRun(run);
    setEditBasic(run.earnings.basic);
    setEditHra(run.earnings.hra);
    setEditDa(run.earnings.da);
    setEditTa(run.earnings.ta || 0);
    setEditSpecialAllowance(run.earnings.specialAllowance || 0);
    setEditBonus(run.earnings.bonus);
    setEditIncentives(run.earnings.incentives || 0);
    setEditOvertime(run.earnings.overtime || 0);
    
    setEditPf(run.deductions.pf);
    setEditEsi(run.deductions.esi || 0);
    setEditProfTax(run.deductions.profTax);
    setEditIncomeTax(run.deductions.incomeTax);
    setEditLoan(run.deductions.loan || 0);
    setEditOther(run.deductions.other || 0);
  };

  // Submit Corrections to server (resets status to NA)
  const handleSaveCorrection = async () => {
    if (!editingRun) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    const totalEarnings = editBasic + editHra + editDa + editTa + editSpecialAllowance + editBonus + editIncentives + editOvertime;
    const totalDeductions = editPf + editEsi + editProfTax + editIncomeTax + editLoan + editOther;
    const netSalary = totalEarnings - totalDeductions;
    
    try {
      const res = await fetch(`/api/payroll/${editingRun.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          earnings: {
            basic: editBasic,
            hra: editHra,
            da: editDa,
            ta: editTa,
            specialAllowance: editSpecialAllowance,
            bonus: editBonus,
            incentives: editIncentives,
            overtime: editOvertime,
            totalEarnings
          },
          deductions: {
            pf: editPf,
            esi: editEsi,
            profTax: editProfTax,
            incomeTax: editIncomeTax,
            loan: editLoan,
            other: editOther,
            lopDeduction: editingRun.deductions.lopDeduction || 0,
            totalDeductions
          },
          netSalary,
          operatorId: user.id,
          operatorName: user.name,
          operatorRole: user.role
        })
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      
      setSuccess(`Discrepancies corrected for ${editingRun.employeeName}. Audit status reset to N/A.`);
      setEditingRun(null);
      fetchExistingDrafts();
    } catch (err: any) {
      setError(err.message || "Failed to submit correction details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title */}
      <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-32 h-32 bg-indigo-600/10 rounded-full blur-2xl"></div>
        <div>
          <span className="text-[10px] text-indigo-400 font-bold tracking-wider font-mono uppercase bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full">FORMULA ENGINE & LEDGER</span>
          <h2 className="font-display text-lg font-bold text-slate-100 mt-2">Enterprise Payroll Engine</h2>
          <p className="text-xs text-slate-400 mt-1 font-sans">Formula based compliance calculator supporting Loss of Pay deductions.</p>
        </div>
        <div className="flex gap-2 shrink-0 z-10">
          <select
            id="payroll-month"
            value={month}
            onChange={(e) => { setMonth(e.target.value); setPreviews([]); }}
            className="rounded-xl border border-brand-border bg-brand-bg py-2 px-3.5 text-xs text-slate-200 hover:border-slate-700 focus:border-indigo-500 outline-none font-semibold cursor-pointer transition-all"
          >
            {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
              <option key={m} value={m}>Month {m}</option>
            ))}
          </select>
          <select
            id="payroll-year"
            value={year}
            onChange={(e) => { setYear(e.target.value); setPreviews([]); }}
            className="rounded-xl border border-brand-border bg-brand-bg py-2 px-3.5 text-xs text-slate-200 hover:border-slate-700 focus:border-indigo-500 outline-none font-semibold font-mono cursor-pointer transition-all"
          >
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>
        </div>
      </div>

      {/* Success/Error Alerts */}
      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs font-semibold text-emerald-400 animate-in fade-in">
          <CheckCircle size={15} className="text-emerald-400 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex gap-3 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3.5 text-xs font-semibold text-rose-400 animate-in fade-in">
          <AlertCircle size={15} className="text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid: Left config form, Right results previews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Step 1 Configuration Card */}
        <div className="lg:col-span-4 bg-brand-card rounded-2xl border border-brand-border p-6 shadow-2xl space-y-4 h-fit">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wide font-display">
            <span>Step 1: Configure Period Run</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Choose target staff profile and configure adjustments.</p>
          
          <div className="space-y-4 pt-2">
            {/* Target selection */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Select Target Employee</label>
              <select
                id="payroll-target-select"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-brand-bg py-2.5 px-3.5 text-xs text-slate-200 focus:border-indigo-500 outline-none cursor-pointer hover:border-slate-700 transition-all"
              >
                <option value="All">All Active Employees (Bulk Run)</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeId})</option>)}
              </select>
            </div>

            {/* Contextual base currency indicator */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Base Currency (Active)</label>
              <div className="flex items-center gap-2.5 rounded-xl border border-brand-border bg-brand-bg/50 px-3.5 py-2.5 text-xs text-slate-300 font-semibold font-mono">
                <span className="text-base text-indigo-400 font-bold">{currencySymbol}</span>
                <span>{currency} – Regional Formatting Active</span>
              </div>
            </div>

            {/* If single employee, show specific LOP inputs */}
            {selectedEmpId !== 'All' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Loss of Pay (LOP) Days</label>
                <input
                  id="lop-days-input"
                  type="number"
                  min={0}
                  max={31}
                  value={lopDays[selectedEmpId] || 0}
                  onChange={(e) => handleLopChange(selectedEmpId, Number(e.target.value))}
                  className="w-full rounded-xl border border-brand-border bg-brand-bg py-2.5 px-3.5 text-xs text-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none transition-all"
                />
              </div>
            )}

            {/* Quick bulk LOP config placeholder */}
            {selectedEmpId === 'All' && (
              <div className="p-3 bg-brand-bg/50 rounded-xl border border-brand-border text-[11px] text-slate-400 font-medium">
                Biometric LOP calculations will be automatically pulled from Attendance status logs.
              </div>
            )}

            <button
              id="calculate-preview-btn"
              onClick={calculatePreview}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-xs py-2.5 transition-all shadow-lg shadow-indigo-600/10 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              <Calculator size={15} />
              <span>{loading ? 'Running Compliance Model...' : 'Calculate Preview'}</span>
            </button>
          </div>
        </div>

        {/* Step 2 PREVIEWS PANEL */}
        <div className="lg:col-span-8 bg-brand-card rounded-2xl border border-brand-border p-6 shadow-2xl space-y-4">
          <div className="flex justify-between items-center border-b border-brand-border pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-200 text-xs uppercase tracking-wide">Step 2: Breakdown Preview Card</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Examine earnings, statutory deductions, and net results.</p>
            </div>
            {previews.length > 0 && (
              <button
                id="generate-drafts-btn"
                onClick={() => setShowGenerateConfirm(true)}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-xs px-4.5 py-2.5 shadow-lg shadow-indigo-600/10 active:scale-[0.98] transition-all cursor-pointer"
              >
                Confirm & Generate Draft Slips
              </button>
            )}
          </div>

          {previews.length === 0 ? (
            <div className="py-12 text-center text-slate-500 font-semibold text-xs">
              Calculate a preview to inspect salary breakdown sheets.
            </div>
          ) : (
            <div className="space-y-4.5 max-h-[400px] overflow-y-auto pr-2">
              {previews.map((prev) => (
                <div key={prev.employeeId} className="border border-brand-border rounded-2xl p-4 bg-brand-bg/40 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-slate-100">{prev.employeeName}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{prev.employeeCode} • {prev.designation}</p>
                    </div>
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-300 px-2.5 py-0.5 rounded border border-indigo-500/20 font-mono font-bold">
                      LOP DAYS: {prev.lopDays}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2 border-t border-dashed border-brand-border text-[10px]">
                    <div>
                      <p className="text-slate-400 font-medium">GROSS EARNINGS</p>
                      <p className="text-xs font-mono font-bold text-slate-200 mt-0.5">{formatCurrency(prev.earnings.totalEarnings)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 font-medium">TOTAL DEDUCTIONS</p>
                      <p className="text-xs font-mono font-bold text-rose-400 mt-0.5">-{formatCurrency(prev.deductions.totalDeductions)}</p>
                    </div>
                    <div>
                      <p className="text-indigo-400 font-bold">NET TAKE-HOME</p>
                      <p className="text-xs font-mono font-bold text-indigo-300 mt-0.5">{formatCurrency(prev.netSalary)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Disbursals Queue table */}
      <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-2xl space-y-4 mt-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-brand-border pb-3">
          <div>
            <h3 className="font-display font-bold text-slate-200 text-xs uppercase tracking-wide">Step 3: Payslips & Disbursal Queue</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Verify quality assurance feedback. Disburse draft registers with Passed status.</p>
          </div>
          {selectedDraftIds.length > 0 && (
            <div className="flex flex-wrap gap-2.5 items-center">
              <select
                id="disbursal-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="rounded-xl border border-brand-border bg-brand-bg py-2 px-3.5 text-xs text-slate-200 outline-none cursor-pointer hover:border-slate-700 transition-all"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash Handout</option>
                <option value="Corporate Check">Corporate Check</option>
              </select>
              <button
                id="disburse-salaries-btn"
                onClick={handleDisbursePayment}
                className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs px-4.5 py-2 shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all cursor-pointer"
              >
                Disburse Selected ({formatCurrency(drafts.filter(d => selectedDraftIds.includes(d.id)).reduce((acc, current) => acc + current.netSalary, 0))})
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-brand-border bg-brand-bg/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="py-2.5 px-6">
                  <input
                    id="select-all-drafts-checkbox"
                    type="checkbox"
                    onChange={(e) => handleSelectAllDrafts(e.target.checked)}
                    checked={drafts.length > 0 && selectedDraftIds.length === drafts.filter(d => d.status === 'Draft' && d.auditStatus === 'Passed').length}
                    className="rounded text-indigo-600 cursor-pointer bg-brand-bg border-brand-border"
                  />
                </th>
                <th className="py-2.5 px-6">Employee Details</th>
                <th className="py-2.5 px-6 font-mono">Period</th>
                <th className="py-2.5 px-6">Net Take-Home</th>
                <th className="py-2.5 px-6">Statutory Deductions</th>
                <th className="py-2.5 px-6 text-center">Quality Audit Status</th>
                <th className="py-2.5 px-6 text-center">Disbursal State</th>
                <th className="py-2.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/60 text-xs">
              {drafts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-semibold">
                    No payroll runs generated for Month {month} - {year}. Configure Step 1 above to begin calculation previews.
                  </td>
                </tr>
              ) : (
                drafts.map((d) => (
                  <tr key={d.id} className="hover:bg-brand-bg/40 transition-colors">
                    <td className="py-3 px-6">
                      {d.status === 'Draft' ? (
                        <input
                          id={`draft-check-${d.id}`}
                          type="checkbox"
                          checked={selectedDraftIds.includes(d.id)}
                          disabled={d.auditStatus !== 'Passed'}
                          onChange={(e) => handleSelectDraft(d, e.target.checked)}
                          className="rounded text-indigo-600 disabled:opacity-30 cursor-pointer bg-brand-bg border-brand-border"
                          title={d.auditStatus !== 'Passed' ? "Requires Passed Audited Quality clearance" : "Select for disbursal"}
                        />
                      ) : (
                        <CheckCircle size={14} className="text-emerald-400" />
                      )}
                    </td>
                    <td className="py-3 px-6">
                      <p className="font-bold text-slate-100">{d.employeeName}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{d.employeeCode} • {d.designation}</p>
                    </td>
                    <td className="py-3 px-6 font-mono text-slate-400">
                      Month {d.month} - {d.year}
                    </td>
                    <td className="py-3 px-6 font-mono font-bold text-indigo-300">
                      {formatCurrency(d.netSalary)}
                    </td>
                    <td className="py-3 px-6 font-mono text-rose-400">
                      -{formatCurrency(d.deductions.totalDeductions)}
                    </td>
                    {/* Quality Audit Column (Passed, Failed with reason, NA) */}
                    <td className="py-3 px-6 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className={`inline-block px-2.5 py-0.5 text-[9px] font-extrabold rounded-full ${
                          d.auditStatus === 'Passed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          d.auditStatus === 'Failed' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse' :
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {d.auditStatus || 'NA'}
                        </span>
                        {d.auditStatus === 'Failed' && d.auditComment && (
                          <span className="text-[9px] text-rose-400 mt-1 block font-semibold max-w-[140px] truncate" title={d.auditComment}>
                            Reason: {d.auditComment}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-6 text-center">
                      <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold rounded-full ${
                        d.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-brand-bg border border-brand-border text-slate-400'
                      }`}>
                        {d.status === 'Paid' ? 'Finalized / Paid' : 'Draft / Unpaid'}
                      </span>
                    </td>
                    {/* Actions cell: View, and Correct if Accountant and draft contains errors */}
                    <td className="py-3 px-6 text-right">
                      <div className="inline-flex gap-1.5 justify-end w-full">
                        <button
                          id={`view-payslip-${d.id}`}
                          onClick={() => onViewPayslip(d)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-300 hover:text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 py-1.5 px-3 rounded-xl cursor-pointer transition-colors border border-indigo-500/20"
                        >
                          View Slip
                        </button>
                        
                        {d.status === 'Draft' && (
                          <button
                            id={`correct-payslip-${d.id}`}
                            onClick={() => openEditor(d)}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 hover:text-indigo-400 bg-brand-bg hover:bg-brand-card-hover border border-brand-border py-1.5 px-3 rounded-xl cursor-pointer transition-all"
                            title="Correct errors flagged by Auditor"
                          >
                            <Edit size={11} />
                            <span>Correct</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPLIANT CORRECTION DIALOG MODAL */}
      {editingRun && (
        <div className="fixed inset-0 z-50 bg-brand-bg/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-brand-card rounded-2xl border border-brand-border shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex justify-between items-center bg-[#0d1324] text-white p-5 border-b border-brand-border">
              <div className="flex items-center gap-2.5">
                <Edit size={16} className="text-indigo-400" />
                <div>
                  <h3 className="font-display font-bold text-sm">Correct Payroll Details</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Modifying draft for {editingRun.employeeName} ({editingRun.employeeCode})</p>
                </div>
              </div>
              <button 
                id="close-correction-modal-btn"
                onClick={() => setEditingRun(null)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Inner scrollable body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              
              {/* Flagged Reason Alert Banner */}
              {editingRun.auditStatus === 'Failed' && (
                <div className="flex gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3.5 text-xs text-rose-400">
                  <AlertCircle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold uppercase tracking-wide text-[10px] text-rose-300">Auditor Discrepancy Flag</p>
                    <p className="mt-0.5 font-medium leading-relaxed italic">"{editingRun.auditComment || 'Review calculation formulas'}"</p>
                  </div>
                </div>
              )}

              {/* Earnings Inputs Column */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-indigo-400 tracking-wider uppercase border-b border-brand-border pb-1">1. Compensation & Allowances</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Basic Salary *</label>
                    <input
                      id="edit-basic-input"
                      type="number"
                      value={editBasic}
                      onChange={(e) => setEditBasic(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">HRA Allowance</label>
                    <input
                      id="edit-hra-input"
                      type="number"
                      value={editHra}
                      onChange={(e) => setEditHra(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">DA Allowance</label>
                    <input
                      id="edit-da-input"
                      type="number"
                      value={editDa}
                      onChange={(e) => setEditDa(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Special Allowance</label>
                    <input
                      id="edit-special-allowance-input"
                      type="number"
                      value={editSpecialAllowance}
                      onChange={(e) => setEditSpecialAllowance(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Incentive Bonuses</label>
                    <input
                      id="edit-bonus-input"
                      type="number"
                      value={editBonus}
                      onChange={(e) => setEditBonus(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Overtime Pay</label>
                    <input
                      id="edit-overtime-input"
                      type="number"
                      value={editOvertime}
                      onChange={(e) => setEditOvertime(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Deductions Inputs Column */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-rose-400 tracking-wider uppercase border-b border-brand-border pb-1">2. Statutory Deductions & Recoveries</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Provident Fund (PF)</label>
                    <input
                      id="edit-pf-input"
                      type="number"
                      value={editPf}
                      onChange={(e) => setEditPf(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Professional Tax</label>
                    <input
                      id="edit-prof-tax-input"
                      type="number"
                      value={editProfTax}
                      onChange={(e) => setEditProfTax(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">TDS / Income Tax</label>
                    <input
                      id="edit-income-tax-input"
                      type="number"
                      value={editIncomeTax}
                      onChange={(e) => setEditIncomeTax(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Loan Deduction</label>
                    <input
                      id="edit-loan-input"
                      type="number"
                      value={editLoan}
                      onChange={(e) => setEditLoan(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">Other Deductions</label>
                    <input
                      id="edit-other-input"
                      type="number"
                      value={editOther}
                      onChange={(e) => setEditOther(Number(e.target.value))}
                      className="w-full rounded-xl border border-brand-border bg-brand-bg py-1.5 px-3 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Readonly info */}
              <div className="bg-brand-bg rounded-xl p-3 border border-brand-border grid grid-cols-2 gap-3 text-[11px] text-slate-400 font-mono font-medium">
                <p>LOP DAYS IN PERIOD: <span className="font-bold text-slate-200">{editingRun.lopDays}d</span></p>
                <p>LOP DEDUCTIONS: <span className="font-bold text-rose-400">-{formatCurrency(editingRun.deductions.lopDeduction || 0)}</span></p>
              </div>

            </div>

            {/* Footer triggers */}
            <div className="bg-[#0d1324] p-4 border-t border-brand-border flex gap-2 justify-end">
              <button
                id="cancel-correction-btn"
                onClick={() => setEditingRun(null)}
                className="bg-brand-bg hover:bg-brand-card-hover border border-brand-border text-slate-300 hover:text-slate-100 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                Cancel / Return
              </button>
              <button
                id="save-correction-btn"
                onClick={handleSaveCorrection}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-indigo-600/10 cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <Save size={14} />
                <span>Save Correction Details</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL FOR PAYROLL GENERATION */}
      {showGenerateConfirm && (
        <div id="generate-confirm-modal-overlay" className="fixed inset-0 z-50 bg-brand-bg/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div id="generate-confirm-modal-card" className="bg-brand-card rounded-2xl border border-brand-border shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex justify-between items-center bg-[#0d1324] text-white p-5 border-b border-brand-border">
              <div className="flex items-center gap-2.5">
                <AlertCircle size={16} className="text-indigo-400" />
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-100">Confirm Payroll Generation</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Please review the summary before committing to database.</p>
                </div>
              </div>
              <button 
                id="close-generate-confirm-modal-btn"
                onClick={() => setShowGenerateConfirm(false)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Core Financial Summary Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-brand-bg/40 border border-brand-border p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Deductions</span>
                  <p id="confirm-modal-total-deductions" className="text-lg font-mono font-bold text-rose-400">
                    -{formatCurrency(previews.reduce((sum, prev) => sum + (prev.deductions?.totalDeductions || 0), 0))}
                  </p>
                </div>
                <div className="bg-brand-bg/40 border border-brand-border p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Total Net Pay</span>
                  <p id="confirm-modal-total-net-pay" className="text-lg font-mono font-bold text-indigo-300">
                    {formatCurrency(previews.reduce((sum, prev) => sum + (prev.netSalary || 0), 0))}
                  </p>
                </div>
              </div>

              {/* Breakdown Details */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-indigo-400 tracking-wider uppercase border-b border-brand-border pb-1">Employee Compensation Summary ({previews.length})</h4>
                <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                  {previews.map((prev, idx) => (
                    <div key={prev.employeeId || idx} className="flex justify-between items-center text-xs p-2.5 rounded-lg bg-brand-bg/20 border border-brand-border/60">
                      <div>
                        <p className="font-bold text-slate-200">{prev.employeeName}</p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">{prev.employeeCode} • {prev.designation}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-slate-200">{formatCurrency(prev.netSalary)}</p>
                        <p className="text-[9px] text-rose-400 font-mono mt-0.5">-{formatCurrency(prev.deductions?.totalDeductions || 0)} Ded.</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Warning Notice */}
              <div className="flex gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 text-xs text-amber-400">
                <AlertCircle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold uppercase tracking-wide text-[10px] text-amber-300">Database Commit Clearance</p>
                  <p className="mt-0.5 font-medium leading-relaxed">
                    Generating these draft slips will insert them into the database. They must still pass biometric and audit clearance before disbursal is permitted.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-[#0d1324] p-4 border-t border-brand-border flex gap-2 justify-end">
              <button
                id="cancel-generate-confirm-btn"
                onClick={() => setShowGenerateConfirm(false)}
                className="bg-brand-bg hover:bg-brand-card-hover border border-brand-border text-slate-300 hover:text-slate-100 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                Cancel / Edit
              </button>
              <button
                id="submit-generate-confirm-btn"
                onClick={() => {
                  setShowGenerateConfirm(false);
                  confirmAndGenerateDrafts();
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-indigo-600/10 cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <CheckCircle size={14} />
                <span>Confirm & Commit to DB</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
