import React, { useState, useEffect } from 'react';
import { projectsAPI } from '../../services/api';

const STATUS_COLOR = {
  'Pending PEC Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Pending Director Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-teal-50 text-teal-700 border-teal-200',
  Rejected: 'bg-red-50 text-red-600 border-red-200',
};

const PECProjects = () => {
  const [projects, setProjects] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [filter, setFilter] = useState('Pending PEC Review');
  const [commentsMap, setCommentsMap] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const [pendingRes, allRes] = await Promise.all([
        projectsAPI.list({ status_filter: 'Pending PEC Review' }),
        projectsAPI.list(),
      ]);
      setProjects(pendingRes.data);
      setAllProjects(allRes.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDecision = async (projId, status) => {
    setMsg({ text: '', type: '' });
    const comments = commentsMap[projId] || 'Reviewed by Evaluation Committee';
    if (!comments.trim()) {
      setMsg({ text: 'Please enter evaluation comments.', type: 'error' });
      return;
    }
    try {
      await projectsAPI.pecReview(projId, { status, comments });
      setMsg({ text: `Project ${status.toLowerCase()} by Evaluation Committee!`, type: 'success' });
      setCommentsMap(c => ({ ...c, [projId]: '' }));
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const displayed = filter ? allProjects.filter(p => p.status === filter) : allProjects;

  const stats = {
    pending: allProjects.filter(p => p.status === 'Pending PEC Review').length,
    forwarded: allProjects.filter(p => p.status === 'Pending Director Approval').length,
    approved: allProjects.filter(p => p.status === 'Approved').length,
    total: allProjects.length,
  };

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div>
    </div>
  );

  return (
    <div className="space-y-5">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Pending PEC Review', value: stats.pending, color: 'text-indigo-600' },
          { label: 'Forwarded to Director', value: stats.forwarded, color: 'text-amber-600' },
          { label: 'Finally Approved', value: stats.approved, color: 'text-teal-600' },
          { label: 'Total Projects', value: stats.total, color: 'text-slate-800' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-card">
            <p className="text-[10px] font-bold text-slate-400 uppercase">{s.label}</p>
            <p className={`text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 flex flex-wrap gap-2 shadow-card">
        {['Pending PEC Review', 'Pending Director Approval', 'Approved', ''].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === f ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {f || 'All'}
          </button>
        ))}
      </div>

      {/* Project list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Project Evaluation Review</h3>
          <p className="text-xs text-slate-400 mt-0.5">Review projects approved by Plant HRD before forwarding to Director Personnel</p>
        </div>
        <div className="divide-y divide-slate-100">
          {displayed.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No projects in this category.</p>}
          {displayed.map(proj => (
            <div key={proj.id} className="px-6 py-5 hover:bg-slate-50 transition-colors">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-semibold text-slate-800">{proj.title}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLOR[proj.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {proj.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">{proj.sector}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-3">{proj.description}</p>
                  {proj.tech_stack && (
                    <p className="text-[10px] text-indigo-650 mt-1"><b>Tech Stack Needed:</b> {proj.tech_stack}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    Guide: {proj.guide?.user?.first_name} {proj.guide?.user?.last_name} ({proj.guide?.grade}) ·
                    Plant: {proj.plant?.name} · Max Interns: {proj.max_interns}
                    {proj.project_type && ` · Type: ${proj.project_type}`}
                  </p>
                </div>

                {proj.status === 'Pending PEC Review' && (
                  <div className="flex flex-col gap-2 min-w-[220px]">
                    <textarea
                      value={commentsMap[proj.id] || ''}
                      onChange={e => setCommentsMap(c => ({ ...c, [proj.id]: e.target.value }))}
                      placeholder="Evaluation committee remarks..."
                      rows={3}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDecision(proj.id, 'Approved')}
                        className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                        ✓ Approve & Forward
                      </button>
                      <button
                        onClick={() => handleDecision(proj.id, 'Rejected')}
                        className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                        ✗ Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PECProjects;
