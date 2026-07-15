import React, { useState, useEffect } from 'react';
import { authAPI, plantsAPI } from '../../services/api';

const ROLES = [
  { id: 1, name: 'Super Admin' },
  { id: 2, name: 'Admin MTI' },
  { id: 3, name: 'Admin SDTD' },
  { id: 4, name: 'College Placement Cell' },
  { id: 5, name: 'Student' },
  { id: 6, name: 'Plant/Unit HRD' },
  { id: 7, name: 'Project Guide' },
  { id: 8, name: 'Selection Committee' },
  { id: 9, name: 'Director Personnel' },
  { id: 10, name: 'Project Evaluation Committee' },
];

const SuperAdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role_id: '2',
    employee_id: '',
    designation: '',
    grade: 'E7',
    plant_id: '',
    department: '',
    college_name: '',
    category: 'IIT',
    nirf_rank: ''
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await authAPI.listUsers();
      setUsers(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const loadPlants = async () => {
      try {
        const res = await plantsAPI.list();
        setPlants(res.data);
      } catch (err) {
        console.error("Failed to load plants:", err);
      }
    };
    loadPlants();
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    setCreating(true);
    try {
      const payload = { ...form, role_id: parseInt(form.role_id) };
      if (form.role_id === '7') {
        payload.plant_id = parseInt(form.plant_id);
      } else {
        delete payload.employee_id;
        delete payload.designation;
        delete payload.grade;
        delete payload.plant_id;
        delete payload.department;
      }
      if (form.role_id === '4') {
        payload.nirf_rank = parseInt(form.nirf_rank);
      } else {
        delete payload.college_name;
        delete payload.category;
        delete payload.nirf_rank;
      }

      await authAPI.createUser(payload);
      setMsg({ text: `Account created for ${form.first_name} ${form.last_name} (${ROLES.find(r => r.id === parseInt(form.role_id))?.name})!`, type: 'success' });
      setForm({
        email: '', password: '', first_name: '', last_name: '', role_id: '2',
        employee_id: '', designation: '', grade: 'E7', plant_id: '', department: '',
        college_name: '', category: 'IIT', nirf_rank: ''
      });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Creation failed.', type: 'error' });
    }
    setCreating(false);
  };

  const handleToggle = async (userId) => {
    try {
      await authAPI.toggleUserActive(userId);
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Toggle failed.', type: 'error' });
    }
  };

  const filtered = users.filter(u =>
    `${u.first_name} ${u.last_name} ${u.email} ${u.role}`.toLowerCase().includes(search.toLowerCase())
  );

  const roleCounts = ROLES.map(r => ({
    ...r,
    count: users.filter(u => u.role === r.name).length,
  }));

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Role breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {roleCounts.filter(r => r.count > 0).map(r => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-card text-center">
            <p className="text-2xl font-black text-sail-navy">{r.count}</p>
            <p className="text-[10px] font-semibold text-slate-400 mt-0.5 leading-tight">{r.name}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Create account */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <h3 className="font-bold text-slate-800 mb-4">Create System Account</h3>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">First Name</label>
                <input required value={form.first_name} onChange={e => set('first_name', e.target.value)}
                  placeholder="Rajesh"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Last Name</label>
                <input required value={form.last_name} onChange={e => set('last_name', e.target.value)}
                  placeholder="Kumar"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Email</label>
              <input required type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="user@sail.co.in"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Temporary Password</label>
              <input required type="password" value={form.password} onChange={e => set('password', e.target.value)}
                placeholder="Min 8 characters"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Role</label>
              <select required value={form.role_id} onChange={e => set('role_id', e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                {ROLES.filter(r => r.name !== 'Student').map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            {form.role_id === '7' && (
              <div className="space-y-3 p-3 border border-slate-100 rounded-lg bg-slate-50 mt-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Project Guide Profile Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Employee ID</label>
                    <input required value={form.employee_id} onChange={e => set('employee_id', e.target.value)}
                      placeholder="e.g. EMP8832"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Designation</label>
                    <input required value={form.designation} onChange={e => set('designation', e.target.value)}
                      placeholder="e.g. AGM (IT)"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Grade (E7+)</label>
                    <select required value={form.grade} onChange={e => set('grade', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none">
                      <option value="E7">E7</option>
                      <option value="E8">E8</option>
                      <option value="E9">E9</option>
                      <option value="F1">F1</option>
                      <option value="F2">F2</option>
                      <option value="F3">F3</option>
                      <option value="F4">F4</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-slate-400 mb-1 font-semibold">SAIL Plant</label>
                    <select required value={form.plant_id} onChange={e => set('plant_id', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none">
                      <option value="">Select SAIL Plant</option>
                      {plants.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Department</label>
                  <input required value={form.department} onChange={e => set('department', e.target.value)}
                    placeholder="e.g. C&IT Department"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                </div>
              </div>
            )}

            {form.role_id === '4' && (
              <div className="space-y-3 p-3 border border-slate-100 rounded-lg bg-slate-50 mt-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">College Placement Cell Details</p>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">College Name</label>
                  <input required value={form.college_name} onChange={e => set('college_name', e.target.value)}
                    placeholder="e.g. IIT Kharagpur"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Category</label>
                    <select required value={form.category} onChange={e => set('category', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none">
                      <option value="IIT">IIT</option>
                      <option value="IIM">IIM</option>
                      <option value="Top 50 NIRF">Top 50 NIRF</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">NIRF Rank</label>
                    <input required type="number" min="1" value={form.nirf_rank} onChange={e => set('nirf_rank', e.target.value)}
                      placeholder="e.g. 12"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={creating}
              className="w-full py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
              {creating ? 'Creating...' : 'Create Account'}
            </button>
          </form>
        </div>

        {/* Users list */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">All Users ({users.length})</h3>
          </div>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, email or role..."
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none mb-3"
          />
          <div className="space-y-2 overflow-y-auto flex-1 max-h-96">
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div>
              </div>
            ) : (
              filtered.map(u => (
                <div key={u.id} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between hover:bg-slate-50 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 truncate">{u.first_name} {u.last_name}</p>
                    <p className="text-slate-400 text-[10px] truncate">{u.email}</p>
                    <p className="text-sail-navy text-[10px] font-semibold">{u.role}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${u.is_active ? 'bg-teal-50 text-teal-700 border-teal-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <button onClick={() => handleToggle(u.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold cursor-pointer">
                      {u.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              ))
            )}
            {!loading && filtered.length === 0 && (
              <p className="text-center py-8 text-xs text-slate-400">No users match your search.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
