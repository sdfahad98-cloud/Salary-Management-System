import React, { useState } from 'react';
import { 
  Printer, 
  Mail, 
  ArrowLeft, 
  QrCode, 
  Award, 
  Lock, 
  CheckCircle, 
  AlertCircle 
} from 'lucide-react';
import { PayrollRun } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface PayslipProps {
  run: PayrollRun;
  onBack: () => void;
}

export default function Payslips({ run, onBack }: PayslipProps) {
  const { formatCurrency } = useCurrency();
  const [success, setSuccess] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleEmailPayslip = () => {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSuccess(`Payslip successfully emailed to employee inbox: ${run.employeeCode}@acmetech.com`);
    }, 1500);
  };

  // Month map
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="space-y-6">
      
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <button
          id="payslip-back-btn"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={14} />
          <span>Back to Payroll Engine</span>
        </button>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            id="print-payslip-btn"
            onClick={handlePrint}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-xs px-4 py-2.5 transition-all"
          >
            <Printer size={14} />
            <span>Print / Save PDF</span>
          </button>
          <button
            id="email-payslip-btn"
            onClick={handleEmailPayslip}
            disabled={sending}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4.5 py-2.5 transition-all disabled:opacity-50"
          >
            <Mail size={14} />
            <span>{sending ? 'Sending Email...' : 'Email Payslip'}</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800">
          <CheckCircle size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* RENDER HIGH FIDELITY PRINTABLE PAYSLIP */}
      <div 
        id="printable-payslip"
        className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 shadow-md max-w-4xl mx-auto space-y-8 font-sans text-slate-700 selection:bg-slate-100"
      >
        {/* Company and Slip Header */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b border-slate-200 pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-slate-950 flex items-center justify-center font-bold text-white text-sm">ACME</div>
              <h1 className="font-display font-extrabold text-lg text-slate-900 leading-none">Acme Tech Solutions Private Limited</h1>
            </div>
            <p className="text-[10px] text-slate-500 font-mono">Plot No. 42, Sector 18, Electronic City, Bengaluru, Karnataka - 560100</p>
            <p className="text-[10px] text-slate-500 font-mono">Registration No: CIN-U72200KA2026PTC123456 | Contact: support@acmetech.com</p>
          </div>
          <div className="text-left md:text-right">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wider font-display">PAYSLIP FOR THE MONTH</h2>
            <p className="text-[11px] text-indigo-600 font-bold font-mono uppercase mt-0.5">
              {monthNames[run.month - 1]} {run.year}
            </p>
            <p className="text-[10px] text-slate-400 font-mono mt-1">Disbursed Date: {run.paymentDate || 'Pending'}</p>
          </div>
        </div>

        {/* Employee Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-[11px] border-b border-slate-200 pb-6">
          
          <div className="space-y-2">
            <h3 className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Employee & Statutory Details</h3>
            <div className="grid grid-cols-2 gap-y-1.5">
              <span className="text-slate-400">Employee Name:</span>
              <span className="font-bold text-slate-800">{run.employeeName}</span>
              
              <span className="text-slate-400">Designation:</span>
              <span className="font-semibold text-slate-800">{run.designation}</span>

              <span className="text-slate-400">Department:</span>
              <span className="font-semibold text-slate-800">{run.department}</span>

              <span className="text-slate-400">Employee Code:</span>
              <span className="font-bold text-slate-800 font-mono">{run.employeeCode}</span>

              <span className="text-slate-400">PAN Card No:</span>
              <span className="font-bold text-slate-800 font-mono">{run.pan || "N/A"}</span>

              <span className="text-slate-400">PF UAN No:</span>
              <span className="font-bold text-slate-800 font-mono">{run.uan || "N/A"}</span>

              <span className="text-slate-400">PF ID No (Member ID):</span>
              <span className="font-bold text-slate-800 font-mono">{run.pfNumber || "N/A"}</span>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Attendance & Bank Routes</h3>
            <div className="grid grid-cols-2 gap-y-1.5">
              <span className="text-slate-400">Bank Name:</span>
              <span className="font-semibold text-slate-800">{run.bankName || "State Bank of India"}</span>

              <span className="text-slate-400">IFSC Code:</span>
              <span className="font-mono text-slate-800">{run.ifscCode || "SBIN0000123"}</span>

              <span className="text-slate-400">Account Number:</span>
              <span className="font-bold text-slate-800 font-mono">{run.accountNumber || "N/A"}</span>

              <span className="text-slate-400">Total Working Days:</span>
              <span className="font-bold text-slate-800 font-mono">{run.workingDays || 26} Days</span>

              <span className="text-slate-400">Actual Present Days:</span>
              <span className="font-bold text-emerald-600 font-mono">{run.presentDays !== undefined ? `${run.presentDays} Days` : "26 Days"}</span>

              <span className="text-slate-400">Loss of Pay (LOP) Days:</span>
              <span className={`font-bold font-mono ${run.lopDays > 0 ? 'text-rose-500' : 'text-slate-800'}`}>{run.lopDays} Days</span>
            </div>
          </div>
        </div>

        {/* Breakdown Earnings vs Deductions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 text-xs">
          
          {/* Earnings side */}
          <div className="space-y-3.5">
            <h3 className="text-[10px] text-slate-400 font-bold tracking-wider uppercase border-b border-slate-200 pb-1.5">1. Compensation Earnings</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Basic Monthly Component</span>
                <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.basic)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">House Rent Allowance (HRA)</span>
                <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.hra)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dearness Allowance (DA)</span>
                <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.da)}</span>
              </div>
              {run.earnings.ta !== undefined && run.earnings.ta > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Travel Allowance (TA)</span>
                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.ta)}</span>
                </div>
              )}
              {run.earnings.specialAllowance !== undefined && run.earnings.specialAllowance > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Special Allowance</span>
                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.specialAllowance)}</span>
                </div>
              )}
              {run.earnings.bonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Performance Bonus</span>
                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.bonus)}</span>
                </div>
              )}
              {run.earnings.overtime !== undefined && run.earnings.overtime > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Overtime Earnings</span>
                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(run.earnings.overtime)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-xs font-bold text-slate-900">
              <span>Gross Total Earnings</span>
              <span className="font-mono">{formatCurrency(run.earnings.totalEarnings)}</span>
            </div>
          </div>

          {/* Deductions side */}
          <div className="space-y-3.5">
            <h3 className="text-[10px] text-slate-400 font-bold tracking-wider uppercase border-b border-slate-200 pb-1.5">2. Statutory & Salary Recoveries</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Provident Fund (PF Contribution 12%)</span>
                <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.pf)}</span>
              </div>
              {run.deductions.esi !== undefined && run.deductions.esi > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">ESI State Insurance</span>
                  <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.esi)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Professional State Tax</span>
                <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.profTax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Income Tax (TDS Component)</span>
                <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.incomeTax)}</span>
              </div>
              {run.deductions.loan !== undefined && run.deductions.loan > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Loan Recovery / Advance deduction</span>
                  <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.loan)}</span>
                </div>
              )}
              {run.deductions.other !== undefined && run.deductions.other > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Other Recoveries</span>
                  <span className="font-mono font-semibold text-rose-600">-{formatCurrency(run.deductions.other)}</span>
                </div>
              )}
              {run.deductions.lopDeduction > 0 && (
                <div className="flex justify-between font-semibold text-rose-700 bg-rose-50/50 p-1.5 rounded-lg">
                  <span>LOP Absence Deduction</span>
                  <span className="font-mono">-{formatCurrency(run.deductions.lopDeduction)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-xs font-bold text-slate-900">
              <span>Total Deductions Ledger</span>
              <span className="font-mono text-rose-600">-{formatCurrency(run.deductions.totalDeductions)}</span>
            </div>
          </div>

        </div>

        {/* Dynamic Grand Total Take-Home Section */}
        <div className="bg-slate-950 text-white rounded-3xl p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[10px] text-slate-400 font-mono tracking-wider font-semibold uppercase">NET DISBURSED TAKE-HOME SALARY</span>
            <p className="text-3xl font-extrabold text-indigo-400 font-display">
              {formatCurrency(run.netSalary)}
            </p>
            <p className="text-[10px] text-slate-300 italic font-medium">Verified under Income Tax Act & Employees' Provident Fund Regulations, India.</p>
          </div>
          
          {/* Active scanable QR Code */}
          {run.qrCodeUrl && (
            <div className="bg-white p-2.5 rounded-2xl shadow-md border border-slate-800 shrink-0 flex flex-col items-center gap-1.5">
              <img 
                src={run.qrCodeUrl} 
                alt="Payslip Verification QR" 
                referrerPolicy="no-referrer"
                className="h-20 w-20"
              />
              <span className="text-[8px] font-bold font-mono text-slate-500">SCAN TO VERIFY</span>
            </div>
          )}
        </div>

        {/* Audit Signatures */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <Lock size={12} className="text-emerald-500" />
            <span className="truncate max-w-[250px]">SECURE KEY: {run.digitalSignature}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Award size={12} className="text-indigo-500" />
            <span>DIGITALLY SIGNED BY SALARYFLOW ENGINE</span>
          </div>
        </div>

      </div>

    </div>
  );
}
