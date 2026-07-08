import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const SuperAdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await api.get('/auth/audit-logs');
        setLogs(res.data);
      } catch (err) {
        setError('Failed to load audit logs.');
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const filtered = filterType
    ? logs.filter(l => l.action_type.toLowerCase().includes(filterType.toLowerCase()))
    : logs;

  const actionTypes = [...new Set(logs.map(l => l.action_type))];

  return (
    <div className="space-y-6">
      {error && <div className="p-4 bg-red-100 text-red-700 rounded-xl text-xs font-semibold">{error}</div>}

      <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase">System Events</h3>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="p-1.5 border border-slate-200 rounded text-xs focus:outline-none"
          >
            <option value="">All Action Types</option>
            {actionTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-4 border-sail-dark border-t-transparent"></div>
          </div>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto font-mono">
            {filtered.map(log => (
              <div key={log.id} className="p-3 border border-slate-100 rounded-lg text-[10px] bg-slate-50 grid grid-cols-4 gap-2">
                <span className="font-bold text-sail-dark col-span-1">{log.action_type}</span>
                <span className="text-slate-500">Table: <b>{log.table_name}</b> #{log.record_id}</span>
                <span className="text-slate-500">User: #{log.user_id}</span>
                <span className="text-slate-400 text-right">{new Date(log.created_at).toLocaleString()}</span>
                {log.new_values && (
                  <div className="col-span-4 text-slate-400 text-[9px] mt-0.5 truncate">
                    → {JSON.stringify(log.new_values)}
                  </div>
                )}
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No audit events matching current filter.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SuperAdminAuditLogs;
