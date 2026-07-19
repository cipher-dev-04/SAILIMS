import React, { useState, useEffect } from 'react';
import { projectsAPI } from '../../services/api';

const HRDProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('Pending HRD Approval');
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await projectsAPI.list(filter ? { status_filter: filter } : {});
      setProjects(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const act = async (fn, successMsg) => {
    setMsg({ text: '', type: '' });
    try { await fn(); setMsg({ text: successMsg, type: 'success' }); load(); }
    catch (err) { setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' }); }
  };

  // HRD uses /hrd-review which moves project → Pending PEC Review
  const handleApprove = (projId) =>
    act(() => projectsAPI.hrdReview(projId, { status: 'Approved', remarks: 'Approved by Plant HRD' }), 'Project forwarded to Evaluation Committee!');
  const handleReject = (projId) =>
    act(() => projectsAPI.hrdReview(projId, { status: 'Rejected', remarks: 'Rejected by Plant HRD' }), 'Project rejected.');

  const STATUS_COLOR = {
    'Pending HRD Approval': 'bg-amber-50 text-amber-700',
    Approved: 'bg-teal-50 text-teal-700',
    Rejected: 'bg-red-50 text-red-600',
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex flex-wrap gap-2 shadow-card">
        {['Pending HRD Approval', 'Approved', 'Rejected', ''].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === f ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {f || 'All'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 self-center">{projects.length} projects</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="divide-y divide-slate-100">
          {projects.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No projects to show.</p>}
          {projects.map(proj => (
            <div key={proj.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="font-semibold text-slate-800 text-sm">{proj.title}</p>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[proj.status] || 'bg-slate-100 text-slate-600'}`}>
                    {proj.status}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">{proj.sector}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{proj.description}</p>
                {proj.tech_stack && (
                  <p className="text-[10px] text-indigo-650 mt-1"><b>Tech Stack Needed:</b> {proj.tech_stack}</p>
                )}
                <p className="text-xs text-slate-400 mt-1">
                  Guide: {proj.guide.user.first_name} {proj.guide.user.last_name} ({proj.guide.grade}) ·
                  Plant: {proj.plant.name} · Max Interns: {proj.max_interns}
                  {proj.project_type && ` · Type: ${proj.project_type}`}
                </p>
              </div>
              {proj.status === 'Pending HRD Approval' && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleApprove(proj.id)}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer">
                    Approve → PEC
                  </button>
                  <button onClick={() => handleReject(proj.id)}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer">
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HRDProjects;
