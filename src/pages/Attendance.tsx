import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Search, 
  Upload, 
  Save, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  FileSpreadsheet,
  Info
} from 'lucide-react';
import { Employee, AttendanceStatus } from '../types';

export default function Attendance() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Biometric CSV pasting state
  const [csvText, setCsvText] = useState('');
  const [showCsvImporter, setShowCsvImporter] = useState(false);

  // Load holidays
  const [holidays, setHolidays] = useState<any[]>([]);

  useEffect(() => {
    fetchDailyAttendance();
    fetchHolidays();
  }, [targetDate]);

  const fetchDailyAttendance = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/attendance?date=${targetDate}`);
      const data = await res.json();
      setAttendanceRecords(data);
    } catch (e) {
      console.error("Error loading attendance records:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchHolidays = async () => {
    try {
      const res = await fetch(`/api/settings`);
      const data = await res.json();
      setHolidays(data.holidays || []);
    } catch (e) {
      console.error("Error loading holiday configurations:", e);
    }
  };

  const handleStatusChange = (empId: string, status: AttendanceStatus) => {
    setAttendanceRecords(records => 
      records.map(rec => {
        if (rec.employeeId === empId) {
          let clockIn = '';
          let clockOut = '';
          let totalHours = 0;

          if (status === 'Present') {
            clockIn = '09:00';
            clockOut = '18:00';
            totalHours = 9;
          } else if (status === 'Late') {
            clockIn = '09:45';
            clockOut = '18:00';
            totalHours = 8.25;
          } else if (status === 'Half Day') {
            clockIn = '09:00';
            clockOut = '13:00';
            totalHours = 4;
          }

          return { ...rec, status, clockIn, clockOut, totalHours };
        }
        return rec;
      })
    );
  };

  const handleMarkAllPresent = () => {
    setAttendanceRecords(records => 
      records.map(rec => ({
        ...rec,
        status: 'Present',
        clockIn: '09:00',
        clockOut: '18:00',
        totalHours: 9
      }))
    );
    setSuccess("Marked all active employees as Present. Don't forget to Save Logs!");
  };

  const handleSaveAttendance = async () => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: attendanceRecords })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess("Daily attendance logs compiled and saved successfully.");
      fetchDailyAttendance();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCsvBiometricsImport = async () => {
    setError(null);
    setSuccess(null);
    if (!csvText) {
      setError("Please paste biometric CSV lines first.");
      return;
    }

    try {
      const res = await fetch('/api/attendance/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText, date: targetDate })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(data.message);
      setCsvText('');
      setShowCsvImporter(false);
      fetchDailyAttendance();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 font-sans">Biometric Attendance Manager</h2>
          <p className="text-xs text-slate-400 mt-1">Audit office logs, register leaf applications, or process biometric batch exports.</p>
        </div>
        <div className="flex gap-2.5">
          <button
            id="csv-import-trigger"
            onClick={() => setShowCsvImporter(!showCsvImporter)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-xs px-4 py-2.5 shadow-sm active:scale-[0.98] transition-all"
          >
            <Upload size={14} />
            <span>Import Biometrics CSV</span>
          </button>
          <button
            id="mark-all-present-btn"
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs px-4 py-2.5 shadow-sm active:scale-[0.98] transition-all"
          >
            <span>Mark All Present</span>
          </button>
        </div>
      </div>

      {/* Success/Error Alerts */}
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

      {/* Paste Biometrics CSV Panel */}
      {showCsvImporter && (
        <div id="csv-importer-panel" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-md space-y-4 animate-in slide-in-from-top-3 duration-200">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-display font-bold text-slate-900 text-xs">Biometric Logger CSV Parser</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Paste CSV text below using format: EmployeeCode,Status (e.g. EMP-2026-001,Present)</p>
            </div>
            <button onClick={() => setShowCsvImporter(false)} className="text-xs text-slate-400 hover:text-slate-600 font-bold">Close</button>
          </div>
          
          <textarea
            id="csv-textarea"
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="EMP-2026-001,Present&#10;EMP-2026-002,Late&#10;EMP-2026-003,Absent"
            className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 px-4 text-xs font-mono focus:border-indigo-500 focus:bg-white outline-none"
          />

          <button
            id="csv-import-submit"
            onClick={handleCsvBiometricsImport}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4.5 py-2.5 transition-all shadow-md shadow-indigo-600/10"
          >
            Process Biometrics List
          </button>
        </div>
      )}

      {/* Date filter bar */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        <div className="flex items-center gap-3">
          <CalendarIcon size={16} className="text-indigo-500" />
          <span className="text-xs font-bold text-slate-700">Target Log Date:</span>
        </div>
        <div className="md:col-span-2">
          <input
            id="attendance-date-input"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="rounded-xl border border-slate-150 bg-slate-50 py-2 px-3.5 text-xs text-slate-600 focus:border-indigo-500 focus:bg-white outline-none w-full max-w-xs font-mono"
          />
        </div>
        <div className="text-right text-xs font-semibold text-indigo-600 font-mono">
          Weekend Rules: Sat & Sun Off
        </div>
      </div>

      {/* Attendance Log Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="py-3 px-6">Employee ID / Name</th>
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Current Status</th>
                <th className="py-3 px-6">Clock-In Time</th>
                <th className="py-3 px-6">Clock-Out Time</th>
                <th className="py-3 px-6">Hours Logged</th>
                <th className="py-3 px-6 text-right">Duty Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold">
                    Compiling daily biometric records...
                  </td>
                </tr>
              ) : attendanceRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold">
                    No active employees registered inside system. Establish registry list first.
                  </td>
                </tr>
              ) : (
                attendanceRecords.map((rec) => (
                  <tr key={rec.employeeId} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-3 px-6">
                      <div>
                        <p className="font-bold text-slate-800">{rec.employeeName}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{rec.employeeCode}</p>
                      </div>
                    </td>
                    <td className="py-3 px-6 text-slate-500">{rec.department}</td>
                    <td className="py-3 px-6">
                      <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold rounded-full ${
                        rec.status === 'Present' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                        rec.status === 'Late' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                        rec.status === 'Half Day' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                        rec.status === 'On Leave' ? 'bg-purple-50 text-purple-600 border border-purple-100' :
                        'bg-rose-50 text-rose-600 border border-rose-100'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 font-mono font-medium text-slate-600">{rec.clockIn || '--:--'}</td>
                    <td className="py-3 px-6 font-mono font-medium text-slate-600">{rec.clockOut || '--:--'}</td>
                    <td className="py-3 px-6 font-mono font-bold text-slate-700">
                      {rec.totalHours ? `${rec.totalHours} hrs` : '0 hrs'}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <select
                        id={`status-select-${rec.employeeId}`}
                        value={rec.status}
                        onChange={(e) => handleStatusChange(rec.employeeId, e.target.value as any)}
                        className="rounded-lg border border-slate-200 bg-white py-1 px-2.5 text-[11px] font-medium text-slate-600 outline-none"
                      >
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Half Day">Half Day</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer controls */}
        {attendanceRecords.length > 0 && (
          <div className="border-t border-slate-100 px-6 py-4 flex items-center justify-end">
            <button
              id="save-attendance-btn"
              onClick={handleSaveAttendance}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 shadow-md shadow-indigo-600/10 active:scale-[0.98] transition-all"
            >
              <Save size={14} />
              <span>Save attendance logs</span>
            </button>
          </div>
        )}
      </div>

      {/* Holiday Calendar Matrix */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-display font-bold text-slate-900 text-xs">Company Holiday Calendar</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Statutory corporate holidays registered for calculation exclusion.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-medium text-slate-600">
          {holidays.map((hol) => (
            <div key={hol.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <p className="text-[10px] text-slate-400 font-mono font-semibold">{hol.date}</p>
              <p className="text-slate-800 font-semibold">{hol.name}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
