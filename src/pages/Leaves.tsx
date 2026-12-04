import React, { useState, useEffect } from 'react';
import { 
  Inbox, 
  Check, 
  X, 
  HelpCircle, 
  AlertCircle, 
  CheckCircle,
  Calendar,
  MessageSquare
} from 'lucide-react';
import { LeaveApplication } from '../types';

export default function Leaves() {
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Review Dialog popup
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [activeLeave, setActiveLeave] = useState<LeaveApplication | null>(null);
  const [comments, setComments] = useState('');

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaves');
      const data = await res.json();
      setLeaves(data);
    } catch (e) {
      console.error("Error loading leave applications:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReview = (leave: LeaveApplication) => {
    setActiveLeave(leave);
    setComments('');
    setError(null);
    setShowReviewModal(true);
  };

  const submitReview = async (status: 'Approved' | 'Rejected') => {
    if (!activeLeave) return;
    setError(null);
    setSuccess(null);
    
    try {
      const res = await fetch(`/api/leaves/${activeLeave.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          comments,
          reviewerName: 'Michael Chang' // Mock reviewer (HR Manager)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Review submission failed.");

      setSuccess(`Leave request for ${activeLeave.employeeName} marked as ${status} successfully.`);
      setShowReviewModal(false);
      fetchLeaves();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredLeaves = leaves.filter(l => filter === 'All' || l.status === filter);

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">Leave Application Worklist</h2>
          <p className="text-xs text-slate-400 mt-1">Review staff absences, audit balances, and log comments.</p>
        </div>
        <div className="flex gap-2 bg-slate-50 border border-slate-150 p-1.5 rounded-xl">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map(tab => (
            <button
              key={tab}
              id={`leave-filter-${tab}`}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === tab 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Success banner */}
      {success && (
        <div className="flex gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
          <CheckCircle size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Leaves applications display list */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="py-3 px-6">Employee Name</th>
                <th className="py-3 px-6">Leave Type</th>
                <th className="py-3 px-6">Duration Dates</th>
                <th className="py-3 px-6">Days Requested</th>
                <th className="py-3 px-6">Reason Given</th>
                <th className="py-3 px-6">Current Status</th>
                <th className="py-3 px-6 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold">
                    Parsing leave application records...
                  </td>
                </tr>
              ) : filteredLeaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold">
                    No leave requests found matching filter: "{filter}".
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-3.5 px-6 font-bold text-slate-800">{leave.employeeName}</td>
                    <td className="py-3.5 px-6 font-medium text-slate-600">{leave.leaveType}</td>
                    <td className="py-3.5 px-6 text-slate-500 font-mono">
                      {leave.startDate} to {leave.endDate}
                    </td>
                    <td className="py-3.5 px-6 font-mono font-bold text-slate-700">{leave.totalDays} days</td>
                    <td className="py-3.5 px-6 text-slate-500 truncate max-w-[150px]">{leave.reason || 'None provided'}</td>
                    <td className="py-3.5 px-6">
                      <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold rounded-full ${
                        leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                        leave.status === 'Pending' ? 'bg-amber-50 text-amber-600 border border-amber-100 animate-pulse' :
                        'bg-rose-50 text-rose-600 border border-rose-100'
                      }`}>
                        {leave.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {leave.status === 'Pending' ? (
                        <button
                          id={`review-leave-btn-${leave.id}`}
                          onClick={() => handleOpenReview(leave)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-500 bg-indigo-50 hover:bg-indigo-100/75 py-1 px-3 rounded-lg transition-colors"
                        >
                          Review Application
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">
                          Reviewed by {leave.approvedBy || 'Admin'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* REVIEW DIALOG POPUP */}
      {showReviewModal && activeLeave && (
        <div id="review-leave-modal" className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden">
            
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-sm">Review Leave Application</h3>
              <button onClick={() => setShowReviewModal(false)} className="rounded-lg p-1 hover:bg-slate-50 text-slate-400"><X size={18} /></button>
            </div>

            {error && (
              <div className="mx-6 mt-4 flex gap-3 rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-xs font-semibold text-rose-800">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="p-6 space-y-4 text-xs text-slate-600">
              
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-100 rounded-xl p-4">
                <div>
                  <span className="text-slate-400 font-medium">Applicant:</span>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{activeLeave.employeeName}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Leave Category:</span>
                  <p className="font-bold text-slate-800 mt-0.5">{activeLeave.leaveType}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Requested Days:</span>
                  <p className="font-bold text-indigo-600 font-mono text-sm mt-0.5">{activeLeave.totalDays} Working Days</p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Dates Requested:</span>
                  <p className="font-semibold text-slate-700 mt-0.5">{activeLeave.startDate} to {activeLeave.endDate}</p>
                </div>
              </div>

              {/* Reason */}
              <div>
                <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mb-1">Reason for Absence</p>
                <p className="p-3 bg-slate-50 border border-slate-100 rounded-xl font-medium text-slate-700 italic">
                  "{activeLeave.reason || 'No written reason supplied'}"
                </p>
              </div>

              {/* Comments feedback */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Admin Remarks & Comments</label>
                <div className="relative">
                  <MessageSquare className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="leave-review-comments"
                    type="text"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Provide review reasoning e.g. Approved, enjoy vacation!"
                    className="w-full rounded-xl border border-slate-150 bg-slate-50 py-3 pl-10 pr-4 text-xs focus:border-indigo-500 focus:bg-white outline-none"
                  />
                </div>
              </div>

            </div>

            {/* Buttons */}
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50/50">
              <button
                id="review-reject-btn"
                onClick={() => submitReview('Rejected')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs px-4 py-2 transition-all active:scale-[0.98]"
              >
                <X size={14} />
                <span>Reject Application</span>
              </button>
              <button
                id="review-approve-btn"
                onClick={() => submitReview('Approved')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2 transition-all active:scale-[0.98] shadow-md shadow-emerald-600/10"
              >
                <Check size={14} />
                <span>Approve Request</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
