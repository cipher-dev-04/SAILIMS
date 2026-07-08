import React, { useState, useEffect } from 'react';
import { paymentsAPI } from '../../services/api';

const STATUS_COLOR = {
  'Pending HRD Forward': 'bg-slate-100 text-slate-600',
  'HRD Forwarded': 'bg-amber-50 text-amber-700',
  'Admin Approved': 'bg-blue-50 text-blue-700',
  Disbursed: 'bg-teal-50 text-teal-700',
};

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [refNos, setRefNos] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await paymentsAPI.list(filter ? { status_filter: filter } : {});
      setPayments(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const act = async (fn, successMsg) => {
    setMsg({ text: '', type: '' });
    try {
      await fn();
      setMsg({ text: successMsg, type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const handleApprove = (id) => act(() => paymentsAPI.approve(id), 'Payment approved!');

  const handleDisburse = (id) => {
    const ref = refNos[id];
    if (!ref) { setMsg({ text: 'Please enter a payment reference number.', type: 'error' }); return; }
    act(() => paymentsAPI.markDisbursed(id, { payment_reference_no: ref }), 'Stipend disbursed and payment advice generated!');
  };

  const statuses = ['', 'Pending HRD Forward', 'HRD Forwarded', 'Admin Approved', 'Disbursed'];

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex flex-wrap gap-2 shadow-card">
        {statuses.map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === s ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {s || 'All'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 self-center">{payments.length} records</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="divide-y divide-slate-100">
          {payments.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No payment records found.</p>}
          {payments.map(p => (
            <div key={p.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-semibold text-slate-800 text-sm">
                      Assignment #{p.assignment_id} — {p.report_month}
                    </p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[p.status] || 'bg-slate-100 text-slate-600'}`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Amount: <span className="font-bold text-slate-800">₹{p.amount}</span>
                    {p.payment_reference_no && ` · Ref: ${p.payment_reference_no}`}
                    {p.forwarded_by_hrd_at && ` · Forwarded: ${new Date(p.forwarded_by_hrd_at).toLocaleDateString()}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {p.status === 'HRD Forwarded' && (
                    <button onClick={() => handleApprove(p.id)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold cursor-pointer">
                      Approve Payment
                    </button>
                  )}
                  {p.status === 'Admin Approved' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ref No (e.g. NEFT2026...)"
                        value={refNos[p.id] || ''}
                        onChange={e => setRefNos(r => ({ ...r, [p.id]: e.target.value }))}
                        className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none w-48"
                      />
                      <button onClick={() => handleDisburse(p.id)}
                        className="px-4 py-2 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                        Disburse
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPayments;
