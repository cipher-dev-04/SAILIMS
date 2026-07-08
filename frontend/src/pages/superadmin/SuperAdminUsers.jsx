import React, { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';
import api from '../../services/api';

const SuperAdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '', role_id: '6',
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

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    try {
      await authAPI.createUser({ ...form, role_id: parseInt(form.role_id) });
      setSuccessMsg('User created successfully!');
      fetchUsers();
      setForm({ email: '', password: '', first_name: '', last_name: '', role_id: '6' });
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
                {ROLES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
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
