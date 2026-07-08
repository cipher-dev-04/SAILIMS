import React, { useState, useEffect } from 'react';
import { assignmentsAPI, attendanceAPI } from '../../services/api';

const GuideInterns = () => {
  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await assignmentsAPI.list();
      setAssignments(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const loadAttendance = async (assignmentId) => {
    if (selectedId === assignmentId) { setSelectedId(null); return; }
    try {
      const res = await attendanceAPI.list({ assignment_id: assignmentId });
      setAttendance(res.data || []);
      setSelectedId(assignmentId);
    } catch {
      setAttendance([]);
      setSelectedId(assignmentId);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">My Assigned Interns ({assignments.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {assignments.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No interns assigned to your projects yet.</p>}
          {assignments.map(a => (
            <div key={a.id}>
              <div className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => loadAttendance(a.id)}>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm">
                    {a.student.user.first_name} {a.student.user.last_name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {a.student.college.name} · {a.student.discipline} · CGPA {a.student.cgpa}
                  </p>
                  <p className="text-xs text-sail-accent font-semibold mt-0.5">{a.project.title}</p>
                  <p className="text-xs text-slate-400">{a.start_date} → {a.end_date} · {a.plant.name}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${a.status === 'Active' ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                    {a.status}
                  </span>
                  <span className="text-xs text-slate-400">{selectedId === a.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {/* Expanded attendance view */}
              {selectedId === a.id && (
                <div className="px-6 pb-4 bg-slate-50 border-t border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mt-3 mb-2">Attendance Log</p>
                  {attendance.length === 0 ? (
                    <p className="text-xs text-slate-400">No attendance records found.</p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {attendance.map(r => (
                        <div key={r.id} className={`text-center p-2 rounded-lg border text-xs font-semibold ${
                          r.status === 'Present' ? 'bg-teal-50 text-teal-700 border-teal-200' :
                          r.status === 'Leave' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          'bg-red-50 text-red-600 border-red-200'
                        }`}>
                          <p>{r.date}</p>
                          <p className="text-[9px] mt-0.5">{r.status}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GuideInterns;
