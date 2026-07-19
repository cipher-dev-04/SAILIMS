import React, { useState, useEffect } from 'react';
import { projectsAPI } from '../../services/api';

const STATUS_COLOR = {
  Draft: 'bg-slate-100 text-slate-600',
  'Pending HRD Approval': 'bg-amber-50 text-amber-700',
  'Pending PEC Review': 'bg-indigo-50 text-indigo-700',
  'Pending Director Approval': 'bg-purple-50 text-purple-700',
  Approved: 'bg-teal-50 text-teal-700',
  Rejected: 'bg-red-50 text-red-700',
};

const AdminProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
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
    try {
      await fn();
      setMsg({ text: successMsg, type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const filters = ['', 'Pending HRD Approval', 'Pending PEC Review', 'Pending Director Approval', 'Approved', 'Rejected'];

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex flex-wrap gap-2 shadow-card">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === f ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {f || 'All'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 self-center">{projects.length} projects</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="divide-y divide-slate-100">
          {projects.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No projects match the filter.</p>}
          {projects.map(proj => (
            <div key={proj.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-semibold text-slate-800 text-sm">{proj.title}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[proj.status] || 'bg-slate-100 text-slate-600'}`}>
                      {proj.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">
                      {proj.sector}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{proj.description}</p>
                  {proj.tech_stack && (
                    <p className="text-[10px] text-indigo-650 mt-1"><b>Tech Stack Needed:</b> {proj.tech_stack}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    Guide: {proj.guide.user.first_name} {proj.guide.user.last_name} ({proj.guide.grade}) ·
                    Plant: {proj.plant.name} ·
                    Max Interns: {proj.max_interns}
                    {proj.project_type && ` · Type: ${proj.project_type}`}
                  </p>
                </div>
                {/* Admin can override-approve at any pending stage */}
                {['Pending HRD Approval','Pending PEC Review','Pending Director Approval'].includes(proj.status) && (
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <p className="text-[9px] text-slate-400 text-center font-semibold">Admin Override</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => act(() => projectsAPI.approve(proj.id), `"${proj.title}" approved!`)}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer">
                        Approve
                      </button>
                      <button
                        onClick={() => act(() => projectsAPI.reject(proj.id), `"${proj.title}" rejected.`)}
                        className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer">
                        Reject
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

export default AdminProjects;
