import React, { useState, useEffect } from 'react';
import { reportsAPI, assignmentsAPI, certificatesAPI } from '../../services/api';

const StudentReports = () => {
  const [assignment, setAssignment] = useState(null);
  const [reports, setReports] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [reportMonth, setReportMonth] = useState('');
  const [reportFile, setReportFile] = useState(null);
  const [isLocked, setIsLocked] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const assRes = await assignmentsAPI.getMyAssignment();
      setAssignment(assRes.data);
      const repRes = await reportsAPI.list({ assignment_id: assRes.data.id });
      setReports(repRes.data || []);
      const certRes = await certificatesAPI.list();
      setCerts(certRes.data || []);
    } catch (err) {
      if (err.response?.status === 403) {
        setIsLocked(true);
      }
      // no active assignment for other errors
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportFile || !reportMonth) { setMsg({ text: 'Month and PDF file are required.', type: 'error' }); return; }
    setMsg({ text: '', type: '' });
    setSubmitting(true);
    const fd = new FormData();
    fd.append('report_month', reportMonth);
    fd.append('report_file', reportFile);
    try {
      await reportsAPI.submit(fd);
      setMsg({ text: 'Monthly report submitted successfully!', type: 'success' });
      setReportMonth('');
      setReportFile(null);
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
    }
    setSubmitting(false);
  };

  const STATUS_COLOR = {
    Submitted: 'bg-blue-50 text-blue-700',
    Approved: 'bg-teal-50 text-teal-700',
    Rejected: 'bg-red-50 text-red-600',
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  if (isLocked) {
    return (
      <div className="max-w-2xl p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-4 shadow-sm">
        <div className="text-4xl">🔒</div>
        <h3 className="font-bold text-slate-800 text-base">Reports Restricted</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Report submission is available only after project assignment and internship start.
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
      <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
        No active internship assignment. Reports can be submitted after assignment.
      </div>
    );
  }

  const issuedCert = certs.find(c => c.assignment_id === assignment.id && c.status === 'Issued');

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* Certificate download (if issued) */}
      {issuedCert && (
        <div className="p-6 bg-teal-50 border border-teal-200 rounded-2xl flex items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-teal-800">🎓 Completion Certificate Available!</h3>
            <p className="text-xs text-teal-600 mt-1">Certificate No: {issuedCert.certificate_no}</p>
          </div>
          <a
            href={`http://localhost:8000/api/v1/certificates/${issuedCert.id}/download`}
            target="_blank" rel="noopener noreferrer"
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-md"
          >
            Download Certificate PDF
          </a>
        </div>
      )}

      {/* Submit report */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-4">Submit Monthly Progress Report</h3>
        <form onSubmit={handleSubmitReport} className="flex flex-wrap gap-4 items-end text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Billing Month</label>
            <input type="month" required value={reportMonth} onChange={e => setReportMonth(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-slate-400 mb-1 font-semibold">Progress Report PDF</label>
            <input type="file" accept=".pdf" required onChange={e => setReportFile(e.target.files[0])} className="w-full" />
          </div>
          <button type="submit" disabled={submitting}
            className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
            {submitting ? 'Uploading...' : 'Submit Report'}
          </button>
        </form>
      </div>

      {/* Reports list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Submitted Reports ({reports.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {reports.length === 0 && <p className="text-center py-8 text-sm text-slate-400">No reports submitted yet.</p>}
          {reports.map(rep => (
            <div key={rep.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-slate-800 text-sm">{rep.report_month}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Submitted: {new Date(rep.submitted_at).toLocaleDateString()}
                  {rep.reviewed_at && ` · Reviewed: ${new Date(rep.reviewed_at).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${STATUS_COLOR[rep.status] || 'bg-slate-100 text-slate-600'}`}>
                  {rep.status}
                </span>
                <a href={`http://localhost:8000/${rep.report_file_path}`}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold">
                  View PDF
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentReports;
