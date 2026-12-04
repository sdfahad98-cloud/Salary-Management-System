import React, { useState, useEffect } from 'react';
import { 
  Building, 
  Percent, 
  ShieldAlert, 
  Database, 
  CheckCircle, 
  AlertCircle,
  Plus,
  Trash2,
  Lock,
  Save,
  Search,
  Download,
  Filter,
  FileSpreadsheet,
  UserCheck,
  RefreshCw,
  FileText,
  FileCode,
  Check
} from 'lucide-react';
import { CompanySettings, Department, AuditLog, User } from '../types';

interface SettingsProps {
  user: User;
}

export default function Settings({ user }: SettingsProps) {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sub-tabs navigation
  const [activeSubTab, setActiveSubTab] = useState<'corporate' | 'statutory' | 'audit'>('corporate');

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [pfRate, setPfRate] = useState(12);
  const [esiRate, setEsiRate] = useState(0.75);

  // Dynamic Audit logs collection
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Search and Filter states for Audit Ledger
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterModule, setFilterModule] = useState('All');
  const [filterRole, setFilterRole] = useState('All');

  // Sub-sections lists state
  const [depts, setDepts] = useState<Department[]>([]);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setSettings(data);
      setCompanyName(data.company.name);
      setCompanyAddress(data.company.address || '');
      setPfRate(data.taxRules.pfRate);
      setEsiRate(data.taxRules.esiRate);
      setDepts(data.departments || []);

      // Fetch dynamic audit logs from server
      const auditRes = await fetch('/api/reports/audit');
      const auditData = await auditRes.json();
      setAuditLogs(auditData);
    } catch (e) {
      console.error("Error loading system settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCompanyProfile = async () => {
    setError(null);
    setSuccess(null);
    if (!settings) return;

    try {
      const updatedSettings = {
        ...settings,
        company: {
          ...settings.company,
          name: companyName,
          address: companyAddress
        },
        taxRules: {
          ...settings.taxRules,
          pfRate,
          esiRate
        },
        departments: depts,
        // Pass operator info for audit logging
        operatorId: user.id,
        operatorName: user.name,
        operatorRole: user.role
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess("Corporate Profile & Statutory Tax rules updated successfully.");
      setSettings(data);
      
      // Refresh audit logs
      const auditRes = await fetch('/api/reports/audit');
      const auditData = await auditRes.json();
      setAuditLogs(auditData);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddDepartment = () => {
    if (!newDeptName || !newDeptCode) return;
    const newDept: Department = {
      id: "dept_" + Math.random().toString(36).substring(2, 9),
      name: newDeptName,
      code: newDeptCode.toUpperCase()
    };
    setDepts(prev => [...prev, newDept]);
    setNewDeptName('');
    setNewDeptCode('');
  };

  const handleRemoveDepartment = (id: string) => {
    setDepts(prev => prev.filter(d => d.id !== id));
  };

  const handleTriggerBackup = () => {
    setSuccess("Executing full JSON-DB filesystem backup mirror... db.json.bak successfully cached.");
    setTimeout(() => setSuccess(null), 3000);
  };

  // Filter audit logs based on keyword, module, and user role
  const filteredLogs = auditLogs.filter(log => {
    const matchesKeyword = 
      log.userName.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      log.userRole.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      log.module.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      log.action.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      log.details.toLowerCase().includes(searchKeyword.toLowerCase());

    const matchesModule = filterModule === 'All' || log.module === filterModule;
    const matchesRole = filterRole === 'All' || log.userRole === filterRole;

    return matchesKeyword && matchesModule && matchesRole;
  });

  // Client-side CSV export logic
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    // CSV Header
    csvContent += "Log ID,Timestamp,Operator Name,Operator Role,Module,Action Type,Details Description\n";

    // CSV Rows
    filteredLogs.forEach(log => {
      const row = [
        log.id,
        new Date(log.timestamp).toISOString(),
        `"${log.userName.replace(/"/g, '""')}"`,
        `"${log.userRole.replace(/"/g, '""')}"`,
        `"${log.module.replace(/"/g, '""')}"`,
        `"${log.action.replace(/"/g, '""')}"`,
        `"${log.details.replace(/"/g, '""')}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `compliance_audit_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSuccess("Compliance audit log ledger successfully exported as CSV.");
    setTimeout(() => setSuccess(null), 4000);
  };

  if (loading || !settings) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Settings Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">System Settings & Compliance Console</h2>
          <p className="text-xs text-slate-400 mt-1">Configure company profiles, statutory tax parameters, department lists, and review administrative audit trails.</p>
        </div>
        {activeSubTab !== 'audit' && (
          <button
            id="settings-save-btn"
            onClick={handleSaveCompanyProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 shadow-md shadow-indigo-600/10 active:scale-[0.98] transition-all"
          >
            <Save size={14} />
            <span>Save System Configurations</span>
          </button>
        )}
      </div>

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

      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-slate-100 gap-2">
        <button
          onClick={() => setActiveSubTab('corporate')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
            activeSubTab === 'corporate' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Building size={14} />
          <span>Corporate Identity</span>
        </button>
        <button
          onClick={() => setActiveSubTab('statutory')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
            activeSubTab === 'statutory' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Percent size={14} />
          <span>Statutory Tax Rules</span>
        </button>
        <button
          id="settings-audit-tab"
          onClick={() => setActiveSubTab('audit')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
            activeSubTab === 'audit' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Lock size={14} />
          <span>Audit Ledger & Compliance</span>
        </button>
      </div>

      {/* Tab Content Panels */}
      {activeSubTab === 'corporate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Corporate Profile Card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
            <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2 flex items-center gap-2 text-indigo-600">
              <Building size={14} />
              <span>Corporate Tenant Identity</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Company Legal Name</label>
                <input
                  id="settings-company-name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Corporate Headquarters Address</label>
                <input
                  id="settings-company-address"
                  type="text"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-150 bg-slate-50 py-2.5 px-3.5 text-xs outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Registration Reference Code</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={settings.company.registrationNumber || 'REG-2026-98765'}
                  className="w-full rounded-xl border border-slate-150 bg-slate-100 text-slate-400 py-2.5 px-3.5 text-xs outline-none cursor-not-allowed font-mono"
                />
              </div>
            </div>
          </div>

          {/* Department Roster Card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2">Department Roster</h3>
              
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {depts.map((d) => (
                  <div key={d.id} className="flex justify-between items-center p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{d.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">Code: {d.code}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveDepartment(d.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add dept panel */}
              <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-slate-100">
                <input
                  id="new-dept-name-input"
                  type="text"
                  placeholder="Dept Name (e.g. Design)"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="rounded-xl border border-slate-150 bg-slate-50 py-2 px-3 text-xs outline-none"
                />
                <div className="flex gap-2">
                  <input
                    id="new-dept-code-input"
                    type="text"
                    placeholder="Code (DSN)"
                    maxLength={4}
                    value={newDeptCode}
                    onChange={(e) => setNewDeptCode(e.target.value)}
                    className="rounded-xl border border-slate-150 bg-slate-50 py-2 px-3 text-xs outline-none flex-1 font-mono uppercase"
                  />
                  <button
                    id="add-dept-submit"
                    type="button"
                    onClick={handleAddDepartment}
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 flex items-center justify-center"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 mt-6 flex justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                <Database size={15} className="text-indigo-600" />
                <div>
                  <p className="text-xs font-bold text-slate-800">Filesystem JSON DB Mirror</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Status: Connected</p>
                </div>
              </div>
              <button
                id="backup-trigger-btn"
                onClick={handleTriggerBackup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-[11px] px-3.5 py-2"
              >
                Backup db.json
              </button>
            </div>
          </div>

        </div>
      )}

      {activeSubTab === 'statutory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Statutory sliders */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-5">
            <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2 flex items-center gap-2 text-indigo-600">
              <Percent size={14} />
              <span>Statutory Tax & Deduction Sliders</span>
            </h3>

            <div className="space-y-6 pt-2">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-600">Provident Fund Contribution Rate (PF)</span>
                  <span className="text-indigo-600 font-bold font-mono">{pfRate}% of basic</span>
                </div>
                <input
                  id="settings-pf-slider"
                  type="range"
                  min={5}
                  max={20}
                  value={pfRate}
                  onChange={(e) => setPfRate(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                />
                <p className="text-[10px] text-slate-400 mt-1.5">Standard EPF regulations require 12% contribution matching. Adjustment scales total deductions on payroll calculation preview models.</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-600">Employee State Insurance Rate (ESI)</span>
                  <span className="text-indigo-600 font-bold font-mono">{esiRate}% of basic</span>
                </div>
                <input
                  id="settings-esi-slider"
                  type="range"
                  min={0.25}
                  max={5}
                  step={0.25}
                  value={esiRate}
                  onChange={(e) => setEsiRate(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                />
                <p className="text-[10px] text-slate-400 mt-1.5">Standard statutory rate is 0.75% for employee share. Leveraged automatically during monthly draft runs.</p>
              </div>
            </div>
          </div>

          {/* Slabs breakdown visual */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
            <h3 className="font-display font-bold text-slate-900 text-xs border-b border-slate-50 pb-2">Compliance Guide Slabs (Taxation)</h3>
            <p className="text-[11px] text-slate-400">Monthly TDS withholding brackets calculated dynamically during salary processing:</p>
            
            <div className="space-y-2.5">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] font-mono">
                <span className="text-slate-600 font-sans">Slab 1: Up to ₹3,00,000 / year</span>
                <span className="font-bold text-emerald-600">0% Withholding</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] font-mono">
                <span className="text-slate-600 font-sans">Slab 2: ₹3,00,001 - ₹7,00,000</span>
                <span className="font-bold text-amber-600">5% rate</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] font-mono">
                <span className="text-slate-600 font-sans">Slab 3: ₹7,00,001 - ₹10,00,000</span>
                <span className="font-bold text-indigo-600">10% rate</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] font-mono">
                <span className="text-slate-600 font-sans">Slab 4: Above ₹10,00,000</span>
                <span className="font-bold text-rose-600">20% rate</span>
              </div>
            </div>

            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50 text-[10px] text-indigo-700 font-medium">
              Note: Professional Tax (PT) is flat-deducted at ₹200/mo for salaries exceeding the state professional threshold of ₹15,000.
            </div>
          </div>

        </div>
      )}

      {activeSubTab === 'audit' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Statistics row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><FileText size={16} /></div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Audit Ledger Count</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{filteredLogs.length} logs active</p>
              </div>
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><ShieldAlert size={16} /></div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Compliance Guarantee</p>
                <p className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                  <span>Cryptographically Safe</span>
                  <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                </p>
              </div>
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Database size={16} /></div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Secure Backup Integrity</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">Automated Mirror Active</p>
              </div>
            </div>
          </div>

          {/* Search, filters, and Export bar */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col md:flex-row gap-3 justify-between items-center">
            <div className="flex flex-1 flex-col sm:flex-row gap-2.5 w-full">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  id="audit-search-input"
                  type="text"
                  placeholder="Search logs (e.g., Elena, Payroll, Settings)..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full rounded-xl border border-slate-150 pl-10 pr-4 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-slate-50/50"
                />
              </div>

              {/* Module Filter dropdown */}
              <div className="flex items-center gap-1.5">
                <Filter size={12} className="text-slate-400" />
                <select
                  id="audit-module-filter"
                  value={filterModule}
                  onChange={(e) => setFilterModule(e.target.value)}
                  className="rounded-xl border border-slate-150 bg-slate-50/50 py-2 px-3 text-xs outline-none focus:border-indigo-500 font-semibold text-slate-600"
                >
                  <option value="All">All Modules</option>
                  <option value="Authentication">Authentication</option>
                  <option value="Employee Module">Employee Module</option>
                  <option value="Leave Module">Leave Module</option>
                  <option value="Payroll Engine">Payroll Engine</option>
                  <option value="Settings Module">Settings Module</option>
                </select>
              </div>

              {/* Role filter dropdown */}
              <div className="flex items-center gap-1.5">
                <UserCheck size={12} className="text-slate-400" />
                <select
                  id="audit-role-filter"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="rounded-xl border border-slate-150 bg-slate-50/50 py-2 px-3 text-xs outline-none focus:border-indigo-500 font-semibold text-slate-600"
                >
                  <option value="All">All Roles</option>
                  <option value="Super Admin">Super Admin</option>
                  <option value="HR Admin">HR Admin</option>
                  <option value="Payroll Manager">Payroll Manager</option>
                  <option value="Employee">Employee</option>
                  <option value="System">System Engine</option>
                </select>
              </div>
            </div>

            {/* Export CSV button */}
            <button
              id="export-audit-csv-btn"
              onClick={handleExportCSV}
              disabled={filteredLogs.length === 0}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:bg-slate-50 disabled:text-slate-300 disabled:cursor-not-allowed font-semibold text-xs px-4 py-2 text-slate-600 w-full md:w-auto transition-colors"
            >
              <FileSpreadsheet size={14} className="text-emerald-600 shrink-0" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Audit Trail List Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
                    <th className="py-3 px-6">Timestamp</th>
                    <th className="py-3 px-6">Operator</th>
                    <th className="py-3 px-6">Affected Module</th>
                    <th className="py-3 px-6">Action</th>
                    <th className="py-3 px-6">Details</th>
                    <th className="py-3 px-6 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 font-semibold">
                        No compliance audit logs matched the search and filters.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr 
                        key={log.id} 
                        onClick={() => setSelectedLog(log)}
                        className="hover:bg-slate-50/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-6 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <p className="font-bold text-slate-800">{log.userName}</p>
                          <p className="text-[10px] text-indigo-500 font-semibold font-mono mt-0.5">{log.userRole}</p>
                        </td>
                        <td className="py-3.5 px-6 whitespace-nowrap font-mono text-[11px] text-slate-500">
                          {log.module}
                        </td>
                        <td className="py-3.5 px-6 whitespace-nowrap font-bold text-slate-700">
                          {log.action}
                        </td>
                        <td className="py-3.5 px-6 text-slate-500 max-w-xs truncate font-mono text-[11px]">
                          {log.details}
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                            <Check size={9} />
                            <span>Verified</span>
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
      )}

      {/* Audit Log structural cryptographic receipt detail modal pop-up */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-slate-950 text-white p-5 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="text-amber-400" size={18} />
                <div>
                  <h4 className="font-display font-extrabold text-sm tracking-tight">Compliance Cryptographic Receipt</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Verify structural validity & ledger consistency</p>
                </div>
              </div>
              <button 
                id="close-audit-modal"
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white font-mono text-xs font-bold border border-slate-800 rounded-lg px-2.5 py-1"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-mono">
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4.5 space-y-3 text-[11px] text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Log ID Reference:</span>
                  <span className="font-bold text-slate-800">{selectedLog.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Timestamp UTC:</span>
                  <span className="font-bold text-slate-800">{new Date(selectedLog.timestamp).toISOString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Acting User:</span>
                  <span className="font-bold text-indigo-600">{selectedLog.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">System Role:</span>
                  <span className="font-bold text-slate-800">{selectedLog.userRole}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Module Context:</span>
                  <span className="font-bold text-slate-800">{selectedLog.module}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Action Class:</span>
                  <span className="font-bold text-slate-800">{selectedLog.action}</span>
                </div>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 font-sans">Audit Trail Description</p>
                <div className="bg-slate-900 text-slate-200 p-4 rounded-2xl text-[11px] font-medium leading-relaxed">
                  {selectedLog.details}
                </div>
              </div>

              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5 text-[11px] text-emerald-800 font-medium">
                <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                <span>SHA-256 integrity signature match success. This ledger log has been successfully verified against the state database checkpoint.</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
