import React, { useState, useEffect } from 'react';
import { reportsAPI, paymentsAPI } from '../../services/api';

const HRDPayments = () => {
  const [reports, setReports] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [repRes, payRes] = await Promise.all([
        reportsAPI.list({ status: 'Approved' }),
        paymentsAPI.list({ status_filter: 'Pending HRD Forward' }),
      ]);
      setReports(repRes.data || []);
      setPayments(payRes.data || []);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleForward = async (reportId) => {
    setMsg({ text: '', type: '' });
    try {
      await paymentsAPI.forwardToAdmin(reportId);
      setMsg({ text: 'Stipend forwarded to Admin for approval!', type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Forwarding failed.', type: 'error' });
    }
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  // Cross-check reports that have pending HRD Forward payment
  const pendingForwardReports = reports.filter(rep => {
    const matchPay = payments.find(p => p.assignment_id === rep.assignment_id && p.report_month === rep.report_month);
    return matchPay; // show approved reports that have a pending payment
  });

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Stipend forwarding queue */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Stipend Forwarding Queue</h3>
          <p className="text-xs text-slate-400 mt-0.5">Approved guide reports waiting for HRD forwarding to Admin</p>
        </div>
        <div className="divide-y divide-slate-100">
          {pendingForwardReports.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No stipends pending forwarding.</p>}
          {pendingForwardReports.map(rep => {
            const payment = payments.find(p => p.assignment_id === rep.assignment_id && p.report_month === rep.report_month);
            return (
              <div key={rep.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                <div>
                  <p className="font-semibold text-slate-800 text-sm">Month: {rep.report_month}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Assignment #{rep.assignment_id}
                    {payment && ` · Amount: ₹${payment.amount}`}
                  </p>
                  <a href={`http://localhost:8000/${rep.report_file_path}`}
                    target="_blank" rel="noopener noreferrer"
                    className="text-[10px] text-sail-accent font-semibold underline mt-1 inline-block">
                    View Report PDF
                  </a>
                </div>
                <button onClick={() => handleForward(rep.id)}
                  className="px-4 py-2 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0">
                  Forward to Admin
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* All pending HRD forward payments */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">All Pending Payment Records ({payments.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {payments.length === 0 && <p className="text-center py-8 text-sm text-slate-400">No pending payment records.</p>}
          {payments.map(p => (
            <div key={p.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-slate-800 text-sm">Assignment #{p.assignment_id} — {p.report_month}</p>
                <p className="text-xs text-slate-400 mt-0.5">Amount: <span className="font-bold text-slate-700">₹{p.amount}</span></p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {p.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HRDPayments;
