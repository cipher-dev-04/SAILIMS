import React, { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';

const AdminHRDAccounts = () => {
  const [hrdUsers, setHrdUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [form, setForm] = useState({ email: '', first_name: '', last_name: '', password: '', role_id: 5 });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await authAPI.listUsers({ role_name: 'Plant/Unit HRD' });
      setHrdUsers(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    setCreating(true);
    try {
      await authAPI.registerHRD(form);
      setMsg({ text: `HRD account created for ${form.first_name} ${form.last_name}!`, type: 'success' });
      setForm({ email: '', first_name: '', last_name: '', password: '', role_id: 5 });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Creation failed.', type: 'error' });
    }
    setCreating(false);
  };

  const handleToggle = async (userId) => {
    setMsg({ text: '', type: '' });
    try {
      await authAPI.toggleUserActive(userId);
      setMsg({ text: 'Account status updated.', type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Toggle failed.', type: 'error' });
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

      {/* Create HRD Account */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-4">Create Plant/Unit HRD Account</h3>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">First Name</label>
            <input required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))}
              placeholder="Rajesh" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Last Name</label>
            <input required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))}
              placeholder="Kumar" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Email Address</label>
            <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="hrd@sail.in" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Temporary Password</label>
            <input required type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="••••••••" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end mt-2">
            <button type="submit" disabled={creating}
              className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
              {creating ? 'Creating...' : 'Create HRD Account'}
            </button>
          </div>
        </form>
      </div>

      {/* HRD Accounts list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Plant/Unit HRD Accounts ({hrdUsers.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {hrdUsers.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No HRD accounts yet.</p>}
          {hrdUsers.map(u => (
            <div key={u.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-slate-800 text-sm">{u.first_name} {u.last_name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{u.email} · Created: {new Date(u.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${u.is_active ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                  {u.is_active ? 'Active' : 'Inactive'}
                </span>
                <button onClick={() => handleToggle(u.id)}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer">
                  {u.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminHRDAccounts;
