import React, { useState, useEffect } from 'react';
import { projectsAPI, plantsAPI } from '../../services/api';

const STATUS_COLOR = {
  'Pending HRD Approval': 'bg-amber-50 text-amber-700',
  Approved: 'bg-teal-50 text-teal-700',
  Rejected: 'bg-red-50 text-red-600',
  Draft: 'bg-slate-100 text-slate-600',
};

const GuideProjects = () => {
  const [projects, setProjects] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', sector: 'IT', max_interns: 1, plant_id: '', tech_stack: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [projRes, plantRes] = await Promise.all([
        projectsAPI.list(),
        plantsAPI.list(),
      ]);
      setProjects(projRes.data);
      setPlants(plantRes.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    setCreating(true);
    try {
      if (editId) {
        await projectsAPI.update(editId, form);
        setMsg({ text: 'Project updated and re-submitted for HRD approval!', type: 'success' });
        setEditId(null);
      } else {
        await projectsAPI.create(form);
        setMsg({ text: 'Project proposal submitted for HRD approval!', type: 'success' });
      }
      setForm({ title: '', description: '', sector: 'IT', max_interns: 1, plant_id: '', tech_stack: '' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
    }
    setCreating(false);
  };

  const startEdit = (proj) => {
    setEditId(proj.id);
    setForm({ title: proj.title, description: proj.description, sector: proj.sector, max_interns: proj.max_interns, plant_id: proj.plant_id, tech_stack: proj.tech_stack || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Create / Edit form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Project Proposal' : 'Propose New Project'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Project Title</label>
            <input required value={form.title} onChange={e => set('title', e.target.value)}
              placeholder="e.g. Smart Inventory Management System"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none text-sm" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Project Description / Objectives</label>
            <textarea required value={form.description} onChange={e => set('description', e.target.value)}
              rows={4} placeholder="Describe deliverables, tech stack, expected outcomes..."
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Sector</label>
              <select value={form.sector} onChange={e => set('sector', e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                <option value="IT">IT</option>
                <option value="Technical">Technical</option>
                <option value="Management">Management</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Max Intern Slots</label>
              <input type="number" min="1" max="5" required value={form.max_interns}
                onChange={e => set('max_interns', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">SAIL Plant</label>
              <select required value={form.plant_id} onChange={e => set('plant_id', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                <option value="">Select Plant...</option>
                {plants.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Tech Stack Required</label>
              <input required value={form.tech_stack} onChange={e => set('tech_stack', e.target.value)}
                placeholder="e.g. React, Fastapi, SQLite"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={creating}
              className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
              {creating ? 'Submitting...' : editId ? 'Update & Resubmit' : 'Submit Project Proposal'}
            </button>
            {editId && (
              <button type="button" onClick={() => { setEditId(null); setForm({ title: '', description: '', sector: 'IT', max_interns: 1, plant_id: '', tech_stack: '' }); }}
                className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer">
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* My projects list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">My Project Proposals ({projects.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {projects.length === 0 && <p className="text-center py-8 text-sm text-slate-400">No proposals submitted yet.</p>}
          {projects.map(proj => (
            <div key={proj.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="font-semibold text-slate-800 text-sm">{proj.title}</p>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLOR[proj.status]}`}>
                    {proj.status}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">{proj.sector}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{proj.description}</p>
                {proj.tech_stack && (
                  <p className="text-[10px] text-indigo-650 mt-1"><b>Tech Stack Needed:</b> {proj.tech_stack}</p>
                )}
                <p className="text-xs text-slate-400 mt-1">
                  Plant: {proj.plant.name} · Max Interns: {proj.max_interns}
                  {proj.project_type && ` · Type: ${proj.project_type}`}
                </p>
              </div>
              {['Draft', 'Rejected'].includes(proj.status) && (
                <button onClick={() => startEdit(proj)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0">
                  Edit
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GuideProjects;
