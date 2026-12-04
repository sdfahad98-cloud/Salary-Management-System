import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye, 
  X, 
  CreditCard, 
  DollarSign, 
  Briefcase, 
  User as UserIcon,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Employee, SalaryStructure } from '../types';
import { useCurrency } from '../components/CurrencyContext';

interface EmployeeManagementProps {
  onSelectEmployeeForPayslip?: (emp: Employee) => void;
  setActiveTab?: (tab: string) => void;
}

export default function EmployeeManagement({ onSelectEmployeeForPayslip, setActiveTab }: EmployeeManagementProps) {
  const { formatCurrency } = useCurrency();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Search and Filter states
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [desgFilter, setDesgFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal Dialogs
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    employeeId: '',
    department: 'Engineering',
    designation: 'Senior Software Engineer',
    joiningDate: '',
    status: 'Active' as const,
    photoUrl: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branchName: '',
    basicSalary: 45000
  });

  // Load configuration details for lists
  const [depts, setDepts] = useState<string[]>(['Engineering', 'Human Resources', 'Sales & Marketing', 'Finance & Accounting']);
  const [desgs, setDesgs] = useState<string[]>(['Senior Software Engineer', 'Junior Software Engineer', 'HR Manager', 'Sales Executive', 'Payroll Accountant']);

  useEffect(() => {
    fetchEmployees();
  }, [page, search, deptFilter, desgFilter, statusFilter]);

  const fetchEmployees = async () => {
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
        department: deptFilter,
        designation: desgFilter,
        status: statusFilter
      });
      const res = await fetch(`/api/employees?${query.toString()}`);
      const payload = await res.json();
      setEmployees(payload.data || []);
      setTotalCount(payload.total || 0);
      setTotalPages(payload.totalPages || 1);
    } catch (e) {
      console.error("Error fetching employees:", e);
    }
  };

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setError(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      employeeId: `EMP-2026-00${employees.length + 1}`,
      department: 'Engineering',
      designation: 'Senior Software Engineer',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      photoUrl: '',
      bankName: 'Chase Bank',
      accountNumber: '',
      ifscCode: 'CHASUS33',
      branchName: 'Main Branch',
      basicSalary: 45000
    });
    setShowAddEditModal(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setIsEditMode(true);
    setError(null);
    setSelectedEmployee(emp);
    setFormData({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      phone: emp.phone,
      employeeId: emp.employeeId,
      department: emp.department,
      designation: emp.designation,
      joiningDate: emp.joiningDate,
      status: emp.status as any,
      photoUrl: emp.photoUrl || '',
      bankName: emp.bankName,
      accountNumber: emp.accountNumber,
      ifscCode: emp.ifscCode,
      branchName: emp.branchName,
      basicSalary: emp.salaryStructure.basic
    });
    setShowAddEditModal(true);
  };

  const handleViewEmployee = async (empId: string) => {
    try {
      const res = await fetch(`/api/employees/${empId}`);
      const data = await res.json();
      setSelectedEmployee(data.employee);
      setShowViewModal(true);
    } catch (e) {
      console.error("Failed to load full profile:", e);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm("Are you absolutely sure you want to remove this employee? This will permanently delete their payroll records and lock their portal access.")) return;
    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Deletion failed.");
      setSuccess("Employee deleted successfully.");
      fetchEmployees();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Dynamic standard formula breakdown based on sliders
    const basic = Number(formData.basicSalary);
    const salaryStructure: SalaryStructure = {
      basic,
      hra: Math.round(basic * 0.4),
      da: Math.round(basic * 0.1),
      ta: Math.round(basic * 0.05),
      bonus: 0,
      incentives: 0,
      pf: Math.round(basic * 0.12),
      esi: Math.round(basic * 0.0075),
      profTax: 200,
      incomeTax: Math.round(basic * 0.1)
    };

    const payload = {
      ...formData,
      salaryStructure
    };

    try {
      let url = '/api/employees';
      let method = 'POST';

      if (isEditMode && selectedEmployee) {
        url = `/api/employees/${selectedEmployee.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save operation failed.");

      setSuccess(`Employee profile ${isEditMode ? 'updated' : 'created'} successfully.`);
      setShowAddEditModal(false);
      fetchEmployees();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">Employee Registry Directory</h2>
          <p className="text-xs text-slate-400 mt-1">Configure profile details, statutory tax calculations, and bank routes.</p>
        </div>
        <button
          id="add-employee-trigger"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.98] transition-all"
        >
          <Plus size={15} />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
          <CheckCircle size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Filters and Search toolbar */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
          <input
            id="emp-search-input"
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email, code..."
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none transition-all"
          />
        </div>

        {/* Dept filter */}
        <div>
          <select
            id="emp-dept-filter"
            value={deptFilter}
            onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs text-slate-600 focus:border-indigo-500 focus:bg-white outline-none"
          >
            <option value="All">All Departments</option>
            {depts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            id="emp-status-filter"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs text-slate-600 focus:border-indigo-500 focus:bg-white outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>

        {/* Summary counter label */}
        <div className="flex items-center justify-end pr-2 text-xs text-slate-400 font-medium">
          <span>Found {totalCount} matching records</span>
        </div>

      </div>

      {/* Main Employee Grid List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="py-3 px-6">Employee ID / Name</th>
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Designation</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Basic Salary</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-semibold">
                    No matching employee records found in this tenant context.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 font-semibold text-indigo-600 uppercase">
                          {emp.firstName.substring(0, 1)}{emp.lastName.substring(0, 1)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{emp.firstName} {emp.lastName}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{emp.employeeId} • {emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-slate-600 font-medium">{emp.department}</td>
                    <td className="py-3.5 px-6 text-slate-500">{emp.designation}</td>
                    <td className="py-3.5 px-6">
                      <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold rounded-full ${
                        emp.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                        emp.status === 'On Leave' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                        'bg-slate-150 text-slate-500'
                      }`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-slate-700">
                      {formatCurrency(emp.salaryStructure.basic)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex justify-end gap-1.5">
                        
                        {/* Profile view */}
                        <button
                          onClick={() => handleViewEmployee(emp.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                          title="View Profile Details"
                        >
                          <Eye size={15} />
                        </button>

                        {/* Edit profile */}
                        <button
                          onClick={() => handleOpenEdit(emp)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                          title="Edit Profile"
                        >
                          <Edit size={15} />
                        </button>

                        {/* Delete profile */}
                        <button
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Delete Employee"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-6 py-4 flex items-center justify-between">
            <span className="text-xs text-slate-400">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="px-3 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="px-3 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DIALOG MODAL: ADD / EDIT EMPLOYEE */}
      {showAddEditModal && (
        <div id="add-edit-employee-modal" className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">{isEditMode ? 'Edit Employee Profile' : 'Add New Employee Record'}</h3>
                <p className="text-xs text-slate-400">Configure corporate identity, tax slabs, and bank accounts.</p>
              </div>
              <button onClick={() => setShowAddEditModal(false)} className="rounded-lg p-1 hover:bg-slate-50 text-slate-400"><X size={18} /></button>
            </div>

            {error && (
              <div className="mx-6 mt-4 flex gap-3 rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs font-semibold text-rose-800">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Modal Form scroll container */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* SECTION: PERSONAL INFORMATION */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1 flex items-center gap-1.5">
                  <UserIcon size={12} />
                  <span>Personal Details</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">First Name *</label>
                    <input
                      id="form-emp-firstname"
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Last Name *</label>
                    <input
                      id="form-emp-lastname"
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Office Code ID *</label>
                    <input
                      id="form-emp-code"
                      type="text"
                      value={formData.employeeId}
                      onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Primary Email *</label>
                    <input
                      id="form-emp-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="employee@corp.com"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone Number</label>
                    <input
                      id="form-emp-phone"
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: WORK ASSIGNMENT */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1 flex items-center gap-1.5">
                  <Briefcase size={12} />
                  <span>Work & Assignment</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Department</label>
                    <select
                      id="form-emp-dept"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    >
                      {depts.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Designation</label>
                    <select
                      id="form-emp-desg"
                      value={formData.designation}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    >
                      {desgs.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Date Joined</label>
                    <input
                      id="form-emp-joining"
                      type="date"
                      value={formData.joiningDate}
                      onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Duty Status</label>
                    <select
                      id="form-emp-status"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="On Leave">On Leave</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION: BANK DISBURSEMENT ROUTE */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1 flex items-center gap-1.5">
                  <CreditCard size={12} />
                  <span>Bank Route Details</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Bank Name</label>
                    <input
                      id="form-emp-bankname"
                      type="text"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      placeholder="Chase Bank, NA"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Account Number</label>
                    <input
                      id="form-emp-bankacc"
                      type="text"
                      value={formData.accountNumber}
                      onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                      placeholder="1234567890"
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">IFSC / Transit routing</label>
                    <input
                      id="form-emp-bankifsc"
                      type="text"
                      value={formData.ifscCode}
                      onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value })}
                      className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs focus:bg-white outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: BASIC SALARY COMPONENT (SLIDER) */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-bold text-indigo-600 tracking-wider uppercase border-b border-slate-50 pb-1 flex items-center gap-1.5">
                  <DollarSign size={12} />
                  <span>Salary Component Matrix (Automatic Tax Integration)</span>
                </h4>
                <div className="bg-slate-50 rounded-2xl p-4.5 border border-slate-150 space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-700">Basic Monthly Base Salary</label>
                    <span className="text-sm font-bold text-indigo-600">{formatCurrency(formData.basicSalary)}</span>
                  </div>
                  <input
                    id="form-emp-salary-slider"
                    type="range"
                    min={20000}
                    max={150000}
                    step={1000}
                    value={formData.basicSalary}
                    onChange={(e) => setFormData({ ...formData, basicSalary: Number(e.target.value) })}
                    className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                  />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-[10px] text-slate-400 font-mono">
                    <div>
                      <span>HRA (40%):</span>
                      <p className="font-bold text-slate-600 mt-0.5">{formatCurrency(formData.basicSalary * 0.4)}</p>
                    </div>
                    <div>
                      <span>DA (10%):</span>
                      <p className="font-bold text-slate-600 mt-0.5">{formatCurrency(formData.basicSalary * 0.1)}</p>
                    </div>
                    <div>
                      <span>PF Deduction (12%):</span>
                      <p className="font-bold text-rose-500 mt-0.5">-{formatCurrency(formData.basicSalary * 0.12)}</p>
                    </div>
                    <div>
                      <span>ESI Medical (0.75%):</span>
                      <p className="font-bold text-rose-500 mt-0.5">-{formatCurrency(formData.basicSalary * 0.0075)}</p>
                    </div>
                  </div>
                </div>
              </div>

            </form>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3.5 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowAddEditModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                id="form-submit-btn"
                onClick={handleSubmit}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.98]"
              >
                {isEditMode ? 'Save Changes' : 'Create Profile'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* DIALOG MODAL: VIEW EMPLOYEE DETAILS CARD */}
      {showViewModal && selectedEmployee && (
        <div id="view-employee-modal" className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-550">
              <h3 className="font-display font-bold text-slate-900 text-sm">Employee Profile Details</h3>
              <button onClick={() => setShowViewModal(false)} className="rounded-lg p-1 hover:bg-slate-50 text-slate-400"><X size={18} /></button>
            </div>

            <div className="p-6 md:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
              
              {/* Profile Card Header */}
              <div className="flex flex-col sm:flex-row items-center gap-5 border-b border-slate-100 pb-6">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-600 text-2xl border border-indigo-150">
                  {selectedEmployee.firstName.substring(0,1)}{selectedEmployee.lastName.substring(0,1)}
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <h4 className="text-lg font-bold text-slate-900">{selectedEmployee.firstName} {selectedEmployee.lastName}</h4>
                  <p className="text-xs text-indigo-600 font-semibold">{selectedEmployee.designation} • {selectedEmployee.department}</p>
                  <p className="text-[10px] text-slate-400 font-mono">ID Code: {selectedEmployee.employeeId} | Joined: {selectedEmployee.joiningDate}</p>
                </div>
              </div>

              {/* Personal Details Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs border-b border-slate-100 pb-6">
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-1">Email Coordinates</p>
                  <p className="text-slate-800 font-medium">{selectedEmployee.email}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-1">Phone Number</p>
                  <p className="text-slate-800 font-medium">{selectedEmployee.phone || "Not Supplied"}</p>
                </div>
              </div>

              {/* Bank Router Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs border-b border-slate-100 pb-6">
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-1">Disbursing Bank</p>
                  <p className="text-slate-800 font-medium">{selectedEmployee.bankName || "Not Configured"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-1">Account Route Number</p>
                  <p className="text-slate-800 font-medium font-mono">{selectedEmployee.accountNumber || "Not Configured"}</p>
                </div>
              </div>

              {/* Salary Components Breakdown */}
              <div>
                <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-3">Statutory Salary structure breakdown</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl text-[11px]">
                  <div>
                    <span className="text-slate-400">Basic Wage:</span>
                    <p className="font-bold text-slate-700 font-mono mt-0.5">{formatCurrency(selectedEmployee.salaryStructure.basic)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">HRA Allowance:</span>
                    <p className="font-bold text-slate-700 font-mono mt-0.5">{formatCurrency(selectedEmployee.salaryStructure.hra)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">DA Cost:</span>
                    <p className="font-bold text-slate-700 font-mono mt-0.5">{formatCurrency(selectedEmployee.salaryStructure.da)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">TA Transport:</span>
                    <p className="font-bold text-slate-700 font-mono mt-0.5">{formatCurrency(selectedEmployee.salaryStructure.ta)}</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
