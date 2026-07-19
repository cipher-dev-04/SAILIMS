import React, { useState, useEffect } from 'react';
import { interviewsAPI } from '../../services/api';

const CommitteeInterviews = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [scores, setScores] = useState({});
  const [statuses, setStatuses] = useState({});
  const [remarks, setRemarks] = useState({});
  const [filter, setFilter] = useState('Scheduled');
  const [expandedInterviewId, setExpandedInterviewId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await interviewsAPI.list(filter ? { status_filter: filter } : {});
      setInterviews(res.data);
    } catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const handleSubmitScore = async (interviewId) => {
    const score = parseFloat(scores[interviewId]);
    const recommended_status = statuses[interviewId] || 'Selected';
    const remark = remarks[interviewId] || '';
    if (isNaN(score) || score < 0 || score > 10) {
      setMsg({ text: 'Score must be a number between 0 and 10.', type: 'error' });
      return;
    }
    if (!remark.trim()) { setMsg({ text: 'Please enter performance remarks.', type: 'error' }); return; }
    setMsg({ text: '', type: '' });
    try {
      await interviewsAPI.submitScore(interviewId, { score, recommended_status, remarks: remark });
      setMsg({ text: 'Evaluation submitted successfully! Result forwarded to Admins.', type: 'success' });
      setScores(s => ({ ...s, [interviewId]: '' }));
      setRemarks(r => ({ ...r, [interviewId]: '' }));
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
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

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex gap-2 shadow-card items-center">
        {['Scheduled', 'Conducted', ''].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${filter === f ? 'bg-sail-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {f || 'All'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400">{interviews.length} interviews</span>
      </div>

      <div className="space-y-4">
        {interviews.length === 0 && (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 text-sm text-slate-400">
            No interviews assigned to you.
          </div>
        )}
        {interviews.map(inter => {
          const app = inter.application;
          const student = app?.student;
          const user = student?.user;
          const isExpanded = expandedInterviewId === inter.id;

          return (
            <div key={inter.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-bold text-slate-850 text-base">
                      {user ? `${user.first_name} ${user.last_name}` : `Application #${inter.application_id}`}
                    </p>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      inter.status === 'Scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      inter.status === 'Conducted' ? 'bg-teal-50 text-teal-700 border-teal-200' :
                      'bg-red-50 text-red-600 border-red-200'
                    }`}>
                      {inter.status}
                    </span>
                    {app?.sector && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                        {app.sector}
                      </span>
                    )}
                  </div>
                  {student && (
                    <p className="text-xs text-slate-500 mt-1">
                      {student.college?.name} · {student.branch} · CGPA: {student.cgpa}
                    </p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    📅 {new Date(inter.interview_date).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setExpandedInterviewId(isExpanded ? null : inter.id)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {isExpanded ? 'Hide Candidate Profile' : 'View Candidate Profile'}
                  </button>
                  {inter.status !== 'Conducted' && (
                    <a
                      href={inter.zoom_link}
                      target="_blank" rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm"
                    >
                      🎥 Join Meeting
                    </a>
                  )}
                </div>
              </div>

              {/* Expandable Candidate details */}
              {isExpanded && (
                <div className="p-4 bg-slate-50 border border-slate-250 rounded-xl space-y-3 text-xs">
                  <h4 className="font-bold text-slate-700 text-xs border-b border-slate-200 pb-1">Candidate Detailed Info</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                      <p className="text-slate-800 font-semibold">{user?.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Mobile</p>
                      <p className="text-slate-800 font-semibold">{student?.mobile || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Discipline</p>
                      <p className="text-slate-800 font-semibold">{student?.discipline || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Enrollment No</p>
                      <p className="text-slate-800 font-semibold">{student?.enrollment_no || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Project Preferences with Tech Stack and Type */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Project Preferences & Tech Stack Requirements</p>
                    <div className="grid grid-cols-1 gap-2">
                      {[app?.project_preference_1, app?.project_preference_2, app?.project_preference_3]
                        .filter(Boolean)
                        .map((pref, i) => (
                          <div key={pref.id || i} className="p-2.5 bg-white border border-slate-200 rounded-lg">
                            <p className="font-bold text-slate-700">Pref {i + 1}: {pref.title}</p>
                            <p className="text-slate-500 text-[10px] mt-0.5 line-clamp-2">{pref.description}</p>
                            {pref.tech_stack && (
                              <p className="text-[10px] text-indigo-650 mt-1"><b>Tech Stack Needed:</b> {pref.tech_stack}</p>
                            )}
                            {pref.project_type && (
                              <p className="text-[10px] text-emerald-650 mt-0.5"><b>Type:</b> {pref.project_type}</p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>

                  {app?.statement_of_purpose && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Statement of Purpose</p>
                      <p className="text-slate-650 bg-white p-3 border border-slate-200 rounded-lg whitespace-pre-line italic">
                        {app.statement_of_purpose}
                      </p>
                    </div>
                  )}

                  {app?.documents && app.documents.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Attached Documents</p>
                      <div className="flex flex-wrap gap-2">
                        {app.documents.map(doc => (
                          <a
                            key={doc.id}
                            href={`http://localhost:8000/${doc.file_path}`}
                            target="_blank" rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-semibold text-sail-accent hover:bg-slate-100 flex items-center gap-1.5"
                          >
                            📄 {doc.document_type}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {inter.status === 'Scheduled' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Submit Evaluation</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1 font-semibold">Score (0.0 – 10.0)</label>
                      <input
                        type="number" step="0.1" min="0" max="10"
                        value={scores[inter.id] || ''}
                        onChange={e => setScores(s => ({ ...s, [inter.id]: e.target.value }))}
                        placeholder="8.5"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-semibold">Recommendation</label>
                      <select
                        value={statuses[inter.id] || 'Selected'}
                        onChange={e => setStatuses(s => ({ ...s, [inter.id]: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none bg-white"
                      >
                        <option value="Selected">Select Candidate</option>
                        <option value="Rejected">Reject Candidate</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-slate-400 mb-1 font-semibold">Remarks / Assessment</label>
                      <textarea
                        value={remarks[inter.id] || ''}
                        onChange={e => setRemarks(r => ({ ...r, [inter.id]: e.target.value }))}
                        rows={2}
                        placeholder="Candidate showed strong domain knowledge..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none resize-none bg-white"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => handleSubmitScore(inter.id)}
                    className="px-5 py-2 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Submit & Forward to Admins
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CommitteeInterviews;
