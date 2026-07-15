import React, { useState, useEffect } from 'react';
import { authAPI, plantsAPI } from '../../services/api';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const SuperAdminUsers = () => {
  const { role } = useAuth();
  const [users, setUsers] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [form, setForm] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role_id: '6',
    employee_id: '',
    designation: '',
    grade: 'E7',
    plant_id: '',
    department: '',
    college_name: '',
    category: 'IIT',
    nirf_rank: ''
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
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

  const ROLES = [
    { id: 2, name: 'Admin MTI' },
    { id: 3, name: 'Admin SDTD' },
    { id: 4, name: 'College Placement Cell' },
    { id: 6, name: 'Plant/Unit HRD' },
    { id: 7, name: 'Project Guide' },
    { id: 8, name: 'Selection Committee' },
    { id: 9, name: 'Director Personnel' },
    { id: 10, name: 'Project Evaluation Committee' },
  ];

  const allowedRoles = role === 'Super Admin'
    ? ROLES
    : ROLES.filter(r => ['Plant/Unit HRD', 'Selection Committee', 'College Placement Cell', 'Project Guide'].includes(r.name));

  useEffect(() => {
    if (role && allowedRoles.length > 0) {
      setForm(f => ({ ...f, role_id: allowedRoles[0].id.toString() }));
    }
  }, [role]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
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
      setSuccessMsg('User created successfully!');
      fetchUsers();
      setForm({
        email: '', password: '', first_name: '', last_name: '', role_id: allowedRoles[0]?.id.toString() || '6',
        employee_id: '', designation: '', grade: 'E7', plant_id: '', department: '',
        college_name: '', category: 'IIT', nirf_rank: ''
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'Creation failed.');
    }
  };

  const handleReset = async (userId) => {
    const newPwd = window.prompt('Enter new temporary password:');
    if (!newPwd) return;
    setError(''); setSuccessMsg('');
    try {
      await authAPI.resetPassword(userId, newPwd);
      setSuccessMsg('Password reset successfully!');
    } catch (err) {
      setError(err.response?.data?.detail || 'Reset failed.');
    }
  };

  return (
    <div className="space-y-6">
      {successMsg && <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>}
      {error && <div className="p-4 bg-red-100 text-red-700 rounded-xl text-xs font-semibold">{error}</div>}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Create User */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-card">
          <h3 className="text-sm font-bold text-slate-700 mb-4">Create New User Account</h3>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">First Name</label>
                <input required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })}
                  placeholder="Rajesh"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Last Name</label>
                <input required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })}
                  placeholder="Kumar"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Email Address</label>
              <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="user@sail.co.in"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Temporary Password</label>
              <input type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 characters"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Role</label>
              <select required value={form.role_id} onChange={e => setForm({ ...form, role_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white">
                {allowedRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>

            {form.role_id === '7' && (
              <div className="space-y-3 p-3 border border-slate-100 rounded-lg bg-slate-50 mt-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Project Guide Profile Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Employee ID</label>
                    <input required value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}
                      placeholder="e.g. EMP8832"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Designation</label>
                    <input required value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })}
                      placeholder="e.g. AGM (IT)"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Grade (E7+)</label>
                    <select required value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })}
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
                    <label className="block text-slate-400 mb-1">SAIL Plant</label>
                    <select required value={form.plant_id} onChange={e => setForm({ ...form, plant_id: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none">
                      <option value="">Select SAIL Plant</option>
                      {plants.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Department</label>
                  <input required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g. C&IT Department"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                </div>
              </div>
            )}

            {form.role_id === '4' && (
              <div className="space-y-3 p-3 border border-slate-100 rounded-lg bg-slate-50 mt-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">College Placement Cell Details</p>
                <div>
                  <label className="block text-slate-400 mb-1">College Name</label>
                  <input required value={form.college_name} onChange={e => setForm({ ...form, college_name: e.target.value })}
                    placeholder="e.g. IIT Kharagpur"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Category</label>
                    <select required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none">
                      <option value="IIT">IIT</option>
                      <option value="IIM">IIM</option>
                      <option value="Top 50 NIRF">Top 50 NIRF</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">NIRF Rank</label>
                    <input required type="number" min="1" value={form.nirf_rank} onChange={e => setForm({ ...form, nirf_rank: e.target.value })}
                      placeholder="e.g. 12"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none" />
                  </div>
                </div>
              </div>
            )}

            <button type="submit"
              className="w-full py-2.5 bg-sail-accent hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md">
              Create Account
            </button>
          </form>
        </div>

        {/* User List */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-card">
          <h3 className="text-sm font-bold text-slate-700 mb-4">All System Users ({users.length})</h3>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div>
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {users.map(u => (
                <div key={u.id} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 truncate">{u.first_name} {u.last_name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{u.email}</p>
                    <p className="text-[10px] text-sail-navy font-semibold">{u.role}</p>
                  </div>
                  <div className="flex gap-2 items-center ml-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${u.is_active ? 'bg-teal-50 text-teal-700 border-teal-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <button onClick={() => handleReset(u.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold cursor-pointer">
                      Reset Pwd
                    </button>
                  </div>
                </div>
              ))}
              {users.length === 0 && <p className="text-center py-8 text-xs text-slate-400">No users found.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SuperAdminUsers;
