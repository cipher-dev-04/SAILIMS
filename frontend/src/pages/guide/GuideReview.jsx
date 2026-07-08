import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../../services/api';

const GuideReview = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [remarks, setRemarks] = useState({});
  const [ratings, setRatings] = useState({});
  const [evalTypes, setEvalTypes] = useState({});
  const [filter, setFilter] = useState('Submitted');

  const load = async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.list(filter ? { status: filter } : {});
      setReports(res.data || []);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const handleReview = async (reportId) => {
    const rem = remarks[reportId] || '';
    const rat = ratings[reportId] || 'A';
    const evalType = evalTypes[reportId] || 'Monthly';
    if (!rem.trim()) { setMsg({ text: 'Please enter remarks for the report.', type: 'error' }); return; }
    setMsg({ text: '', type: '' });
    try {
      await reportsAPI.addGuideRemarks(reportId, { remarks: rem, rating: rat, evaluation_type: evalType });
      setMsg({ text: 'Review submitted successfully!', type: 'success' });
      setRemarks(r => ({ ...r, [reportId]: '' }));
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Review submission failed.', type: 'error' });
    }
  };

  const GRADE_OPTIONS = [
    { value: 'A', label: 'A — Excellent' },
    { value: 'B', label: 'B — Good' },
    { value: 'C', label: 'C — Satisfactory' },
    { value: 'D', label: 'D — Unsatisfactory' },
  ];

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex gap-2 shadow-card">
        {['Submitted', 'Approved', ''].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === s ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {reports.length === 0 && (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 text-sm text-slate-400">
            No reports match the filter.
          </div>
        )}
        {reports.map(rep => (
          <div key={rep.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
              <div>
                <p className="font-semibold text-slate-800 text-sm">Month: {rep.report_month}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Assignment #{rep.assignment_id} · Submitted: {new Date(rep.submitted_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${rep.status === 'Submitted' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-teal-50 text-teal-700 border-teal-200'}`}>
                  {rep.status}
                </span>
                <a href={`http://localhost:8000/${rep.report_file_path}`}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold">
                  View Report PDF
                </a>
              </div>
            </div>

            {rep.status === 'Submitted' && (
              <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Submit Review</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Grade</label>
                    <select value={ratings[rep.id] || 'A'}
                      onChange={e => setRatings(r => ({ ...r, [rep.id]: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                      {GRADE_OPTIONS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Evaluation Type</label>
                    <select value={evalTypes[rep.id] || 'Monthly'}
                      onChange={e => setEvalTypes(r => ({ ...r, [rep.id]: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                      <option value="Monthly">Monthly Evaluation</option>
                      <option value="Final">Final Completion</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-slate-400 mb-1 font-semibold">Feedback Remarks</label>
                    <textarea
                      value={remarks[rep.id] || ''}
                      onChange={e => setRemarks(r => ({ ...r, [rep.id]: e.target.value }))}
                      rows={2} placeholder="Detailed performance feedback..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none resize-none bg-white" />
                  </div>
                </div>
                <button onClick={() => handleReview(rep.id)}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                  Submit Review
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default GuideReview;
