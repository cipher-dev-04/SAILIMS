import React, { useState, useEffect } from 'react';
import { certificatesAPI, assignmentsAPI } from '../../services/api';

const AdminCertificates = () => {
  const [certs, setCerts] = useState([]);
  const [completedAssignments, setCompletedAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [genAssignmentId, setGenAssignmentId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [certRes, assignRes] = await Promise.all([
        certificatesAPI.list(),
        assignmentsAPI.list(),
      ]);
      setCerts(certRes.data);
      // Show assignments that don't have a certificate yet
      const certifiedIds = new Set(certRes.data.map(c => c.assignment_id));
      setCompletedAssignments(assignRes.data.filter(a => a.status === 'Active' && !certifiedIds.has(a.id)));
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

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

    const handleGenerate = () => {
    if (!genAssignmentId) { setMsg({ text: 'Select an assignment.', type: 'error' }); return; }
    act(
      () => certificatesAPI.generate({ assignment_id: parseInt(genAssignmentId) }),
      'Certificate generated successfully!'
    );
  };

  const handleIssue = (id) => act(() => certificatesAPI.issue(id), 'Certificate issued to student!');

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Generate form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-4">Generate Completion Certificate</h3>
        <div className="flex flex-wrap gap-4 items-end text-xs">
          <div className="flex-1 min-w-[280px]">
            <label className="block text-slate-400 mb-1 font-semibold">Select Active Assignment</label>
            <select
              value={genAssignmentId}
              onChange={e => setGenAssignmentId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
            >
              <option value="">Select assignment...</option>
              {completedAssignments.map(a => (
                <option key={a.id} value={a.id}>
                  #{a.id} — {a.student.user.first_name} {a.student.user.last_name} ({a.project.title})
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleGenerate}
            className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md"
          >
            Generate Certificate PDF
          </button>
        </div>
        {completedAssignments.length === 0 && !loading && (
          <p className="text-xs text-slate-400 mt-4">All active assignments already have certificates generated.</p>
        )}
      </div>

      {/* Certificates list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Generated Certificates ({certs.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {certs.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No certificates generated yet.</p>}
          {certs.map(cert => (
            <div key={cert.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-slate-800 text-sm">{cert.certificate_no}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Assignment #{cert.assignment_id} · Issued: {cert.issue_date} · Student #{cert.student_id}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${cert.status === 'Issued' ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                  {cert.status}
                </span>
                <a
                  href={`http://localhost:8000/api/v1/certificates/${cert.id}/download`}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
                >
                  Download PDF
                </a>
                {cert.status === 'Draft' && (
                  <button
                    onClick={() => handleIssue(cert.id)}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Issue to Student
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminCertificates;
