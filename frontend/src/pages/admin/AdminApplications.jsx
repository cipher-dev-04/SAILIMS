import React, { useState, useEffect } from 'react';
import { applicationsAPI, interviewsAPI } from '../../services/api';

const STATUS_FLOW = ['Shortlisted by College', 'Forwarded to Admin', 'Verified by Admin', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'];

const STATUS_COLORS = {
  Draft: 'bg-slate-100 text-slate-600',
  'Pending College Review': 'bg-amber-50 text-amber-600',
  'Shortlisted by College': 'bg-teal-50 text-teal-700',
  'Rejected by College': 'bg-red-50 text-red-600',
  'Forwarded to Admin': 'bg-blue-50 text-blue-700',
  'Verified by Admin': 'bg-emerald-50 text-emerald-800',
  'Under Review': 'bg-amber-50 text-amber-700',
  'Interview Scheduled': 'bg-indigo-50 text-indigo-700',
  Interviewed: 'bg-purple-50 text-purple-700',
  Selected: 'bg-teal-50 text-teal-700',
  'Offer Sent': 'bg-cyan-50 text-cyan-700',
  'Offer Accepted': 'bg-green-50 text-green-700',
  'Offer Rejected': 'bg-red-50 text-red-700',
  Assigned: 'bg-emerald-50 text-emerald-700',
  Completed: 'bg-slate-50 text-slate-700',
  Rejected: 'bg-red-100 text-red-700',
};

const AdminApplications = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Interview scheduling state
  const [interviewDate, setInterviewDate] = useState('');
  const [zoomLink, setZoomLink] = useState('');

  // Offer generation state
  const [stipend, setStipend] = useState('');
  const [duration, setDuration] = useState('2');

  const load = async () => {
    setLoading(true);
    try {
      const res = await applicationsAPI.list(filter ? { status_filter: filter } : {});
      setApps(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const act = async (fn, successMsg) => {
    setMsg({ text: '', type: '' });
    try {
      await fn();
      setMsg({ text: successMsg, type: 'success' });
      load();
      setSelected(null);
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const handleStatusUpdate = (id, status) =>
    act(() => applicationsAPI.updateStatus(id, status), `Application status updated to "${status}"`);

  const handleScheduleInterview = (appId) =>
    act(
      () => interviewsAPI.schedule({ application_id: appId, interview_date: interviewDate, zoom_link: zoomLink }),
      'Interview scheduled successfully!'
    );

  const handleGenerateOffer = async (appId) => {
    setMsg({ text: '', type: '' });
    try {
      const form = new FormData();
      form.append('stipend_amount', stipend);
      form.append('duration_months', duration);
      await applicationsAPI.generateOffer(appId, form);
      setMsg({ text: 'Offer letter generated and sent!', type: 'success' });
      load();
      setSelected(null);
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Offer generation failed.', type: 'error' });
    }
  };

  const statuses = ['', ...STATUS_FLOW, 'Rejected', 'Offer Rejected'];

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-4">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex flex-wrap gap-2 shadow-card">
        {statuses.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${filter === s ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {s || 'All'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 self-center">{apps.length} applications</span>
      </div>

      {/* Application list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="divide-y divide-slate-100">
          {apps.length === 0 && <p className="text-center py-10 text-sm text-slate-400">No applications match this filter.</p>}
          {apps.map(app => (
            <div key={app.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-semibold text-slate-800 text-sm">
                      {app.student.user.first_name} {app.student.user.last_name}
                    </p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_COLORS[app.status] || 'bg-slate-100 text-slate-600'}`}>
                      {app.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">
                      {app.sector}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {app.student.college.name} · {app.student.branch} · CGPA: {app.student.cgpa}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 italic line-clamp-1">{app.statement_of_purpose}</p>
                </div>
                <button
                  onClick={() => setSelected(selected?.id === app.id ? null : app)}
                  className="px-4 py-2 bg-sail-navy hover:bg-sail-navy-600 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0"
                >
                  {selected?.id === app.id ? 'Close' : 'Manage'}
                </button>
              </div>

              {/* Expanded action panel */}
              {selected?.id === app.id && (
                <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                  
                  {/* Documents */}
                  {app.documents?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Submitted Documents</p>
                      <div className="flex flex-wrap gap-2">
                        {app.documents.map(doc => (
                          <a
                            key={doc.id}
                            href={`http://localhost:8000/${doc.file_path}`}
                            target="_blank" rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-semibold text-sail-accent hover:bg-slate-100"
                          >
                            📄 {doc.document_type}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Status Actions */}
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Update Status</p>
                    <div className="flex flex-wrap gap-2">
                      {['Under Review', 'Verified by Admin', 'Approved', 'Selected', 'Rejected'].map(s => (
                        <button
                          key={s}
                          onClick={() => handleStatusUpdate(app.id, s)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            s === 'Rejected' ? 'bg-red-600 hover:bg-red-700 text-white' :
                            s === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' :
                            'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                        >
                          Mark: {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Schedule Interview */}
                  {['Forwarded to Admin', 'Verified by Admin', 'Under Review', 'Selected'].includes(app.status) && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Schedule Interview</p>
                      <div className="flex flex-wrap gap-3 items-end">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Date & Time</label>
                          <input
                            type="datetime-local"
                            value={interviewDate}
                            onChange={e => setInterviewDate(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none"
                          />
                        </div>
                        <div className="flex-1 min-w-[200px]">
                          <label className="block text-[10px] text-slate-400 mb-1">Zoom / Meet Link</label>
                          <input
                            type="url"
                            value={zoomLink}
                            onChange={e => setZoomLink(e.target.value)}
                            placeholder="https://zoom.us/j/..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none"
                          />
                        </div>
                        <button
                          onClick={() => handleScheduleInterview(app.id)}
                          disabled={!interviewDate || !zoomLink}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Schedule
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Generate Offer Letter */}
                  {['Selected', 'Interviewed'].includes(app.status) && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Generate Offer Letter</p>
                      <div className="flex flex-wrap gap-3 items-end">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Monthly Stipend (₹)</label>
                          <input
                            type="number"
                            value={stipend}
                            onChange={e => setStipend(e.target.value)}
                            placeholder="15000"
                            min="0"
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none w-32"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Duration (months)</label>
                          <select
                            value={duration}
                            onChange={e => setDuration(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none"
                          >
                            <option value="2">2 months</option>
                            <option value="3">3 months</option>
                            <option value="4">4 months</option>
                          </select>
                        </div>
                        <button
                          onClick={() => handleGenerateOffer(app.id)}
                          disabled={!stipend}
                          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Generate & Send Offer
                        </button>
                      </div>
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

export default AdminApplications;
