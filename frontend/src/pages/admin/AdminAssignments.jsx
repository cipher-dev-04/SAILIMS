import React, { useState, useEffect } from 'react';
import { assignmentsAPI, applicationsAPI, projectsAPI, plantsAPI } from '../../services/api';

const AdminAssignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [acceptedApps, setAcceptedApps] = useState([]);
  const [projects, setProjects] = useState([]);
  const [plants, setPlants] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    application_id: '',
    project_id: '',
    guide_id: '',
    plant_id: '',
    unit_id: '',
    start_date: '',
    end_date: '',
    stipend_amount: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [assRes, appRes, projRes, plantRes] = await Promise.all([
        assignmentsAPI.list(),
        applicationsAPI.list({ status_filter: 'Offer Accepted' }),
        projectsAPI.list({ status_filter: 'Approved' }),
        plantsAPI.list(),
      ]);
      setAssignments(assRes.data);
      setAcceptedApps(appRes.data);
      setProjects(projRes.data);
      setPlants(plantRes.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handlePlantChange = async (plantId) => {
    setForm(f => ({ ...f, plant_id: plantId, unit_id: '' }));
    if (plantId) {
      const res = await plantsAPI.units(plantId);
      setUnits(res.data);
    } else {
      setUnits([]);
    }
  };

  const handleProjectChange = (projectId) => {
    const proj = projects.find(p => String(p.id) === String(projectId));
    setForm(f => ({
      ...f,
      project_id: projectId,
      guide_id: proj ? String(proj.guide_id) : '',
      plant_id: proj ? String(proj.plant_id) : '',
      unit_id: '',
    }));
    if (proj) handlePlantChange(String(proj.plant_id));
  };

  const startEdit = async (assign) => {
    setEditId(assign.id);
    setForm({
      application_id: String(assign.application_id),
      project_id: String(assign.project_id),
      guide_id: String(assign.guide_id),
      plant_id: String(assign.plant_id),
      unit_id: String(assign.unit_id),
      start_date: assign.start_date,
      end_date: assign.end_date,
      stipend_amount: String(assign.stipend_amount),
    });
    
    if (assign.plant_id) {
      const res = await plantsAPI.units(assign.plant_id);
      setUnits(res.data);
    } else {
      setUnits([]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditId(null);
    setForm({ application_id: '', project_id: '', guide_id: '', plant_id: '', unit_id: '', start_date: '', end_date: '', stipend_amount: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    try {
      const payload = {
        ...form,
        application_id: parseInt(form.application_id),
        project_id: parseInt(form.project_id),
        guide_id: parseInt(form.guide_id),
        plant_id: parseInt(form.plant_id),
        unit_id: parseInt(form.unit_id),
        stipend_amount: parseFloat(form.stipend_amount),
      };

      if (editId) {
        await assignmentsAPI.update(editId, payload);
        setMsg({ text: 'Internship assignment updated successfully!', type: 'success' });
        setEditId(null);
      } else {
        await assignmentsAPI.create(payload);
        setMsg({ text: 'Internship assignment created successfully!', type: 'success' });
      }
      setForm({ application_id: '', project_id: '', guide_id: '', plant_id: '', unit_id: '', start_date: '', end_date: '', stipend_amount: '' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Assignment failed.', type: 'error' });
    }
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Create / Modify assignment form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Modify Internship Assignment' : 'Create Internship Assignment'}</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Accepted Application</label>
            <select required value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}
              disabled={!!editId}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
              <option value="">Select applicant...</option>
              {editId && (() => {
                const cur = assignments.find(a => a.id === editId);
                return cur ? (
                  <option key={cur.application_id} value={cur.application_id}>
                    #{cur.application_id} — {cur.student.user.first_name} {cur.student.user.last_name}
                  </option>
                ) : null;
              })()}
              {acceptedApps.map(a => (
                <option key={a.id} value={a.id}>
                  #{a.id} — {a.student.user.first_name} {a.student.user.last_name} ({a.sector})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Approved Project</label>
            <select required value={form.project_id} onChange={e => handleProjectChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
              <option value="">Select project...</option>
              {projects.map(p => {
                const count = assignments.filter(a => a.project_id === p.id && a.status === 'Active' && a.id !== editId).length;
                const isFull = count >= p.max_interns;
                return (
                  <option key={p.id} value={p.id} disabled={isFull}>
                    {p.title} — {p.plant.name} ({count} / {p.max_interns} slots filled) {isFull ? '⚠️ (FULL)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Plant</label>
            <select required value={form.plant_id} onChange={e => handlePlantChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
              <option value="">Select plant...</option>
              {plants.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Unit / Department</label>
            <select required value={form.unit_id} onChange={e => setForm(f => ({ ...f, unit_id: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" disabled={!units.length}>
              <option value="">Select unit...</option>
              {units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Start Date</label>
            <input type="date" required value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">End Date</label>
            <input type="date" required value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Monthly Stipend (₹)</label>
            <input type="number" required min="0" step="100" value={form.stipend_amount}
              onChange={e => setForm(f => ({ ...f, stipend_amount: e.target.value }))}
              placeholder="15000"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end mt-2">
            {editId && (
              <button type="button" onClick={cancelEdit}
                className="mr-3 px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer">
                Cancel Edit
              </button>
            )}
            <button type="submit"
              className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md">
              {editId ? 'Save Changes' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>

      {/* Existing assignments */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Active Assignments ({assignments.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {assignments.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No assignments created yet.</p>}
          {assignments.map(a => (
            <div key={a.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-800 text-sm">
                    {a.student.user.first_name} {a.student.user.last_name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {a.project.title} · Guide: {a.guide.user.first_name} {a.guide.user.last_name} · {a.plant.name} — {a.unit.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {a.start_date} → {a.end_date} · ₹{a.stipend_amount}/month
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => startEdit(a)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Modify
                  </button>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${a.status === 'Active' ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                    {a.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminAssignments;
