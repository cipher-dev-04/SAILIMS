import React, { useState, useEffect } from 'react';
import { collegesAPI } from '../../services/api';

const AdminColleges = () => {
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await collegesAPI.list();
      setColleges(res.data);
    } catch { /* handled below */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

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

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Registered Colleges ({colleges.length})</h3>
          <span className="text-xs text-slate-400">IIT / IIM / Top 50 NIRF</span>
        </div>
        <div className="divide-y divide-slate-100">
          {colleges.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No colleges registered yet.</p>}
          {colleges.map(col => (
            <div key={col.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 text-sm truncate">{col.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {col.category} · NIRF #{col.nirf_rank} · TPO: {col.placement_officer_name || '—'} · {col.placement_officer_email}
                </p>
                {col.auth_doc_url && (
                  <a
                    href={`http://localhost:8000/${col.auth_doc_url}`}
                    target="_blank" rel="noopener noreferrer"
                    className="text-[10px] text-sail-accent font-semibold underline mt-1 inline-block"
                  >
                    View Auth Doc
                  </a>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${col.is_verified ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                  {col.is_verified ? 'Verified' : 'Pending'}
                </span>
                {!col.is_verified && (
                  <>
                    <button
                      onClick={() => act(() => collegesAPI.verify(col.id), `${col.name} verified!`)}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => act(() => collegesAPI.reject(col.id), `${col.name} rejected.`)}
                      className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminColleges;
