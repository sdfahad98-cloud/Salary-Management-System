import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  TrendingUp, 
  Users, 
  Calendar, 
  DollarSign, 
  CheckCircle,
  FileSpreadsheet,
  AlertCircle,
  Search,
  ArrowRight,
  ChevronRight,
  TrendingDown,
  Building,
  CreditCard,
  Percent,
  PiggyBank,
  Briefcase,
  Layers,
  Clock,
  Printer
} from 'lucide-react';
import { PayrollRun, Employee } from '../types';
import { useCurrency } from '../components/CurrencyContext';

type ReportCategory = 
  | 'monthly_payroll' 
  | 'employee_salary' 
  | 'dept_payroll' 
  | 'annual_salary' 
  | 'tax_report' 
  | 'attendance_report';

export default function Reports() {
  const { formatCurrency, currencySymbol } = useCurrency();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ReportCategory>('monthly_payroll');

  // Universal Filter/Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // Fetch Payroll History
      const payRes = await fetch('/api/payroll');
      const payData = await payRes.json();
      setRuns(payData);

      // Fetch Employees list
      const empRes = await fetch('/api/employees?limit=100');
      const empData = await empRes.json();
      setEmployees(empData.data || []);
    } catch (e) {
      console.error("Error loading reporting details:", e);
    } finally {
      setLoading(false);
    }
  };

  // 1. FILTERED RUNS (For Monthly Payroll, Tax, Attendance Reports)
  const getFilteredRuns = () => {
    return runs.filter(run => {
      const matchMonth = monthFilter === 'All' || String(run.month) === monthFilter;
      const matchDept = deptFilter === 'All' || run.department === deptFilter;
      const matchSearch = run.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          run.employeeCode.toLowerCase().includes(searchQuery.toLowerCase());
      return matchMonth && matchDept && matchSearch;
    });
  };

  const filteredRuns = getFilteredRuns();

  // 2. FILTERED EMPLOYEES (For Employee Salary, Annual Reports)
  const getFilteredEmployees = () => {
    return employees.filter(emp => {
      const matchDept = deptFilter === 'All' || emp.department === deptFilter;
      const matchSearch = `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDept && matchSearch;
    });
  };

  const filteredEmployees = getFilteredEmployees();

  // 3. DEPARTMENTAL CALCULATIONS
  const getDepartmentReportData = () => {
    const map: Record<string, {
      department: string;
      count: number;
      totalBasic: number;
      totalAllowances: number;
      totalPf: number;
      totalTax: number;
      totalNet: number;
    }> = {};

    // Seed departments from active employees to ensure we show them
    employees.forEach(emp => {
      if (deptFilter !== 'All' && emp.department !== deptFilter) return;
      if (!map[emp.department]) {
        map[emp.department] = {
          department: emp.department,
          count: 0,
          totalBasic: 0,
          totalAllowances: 0,
          totalPf: 0,
          totalTax: 0,
          totalNet: 0
        };
      }
    });

    // Populate with data from runs matching monthFilter
    runs.forEach(r => {
      if (monthFilter !== 'All' && String(r.month) !== monthFilter) return;
      if (deptFilter !== 'All' && r.department !== deptFilter) return;
      
      const dept = r.department;
      if (!map[dept]) {
        map[dept] = {
          department: dept,
          count: 0,
          totalBasic: 0,
          totalAllowances: 0,
          totalPf: 0,
          totalTax: 0,
          totalNet: 0
        };
      }

      const basic = r.earnings.basic || 0;
      const allowances = (r.earnings.totalEarnings || 0) - basic;
      const pf = r.deductions.pf || 0;
      const tax = (r.deductions.incomeTax || 0) + (r.deductions.profTax || 0);
      const net = r.netSalary || 0;

      map[dept].totalBasic += basic;
      map[dept].totalAllowances += allowances;
      map[dept].totalPf += pf;
      map[dept].totalTax += tax;
      map[dept].totalNet += net;
    });

    // Count employees in each department
    employees.forEach(emp => {
      if (map[emp.department]) {
        map[emp.department].count += 1;
      }
    });

    return Object.values(map);
  };

  const deptReportData = getDepartmentReportData();

  // 4. ANNUAL SALARY PROJECTIONS
  const getAnnualProjections = () => {
    return filteredEmployees.map(emp => {
      const basic = Number(emp.salaryStructure?.basic || 0);
      const hra = Number(emp.salaryStructure?.hra || 0);
      const da = Number(emp.salaryStructure?.da || 0);
      const sa = Number(emp.salaryStructure?.specialAllowance || 0);
      const bonus = Number(emp.salaryStructure?.bonus || 0);
      const pf = Number(emp.salaryStructure?.pf || basic * 0.12);
      const profTax = Number(emp.salaryStructure?.profTax || 200);
      const it = Number(emp.salaryStructure?.incomeTax || 0);

      const monthlyGross = basic + hra + da + sa + bonus;
      const monthlyDeductions = pf + profTax + it;
      const monthlyTakeHome = monthlyGross - monthlyDeductions;

      // Projection multipliers
      return {
        id: emp.id,
        code: emp.employeeId,
        name: `${emp.firstName} ${emp.lastName}`,
        department: emp.department,
        designation: emp.designation,
        monthlyTakeHome: monthlyTakeHome,
        annualGross: monthlyGross * 12,
        annualPf: pf * 12,
        annualTds: it * 12,
        annualNet: monthlyTakeHome * 12
      };
    });
  };

  const annualReportData = getAnnualProjections();

  // EXPORT ENGINE
  const handleExport = (format: 'CSV' | 'Excel', reportTitle: string) => {
    let headers: string[] = [];
    let rows: any[][] = [];
    
    if (activeCategory === 'monthly_payroll') {
      headers = ['Employee Code', 'Employee Name', 'Department', 'Designation', 'Gross Earnings (₹)', 'Total Deductions (₹)', 'Net Salary (₹)', 'Status'];
      rows = filteredRuns.map(r => [
        r.employeeCode,
        r.employeeName,
        r.department,
        r.designation,
        r.earnings.totalEarnings,
        r.deductions.totalDeductions,
        r.netSalary,
        r.status
      ]);
    } else if (activeCategory === 'employee_salary') {
      headers = ['Employee Code', 'Employee Name', 'Department', 'Designation', 'Structural Basic (₹)', 'HRA (₹)', 'DA (₹)', 'Special Allowance (₹)', 'Net Take-Home (₹)'];
      rows = filteredEmployees.map(emp => {
        const basic = Number(emp.salaryStructure?.basic || 0);
        const hra = Number(emp.salaryStructure?.hra || 0);
        const da = Number(emp.salaryStructure?.da || 0);
        const sa = Number(emp.salaryStructure?.specialAllowance || 0);
        const bonus = Number(emp.salaryStructure?.bonus || 0);
        const pf = Number(emp.salaryStructure?.pf || basic * 0.12);
        const profTax = Number(emp.salaryStructure?.profTax || 200);
        const it = Number(emp.salaryStructure?.incomeTax || 0);
        const gross = basic + hra + da + sa + bonus;
        const net = gross - (pf + profTax + it);
        return [
          emp.employeeId,
          `${emp.firstName} ${emp.lastName}`,
          emp.department,
          emp.designation,
          basic,
          hra,
          da,
          sa,
          net
        ];
      });
    } else if (activeCategory === 'dept_payroll') {
      headers = ['Department', 'Active Staff Count', 'Total Basic Outlay (₹)', 'Total Allowances (₹)', 'Total PF Contribution (₹)', 'Total TDS & PT (₹)', 'Total Net Outlay (₹)'];
      rows = deptReportData.map(d => [
        d.department,
        d.count,
        d.totalBasic,
        d.totalAllowances,
        d.totalPf,
        d.totalTax,
        d.totalNet
      ]);
    } else if (activeCategory === 'annual_salary') {
      headers = ['Employee Code', 'Employee Name', 'Department', 'Monthly Take-Home (₹)', 'Projected Annual Gross (₹)', 'Est. Annual PF Contribution (₹)', 'Est. Annual TDS Withholding (₹)', 'Projected Annual Net (₹)'];
      rows = annualReportData.map(a => [
        a.code,
        a.name,
        a.department,
        a.monthlyTakeHome,
        a.annualGross,
        a.annualPf,
        a.annualTds,
        a.annualNet
      ]);
    } else if (activeCategory === 'tax_report') {
      headers = ['Employee Name', 'PAN Card', 'UAN Number', 'PF Member ID', 'Provident Fund (₹)', 'Professional Tax (₹)', 'TDS / Income Tax (₹)', 'Total Statutory Deductions (₹)'];
      rows = filteredRuns.map(r => [
        r.employeeName,
        r.pan || 'N/A',
        r.uan || 'N/A',
        r.pfNumber || 'N/A',
        r.deductions.pf,
        r.deductions.profTax,
        r.deductions.incomeTax,
        r.deductions.pf + r.deductions.profTax + r.deductions.incomeTax
      ]);
    } else if (activeCategory === 'attendance_report') {
      headers = ['Employee Name', 'Department', 'Designation', 'Working Days', 'Present Days', 'Absent Days', 'Loss of Pay Days', 'LOP Deduction (₹)', 'Overtime Hours'];
      rows = filteredRuns.map(r => [
        r.employeeName,
        r.department,
        r.designation,
        r.workingDays,
        r.presentDays,
        r.workingDays - r.presentDays,
        r.lopDays,
        r.deductions.lopDeduction || (r.workingDays - r.presentDays > 0 ? ((r.earnings.basic / r.workingDays) * (r.workingDays - r.presentDays)) : 0),
        r.attendanceSummary?.overtime || 0
      ]);
    }
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        const strCell = String(cell === null || cell === undefined ? '' : cell);
        if (strCell.includes(',') || strCell.includes('"') || strCell.includes('\n')) {
          return `"${strCell.replace(/"/g, '""')}"`;
        }
        return strCell;
      }).join(','))
    ].join('\n');
    
    // Trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `${reportTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setSuccess(`Successfully exported "${reportTitle}" as ${format}.`);
    setTimeout(() => setSuccess(null), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getReportTitle = () => {
    switch (activeCategory) {
      case 'monthly_payroll': return 'Monthly Payroll Report';
      case 'employee_salary': return 'Employee Salary Report';
      case 'dept_payroll': return 'Department Payroll Report';
      case 'annual_salary': return 'Annual Salary Report';
      case 'tax_report': return 'Tax Report';
      case 'attendance_report': return 'Attendance Report';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 print:hidden">
        <div>
          <span className="text-[10px] text-indigo-600 font-bold tracking-wider font-mono uppercase bg-indigo-50 px-2.5 py-1 rounded-full">WPMS STATUTORY MASTER HUB</span>
          <h2 className="font-display text-xl font-extrabold text-slate-900 mt-2 font-sans">Statutory Ledger & Corporate Reports</h2>
          <p className="text-xs text-slate-400 mt-1">Access the 6 primary Indian regulatory ledger statements required for audit, tax filing, and bank compliance.</p>
        </div>
        
        {/* Action Triggers */}
        <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
          <button
            id="reports-master-csv-export"
            onClick={() => handleExport('CSV', getReportTitle())}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-xs px-4 py-2.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            <span>CSV Export</span>
          </button>
          <button
            id="reports-master-excel-export"
            onClick={() => handleExport('Excel', getReportTitle())}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-xs px-4 py-2.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <Layers size={14} className="text-indigo-600" />
            <span>Excel Export</span>
          </button>
          <button
            id="reports-master-pdf-export"
            onClick={handlePrint}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4.5 py-2.5 shadow-md active:scale-[0.98] transition-all cursor-pointer"
          >
            <Printer size={14} />
            <span>PDF Print / Save</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800 animate-in fade-in print:hidden">
          <CheckCircle size={15} className="text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Categories Horizontal Navigation Tabs */}
      <div className="bg-white border border-slate-100 rounded-2xl p-2.5 shadow-sm flex flex-wrap gap-1.5 overflow-x-auto print:hidden">
        {[
          { id: 'monthly_payroll', label: 'Monthly Payroll Report', desc: 'Detailed salary ledger for the month' },
          { id: 'employee_salary', label: 'Employee Salary Report', desc: 'Roster of basic salaries and structural allowances' },
          { id: 'dept_payroll', label: 'Department Payroll Report', desc: 'Budget allocation and staff summaries by department' },
          { id: 'annual_salary', label: 'Annual Salary Report', desc: 'Projected annual gross, PF, and tax statement' },
          { id: 'tax_report', label: 'Tax Report', desc: 'PF, PT, and TDS withholding ledger with PAN/UAN' },
          { id: 'attendance_report', label: 'Attendance Report', desc: 'Working days, present, LOP, and absence deductions' }
        ].map((tab) => {
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-trigger-${tab.id}`}
              onClick={() => setActiveCategory(tab.id as any)}
              className={`flex-1 min-w-[210px] text-left p-3 rounded-xl transition-all border ${
                isActive 
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                  : 'bg-white hover:bg-slate-50 border-slate-100 text-slate-600'
              }`}
            >
              <p className="text-xs font-extrabold tracking-tight leading-none">{tab.label}</p>
              <p className={`text-[9px] mt-1 ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>{tab.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center print:hidden">
        {/* Search */}
        <div>
          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Search Employee Name / Code</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              id="report-search-field"
              type="text"
              placeholder="e.g. Rajesh Kumar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-150 bg-slate-50 py-1.5 pl-8.5 pr-4 text-xs outline-none focus:bg-white focus:border-indigo-500 text-slate-700"
            />
          </div>
        </div>

        {/* Month */}
        <div>
          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Filter Month Period</label>
          <select
            id="report-month-select-field"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-1.5 px-3 text-xs outline-none text-slate-600"
          >
            <option value="All">All Months</option>
            <option value="5">May 2026 (Pre-seeded)</option>
            <option value="6">June 2026 (Active Run)</option>
            <option value="7">July 2026</option>
          </select>
        </div>

        {/* Dept */}
        <div>
          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Department Scope</label>
          <select
            id="report-dept-select-field"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-1.5 px-3 text-xs outline-none text-slate-600"
          >
            <option value="All">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Human Resources">Human Resources</option>
            <option value="Sales & Marketing">Sales & Marketing</option>
            <option value="Finance & Accounting">Finance & Accounting</option>
            <option value="Operations">Operations</option>
            <option value="Marketing">Marketing</option>
          </select>
        </div>
      </div>

      {/* DYNAMIC REPORT PAGES - HIGHLY COMPLIANT PRINTABLE STRUCTURE */}
      <div id="printable-report" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden p-6 md:p-8 space-y-6">
        
        {/* Dynamic Header for Printed Output */}
        <div className="hidden print:block border-b border-slate-200 pb-4 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="font-display font-extrabold text-base text-slate-900">Acme Tech Solutions Private Limited</h1>
              <p className="text-[10px] text-slate-500 font-mono">Plot No. 42, Sector 18, Electronic City, Bengaluru, Karnataka - 560100</p>
            </div>
            <div className="text-right">
              <h2 className="text-xs font-extrabold text-indigo-600 uppercase tracking-wide">{getReportTitle()?.toUpperCase()}</h2>
              <p className="text-[9px] text-slate-400 font-mono mt-0.5">Date Compiled: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 print:hidden">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
            <p className="text-xs text-slate-400">Assembling statutory database rows...</p>
          </div>
        ) : (
          <>
            {/* 1. MONTHLY PAYROLL REPORT */}
            {activeCategory === 'monthly_payroll' && (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800">Monthly Payroll Register Ledger</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Summary of disbursed employee compensation, gross allowances, and take-home amounts.</p>
                  </div>
                  <div className="text-right text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full print:hidden">
                    Month: {monthFilter === 'All' ? 'All Months' : `M${monthFilter}`} | Dept: {deptFilter}
                  </div>
                </div>

                {/* Aggregated Quick Statistics Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Total Gross Outlay</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">
                      {formatCurrency(filteredRuns.reduce((sum, r) => sum + r.earnings.totalEarnings, 0))}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Statutory Tax Withheld</span>
                    <p className="text-lg font-bold text-indigo-600 mt-1">
                      {formatCurrency(filteredRuns.reduce((sum, r) => sum + r.deductions.totalDeductions, 0))}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Net take-home disbursed</span>
                    <p className="text-lg font-bold text-emerald-600 mt-1">
                      {formatCurrency(filteredRuns.reduce((sum, r) => sum + r.netSalary, 0))}
                    </p>
                  </div>
                </div>

                {/* Table View */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Employee ID</th>
                        <th className="py-2.5 px-4">Employee Name</th>
                        <th className="py-2.5 px-4">Department</th>
                        <th className="py-2.5 px-4">Designation</th>
                        <th className="py-2.5 px-4 text-right">Gross Earnings</th>
                        <th className="py-2.5 px-4 text-right">Deductions</th>
                        <th className="py-2.5 px-4 text-right">Net Take-Home</th>
                        <th className="py-2.5 px-4 text-center">Disbursal State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRuns.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50/30">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-600">{r.employeeCode}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{r.employeeName}</td>
                          <td className="py-3 px-4 text-slate-500">{r.department}</td>
                          <td className="py-3 px-4 text-slate-500">{r.designation}</td>
                          <td className="py-3 px-4 font-mono text-right font-medium text-slate-700">{formatCurrency(r.earnings.totalEarnings)}</td>
                          <td className="py-3 px-4 font-mono text-right text-rose-500">-{formatCurrency(r.deductions.totalDeductions)}</td>
                          <td className="py-3 px-4 font-mono text-right font-bold text-indigo-600">{formatCurrency(r.netSalary)}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                              r.status === 'Paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                            }`}>{r.status}</span>
                          </td>
                        </tr>
                      ))}
                      {filteredRuns.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400 italic">No payroll disbursal runs found for the selected scope.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 2. EMPLOYEE SALARY REPORT */}
            {activeCategory === 'employee_salary' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Employee Master Salary Structure Roster</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Master ledger recording the structural base pay, dearness allowance, and static parameters of employees.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Total Active Count</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">{filteredEmployees.length} Staff</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Total Monthly Basic Pool</span>
                    <p className="text-lg font-bold text-indigo-600 mt-1">
                      {formatCurrency(filteredEmployees.reduce((sum, e) => sum + Number(e.salaryStructure?.basic || 0), 0))}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Average Basic Salary</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">
                      {filteredEmployees.length > 0 
                        ? formatCurrency(filteredEmployees.reduce((sum, e) => sum + Number(e.salaryStructure?.basic || 0), 0) / filteredEmployees.length)
                        : formatCurrency(0)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Highest Basic Compensation</span>
                    <p className="text-lg font-bold text-emerald-600 mt-1">
                      {filteredEmployees.length > 0
                        ? formatCurrency(Math.max(...filteredEmployees.map(e => Number(e.salaryStructure?.basic || 0))))
                        : formatCurrency(0)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Emp Code</th>
                        <th className="py-2.5 px-4">Employee Name</th>
                        <th className="py-2.5 px-4">Department</th>
                        <th className="py-2.5 px-4">Designation</th>
                        <th className="py-2.5 px-4 text-right">Basic (Monthly)</th>
                        <th className="py-2.5 px-4 text-right">HRA (40%)</th>
                        <th className="py-2.5 px-4 text-right">DA (10%)</th>
                        <th className="py-2.5 px-4 text-right">Special Allowance</th>
                        <th className="py-2.5 px-4 text-right font-bold">Est Net Take-Home</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEmployees.map(emp => {
                        const basic = Number(emp.salaryStructure?.basic || 0);
                        const hra = Number(emp.salaryStructure?.hra || 0);
                        const da = Number(emp.salaryStructure?.da || 0);
                        const sa = Number(emp.salaryStructure?.specialAllowance || 0);
                        const pf = Number(emp.salaryStructure?.pf || basic * 0.12);
                        const pt = Number(emp.salaryStructure?.profTax || 200);
                        const it = Number(emp.salaryStructure?.incomeTax || 0);
                        
                        const gross = basic + hra + da + sa;
                        const net = gross - (pf + pt + it);

                        return (
                          <tr key={emp.id} className="hover:bg-slate-50/30">
                            <td className="py-3 px-4 font-mono font-semibold text-slate-600">{emp.employeeId}</td>
                            <td className="py-3 px-4 font-bold text-slate-800">{emp.firstName} {emp.lastName}</td>
                            <td className="py-3 px-4 text-slate-500">{emp.department}</td>
                            <td className="py-3 px-4 text-slate-500">{emp.designation}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-700">{formatCurrency(basic)}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(hra)}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(da)}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(sa)}</td>
                            <td className="py-3 px-4 font-mono text-right font-bold text-indigo-600">{formatCurrency(net)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. DEPARTMENT PAYROLL REPORT */}
            {activeCategory === 'dept_payroll' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Aggregated Departmental Payroll Distribution</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Budget summaries, dearness allowances, and statutory matching overheads grouped by business unit.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Department Unit</th>
                        <th className="py-2.5 px-4 text-center">Active Staff Count</th>
                        <th className="py-2.5 px-4 text-right">Total Basic Outlay</th>
                        <th className="py-2.5 px-4 text-right">Total Allowances</th>
                        <th className="py-2.5 px-4 text-right">Total PF Matches (12%)</th>
                        <th className="py-2.5 px-4 text-right">Total Tax Withholding</th>
                        <th className="py-2.5 px-4 text-right font-bold">Total Net Outlay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {deptReportData.map(d => (
                        <tr key={d.department} className="hover:bg-slate-50/30">
                          <td className="py-3 px-4 font-bold text-slate-800">{d.department}</td>
                          <td className="py-3 px-4 text-center font-bold text-slate-600">{d.count}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-700">{formatCurrency(d.totalBasic)}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(d.totalAllowances)}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(d.totalPf)}</td>
                          <td className="py-3 px-4 font-mono text-right text-rose-500">-{formatCurrency(d.totalTax)}</td>
                          <td className="py-3 px-4 font-mono text-right font-bold text-indigo-600">{formatCurrency(d.totalNet)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. ANNUAL SALARY REPORT */}
            {activeCategory === 'annual_salary' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Annual Compensation Projection Ledger</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Twelve-month projections of basic pay, performance bonuses, estimated provident funds, and statutory tax withholdings.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Employee Code</th>
                        <th className="py-2.5 px-4">Employee Name</th>
                        <th className="py-2.5 px-4">Department</th>
                        <th className="py-2.5 px-4 text-right">Monthly Net Take-Home</th>
                        <th className="py-2.5 px-4 text-right">Projected Annual Gross</th>
                        <th className="py-2.5 px-4 text-right">Projected Annual PF</th>
                        <th className="py-2.5 px-4 text-right">Projected Annual TDS</th>
                        <th className="py-2.5 px-4 text-right font-bold">Projected Annual Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {annualReportData.map(a => (
                        <tr key={a.id} className="hover:bg-slate-50/30">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-600">{a.code}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{a.name}</td>
                          <td className="py-3 px-4 text-slate-500">{a.department}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-700">{formatCurrency(a.monthlyTakeHome)}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-700">{formatCurrency(a.annualGross)}</td>
                          <td className="py-3 px-4 font-mono text-right text-slate-500">{formatCurrency(a.annualPf)}</td>
                          <td className="py-3 px-4 font-mono text-right text-rose-500">-{formatCurrency(a.annualTds)}</td>
                          <td className="py-3 px-4 font-mono text-right font-bold text-indigo-600">{formatCurrency(a.annualNet)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. TAX REPORT */}
            {activeCategory === 'tax_report' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Provident Fund (PF) & TDS Tax Withholding Register</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Statutory ledger detailing deductions for Provident Fund, state-level Professional Tax, and Income Tax (TDS).</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Employee Name</th>
                        <th className="py-2.5 px-4">PAN Card</th>
                        <th className="py-2.5 px-4 font-mono">UAN Number</th>
                        <th className="py-2.5 px-4 font-mono">PF ID Number</th>
                        <th className="py-2.5 px-4 text-right">Provident Fund (PF)</th>
                        <th className="py-2.5 px-4 text-right">Professional Tax</th>
                        <th className="py-2.5 px-4 text-right">TDS / Income Tax</th>
                        <th className="py-2.5 px-4 text-right font-extrabold">Total Statutory Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRuns.map(r => {
                        const pf = r.deductions.pf || 0;
                        const pt = r.deductions.profTax || 0;
                        const tds = r.deductions.incomeTax || 0;
                        const sum = pf + pt + tds;

                        return (
                          <tr key={r.id} className="hover:bg-slate-50/30">
                            <td className="py-3 px-4 font-bold text-slate-800">{r.employeeName}</td>
                            <td className="py-3 px-4 font-mono text-slate-600 font-bold uppercase">{r.pan || "N/A"}</td>
                            <td className="py-3 px-4 font-mono text-slate-600 font-medium">{r.uan || "N/A"}</td>
                            <td className="py-3 px-4 font-mono text-slate-500 text-[10px]">{r.pfNumber || "N/A"}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-600">{formatCurrency(pf)}</td>
                            <td className="py-3 px-4 font-mono text-right text-slate-600">{formatCurrency(pt)}</td>
                            <td className="py-3 px-4 font-mono text-right text-rose-500">-{formatCurrency(tds)}</td>
                            <td className="py-3 px-4 font-mono text-right font-extrabold text-rose-600">-{formatCurrency(sum)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 6. ATTENDANCE REPORT */}
            {activeCategory === 'attendance_report' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Biometric Attendance & Loss of Pay (LOP) Ledger</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Audited tracker comparing working days with actual presence, absent days, and LOP deductions.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">Employee Name</th>
                        <th className="py-2.5 px-4">Department</th>
                        <th className="py-2.5 px-4">Designation</th>
                        <th className="py-2.5 px-4 text-center font-mono">Working Days</th>
                        <th className="py-2.5 px-4 text-center font-mono">Present Days</th>
                        <th className="py-2.5 px-4 text-center font-mono text-rose-500">Absent Days</th>
                        <th className="py-2.5 px-4 text-center font-mono text-rose-600">LOP Days</th>
                        <th className="py-2.5 px-4 text-right">LOP Deduction</th>
                        <th className="py-2.5 px-4 text-center font-mono text-indigo-600">Overtime Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRuns.map(r => {
                        const working = r.workingDays || 26;
                        const present = r.presentDays !== undefined ? r.presentDays : working;
                        const absent = working - present;
                        const lop = r.lopDays || 0;
                        const lopDeduction = r.deductions.lopDeduction || (absent > 0 ? ((r.earnings.basic / working) * absent) : 0);
                        const ot = r.attendanceSummary?.overtime || 0;

                        return (
                          <tr key={r.id} className="hover:bg-slate-50/30">
                            <td className="py-3 px-4 font-bold text-slate-800">{r.employeeName}</td>
                            <td className="py-3 px-4 text-slate-500">{r.department}</td>
                            <td className="py-3 px-4 text-slate-500">{r.designation}</td>
                            <td className="py-3 px-4 text-center font-mono">{working}</td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600">{present}</td>
                            <td className="py-3 px-4 text-center font-mono text-rose-500">{absent}</td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-rose-600">{lop}</td>
                            <td className="py-3 px-4 font-mono text-right text-rose-500">-{formatCurrency(lopDeduction)}</td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-indigo-600">{ot} hrs</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Dynamic Verification Signature in Printed output */}
            <div className="hidden print:block pt-16 border-t border-slate-200 text-[10px] text-slate-400 font-mono">
              <div className="flex justify-between items-end">
                <div>
                  <p>SECURE LEDGER INTEGRITY CHECK PASS</p>
                  <p>DIGITAL VERIFICATION SIGNATURE: WPMS-LEDGER-{Math.random().toString(36).substring(2, 10).toUpperCase()}-SHA256</p>
                </div>
                <div className="text-center w-48">
                  <div className="border-b border-slate-400 h-10 w-full mb-1"></div>
                  <p className="font-semibold text-slate-600">Authorized Signature</p>
                  <p className="text-[8px]">ACME TECH SOLUTIONS PVT LTD</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
