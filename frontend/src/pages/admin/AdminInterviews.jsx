import React, { useState, useEffect } from 'react';
import { interviewsAPI } from '../../services/api';

const AdminInterviews = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await interviewsAPI.list();
      setInterviews(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    setMsg({ text: '', type: '' });
    try {
      await interviewsAPI.cancel(id);
      setMsg({ text: 'Interview cancelled.', type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const STATUS_COLOR = {
    Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    Conducted: 'bg-teal-50 text-teal-700 border-teal-200',
    Cancelled: 'bg-red-50 text-red-600 border-red-200',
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
          <h3 className="font-bold text-slate-800">All Scheduled Interviews</h3>
          <span className="text-xs text-slate-400">{interviews.length} total</span>
        </div>
        <div className="divide-y divide-slate-100">
          {interviews.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No interviews scheduled yet.</p>}
          {interviews.map(inter => (
            <div key={inter.id} className="px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="font-semibold text-slate-800 text-sm">Application #{inter.application_id}</p>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLOR[inter.status] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                    {inter.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  📅 {new Date(inter.interview_date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <a
                  href={inter.zoom_link}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-block mt-1 text-xs text-blue-600 font-semibold underline truncate max-w-xs"
                >
                  {inter.zoom_link}
                </a>
              </div>
              {inter.status === 'Scheduled' && (
                <button
                  onClick={() => handleCancel(inter.id)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0"
                >
                  Cancel Interview
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminInterviews;
