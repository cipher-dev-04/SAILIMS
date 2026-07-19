import React, { useState, useEffect } from 'react';
import { attendanceAPI, assignmentsAPI } from '../../services/api';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const StudentAttendance = () => {
  const [assignment, setAssignment] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [isLocked, setIsLocked] = useState(false);

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const load = async () => {
    setLoading(true);
    try {
      const assRes = await assignmentsAPI.getMyAssignment();
      setAssignment(assRes.data);
      const attRes = await attendanceAPI.list({ assignment_id: assRes.data.id });
      setRecords(attRes.data || []);
    } catch (err) {
      if (err.response?.status === 403) {
        setIsLocked(true);
      }
      // no active assignment for other errors
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleMark = async (status) => {
    setMsg({ text: '', type: '' });
    setMarking(true);
    try {
      await attendanceAPI.mark({
        date: new Date().toISOString().split('T')[0],
        status,
        latitude: null,
        longitude: null,
      });
      setMsg({ text: `✓ Marked as ${status} for today!`, type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Could not mark attendance.', type: 'error' });
    }
    setMarking(false);
  };

  // Build a map of date → status for quick lookup
  const recordMap = {};
  records.forEach(r => { recordMap[r.date] = r.status; });

  const today = new Date().toISOString().split('T')[0];
  const alreadyMarked = !!recordMap[today];

  // Stats
  const present = records.filter(r => r.status === 'Present').length;
  const leave   = records.filter(r => r.status === 'Leave').length;
  const absent  = records.filter(r => r.status === 'Absent').length;

  // Calendar helpers
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const prevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); };
  const nextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); };

  const getDayColor = (dateStr) => {
    const s = recordMap[dateStr];
    if (!s) return '';
    if (s === 'Present') return 'bg-teal-500 text-white';
    if (s === 'Leave')   return 'bg-amber-400 text-white';
    if (s === 'Absent')  return 'bg-red-400 text-white';
    return '';
  };

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div>
    </div>
  );

  if (isLocked) {
    return (
      <div className="max-w-2xl p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-4 shadow-sm">
        <div className="text-4xl">🔒</div>
        <h3 className="font-bold text-slate-800 text-base">Attendance Restricted</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Attendance will be enabled after your internship has been officially approved and assigned.
        </p>
        <div className="pt-2">
          <a href="/dashboard" className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-md transition-all">
            Back to Dashboard
          </a>
        </div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="space-y-4">
        <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center">
          <p className="text-2xl mb-3">📋</p>
          <p className="font-semibold text-slate-700 text-sm">No Active Internship Assignment</p>
          <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto">
            Daily attendance marking becomes available once the Admin assigns you to a project and plant.
            Please check your application status on the <a href="/student/apply" className="text-sail-accent font-semibold underline">My Application</a> page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Logged',  value: records.length, color: 'text-slate-800' },
          { label: 'Present',       value: present,        color: 'text-teal-600' },
          { label: 'On Leave',      value: leave,          color: 'text-amber-600' },
          { label: 'Absent',        value: absent,         color: 'text-red-600' },
        ].map(c => (
          <div key={c.label} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-card text-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase">{c.label}</p>
            <p className={`text-2xl font-black mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Mark today */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h3 className="font-bold text-slate-800">Mark Today's Attendance</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {today} · Internship: {assignment.start_date} → {assignment.end_date}
            </p>
          </div>
          {alreadyMarked && (
            <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              recordMap[today] === 'Present' ? 'bg-teal-50 text-teal-700 border-teal-200' :
              recordMap[today] === 'Leave'   ? 'bg-amber-50 text-amber-700 border-amber-200' :
              'bg-red-50 text-red-600 border-red-200'
            }`}>
              ✓ {recordMap[today]} — Already marked
            </span>
          )}
        </div>

        {alreadyMarked ? (
          <p className="text-xs text-slate-400">
            You have already marked attendance for today. Come back tomorrow.
          </p>
        ) : (
          <div className="flex gap-4">
            <button
              onClick={() => handleMark('Present')}
              disabled={marking}
              className="flex-1 py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-sm cursor-pointer disabled:opacity-50 transition-colors"
            >
              ✓ Mark Present
            </button>
            <button
              onClick={() => handleMark('Leave')}
              disabled={marking}
              className="flex-1 py-4 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-sm cursor-pointer disabled:opacity-50 transition-colors"
            >
              📋 Apply Leave
            </button>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex items-center gap-4 text-[10px] text-slate-400">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-teal-500 inline-block"></span>Present</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>Leave</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>Absent</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-slate-200 inline-block"></span>No record</span>
        </div>
      </div>

      {/* Calendar view */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg cursor-pointer text-slate-600 font-bold">‹</button>
          <h3 className="font-bold text-slate-800">{MONTHS[calMonth]} {calYear}</h3>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg cursor-pointer text-slate-600 font-bold">›</button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 mb-2">
          {DAYS.map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-slate-400 py-1">{d}</div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells before first day */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {/* Day cells */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === today;
            const colorClass = getDayColor(dateStr);
            return (
              <div
                key={day}
                className={`aspect-square flex items-center justify-center rounded-lg text-xs font-semibold transition-colors
                  ${colorClass || (isToday ? 'ring-2 ring-sail-accent text-sail-accent font-bold' : 'text-slate-600 hover:bg-slate-50')}`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent log */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Recent Attendance Log</h3>
        </div>
        <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
          {records.length === 0 && (
            <p className="text-center py-8 text-sm text-slate-400">No records yet. Mark your first attendance above.</p>
          )}
          {[...records].reverse().map(r => (
            <div key={r.id} className="px-6 py-3 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">{r.date}</span>
              <span className={`px-2.5 py-1 rounded-full font-bold ${
                r.status === 'Present' ? 'bg-teal-50 text-teal-700' :
                r.status === 'Leave'   ? 'bg-amber-50 text-amber-700' :
                'bg-red-50 text-red-600'
              }`}>
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentAttendance;
