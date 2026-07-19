import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user, role } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Local state for actions
  const [inputText, setInputText] = useState('');
  const [inputNum, setInputNum] = useState('');
  const [selectVal, setSelectVal] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedAppIds, setSelectedAppIds] = useState([]); // College shortlist selection
  const [collegeFilter, setCollegeFilter] = useState('All');
  const [collegeSearch, setCollegeSearch] = useState('');
  const [rejectionAppId, setRejectionAppId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);

  // Fetch dashboards summary based on role
  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      if (role.startsWith('Admin')) {
        // Admin gets colleges, projects, applications list
        const [collegesRes, appsRes, projsRes] = await Promise.all([
          api.get('/colleges'),
          api.get('/applications'),
          api.get('/projects')
        ]);
        setData({
          colleges: collegesRes.data,
          applications: appsRes.data,
          projects: projsRes.data
        });
      } else if (role === 'Student') {
        // Student gets profile status, active assignment, attendance logs
        try {
          const profileRes = await api.get('/students/me');
          let assignment = null;
          let attendance = [];
          try {
            const assignRes = await api.get('/assignments/me');
            assignment = assignRes.data;
            const attRes = await api.get('/attendance/records');
            attendance = attRes.data;
          } catch (e) {
            // No assignment yet
          }
          setData({
            student: profileRes.data,
            assignment,
            attendance
          });
        } catch (e) {
          setError("Please ensure student profile is fully registered.");
        }
      } else if (role === 'Project Guide') {
        const projsRes = await api.get('/projects');
        const assignsRes = await api.get('/assignments');
        const reportsRes = await api.get('/reports/list');
        setData({
          projects: projsRes.data,
          assignments: assignsRes.data,
          reports: reportsRes.data
        });
      } else if (role === 'Plant/Unit HRD') {
        const projsRes = await api.get('/projects');
        const assignsRes = await api.get('/assignments');
        const reportsRes = await api.get('/reports/list');
        const paymentsRes = await api.get('/payments');
        setData({
          projects: projsRes.data,
          assignments: assignsRes.data,
          reports: reportsRes.data,
          payments: paymentsRes.data
        });
      } else if (role === 'Selection Committee') {
        const interviewsRes = await api.get('/interviews');
        setData({
          interviews: interviewsRes.data
        });
      } else if (role === 'Super Admin') {
        const [usersRes, projsRes, auditRes] = await Promise.all([
          api.get('/auth/users'),
          api.get('/projects'),
          api.get('/auth/audit-logs')
        ]);
        setData({
          users: usersRes.data,
          projects: projsRes.data,
          auditLogs: auditRes.data
        });
      } else if (role === 'Director Personnel') {
        const projsRes = await api.get('/projects?status_filter=Pending Director Approval');
        const allProjsRes = await api.get('/projects');
        setData({
          pendingProjects: projsRes.data,
          allProjects: allProjsRes.data
        });
      } else if (role === 'Project Evaluation Committee') {
        const projsRes = await api.get('/projects?status_filter=Pending PEC Review');
        const allProjsRes = await api.get('/projects');
        setData({
          pendingProjects: projsRes.data,
          allProjects: allProjsRes.data
        });
      } else if (role === 'College Placement Cell') {
        try {
          const [collegeRes, appsRes] = await Promise.all([
            api.get('/colleges/me'),
            api.get('/applications')
          ]);
          setData({ college: collegeRes.data, applications: appsRes.data });
        } catch (collegeErr) {
          // 404 = college not yet created/linked by admin — show pending state
          if (collegeErr.response?.status === 404) {
            setData({ college: null, applications: [] });
          } else {
            throw collegeErr;
          }
        }
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch dashboard summaries. Ensure API backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role) {
      fetchDashboardData();
    }
  }, [role]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-dark border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-700 text-sm rounded-xl">
        {error}
        <button onClick={fetchDashboardData} className="ml-4 font-bold underline">Retry</button>
      </div>
    );
  }

  // --- SUB-DASHBOARD: STUDENT ---
  const renderStudentDashboard = () => {
    const student = data?.student;
    const assignment = data?.assignment;
    const attendance = data?.attendance || [];

    // applications live inside student.applications from /students/me
    const apps = student?.applications || [];
    const app = apps.find(a => !['Rejected', 'Completed', 'Offer Rejected'].includes(a.status)) || apps[0] || null;
    const hasActiveApp = !!app;

    const handleMarkAttendance = async (statusVal) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.post('/attendance/mark', {
          date: new Date().toISOString().split('T')[0],
          status: statusVal,
          latitude: 22.7196, // Dummy SAIL Bhilai coords
          longitude: 81.5663
        });
        setSuccessMsg("Attendance successfully logged!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Could not log attendance. Ensure it wasn't already marked today.");
      }
    };

    const handleOfferAction = async (actionVal) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.post(`/applications/${app.id}/offer/action`, { action: actionVal });
        setSuccessMsg(`Offer letter successfully ${actionVal === 'Accept' ? 'accepted!' : 'declined.'}`);
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Action failed.");
      }
    };

    const handleReportSubmit = async (e) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const fileInput = document.getElementById('report_file_input');
      const monthInput = document.getElementById('report_month_input');
      
      if (!fileInput.files[0] || !monthInput.value) {
        setError("Both billing month and PDF file are required.");
        return;
      }

      const form = new FormData();
      form.append('report_month', monthInput.value);
      form.append('report_file', fileInput.files[0]);

      try {
        await api.post('/reports/submit', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccessMsg("Monthly report successfully submitted!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Submission failed.");
      }
    };

    const isApproved = hasActiveApp && ['Approved', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status);

    const renderModuleCard = ({ title, description, isCardLocked, lockedReason, tooltipText, activeContent }) => {
      return (
        <div 
          className={`p-6 rounded-2xl border transition-all duration-300 relative group shadow-sm bg-white
            ${isCardLocked 
              ? 'border-slate-200 opacity-60 bg-slate-50/50 hover:bg-slate-100/50' 
              : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
            }`}
        >
          {/* Tooltip on hover for locked modules */}
          {isCardLocked && (
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 bg-slate-900 text-white text-[10px] p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-center shadow-lg leading-relaxed z-20">
              {tooltipText}
            </div>
          )}

          <div className="flex items-start justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                {isCardLocked ? '🔒' : '⭐'} {title}
              </h4>
              <p className="text-xs text-slate-500 mt-1">{description}</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            {isCardLocked ? (
              <p className="text-xs text-slate-400 italic font-semibold">{lockedReason}</p>
            ) : (
              activeContent
            )}
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}
        
        {/* Profile Details */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-3">My Student Profile</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div><p className="text-slate-400">Enrollment ID</p><p className="font-bold text-slate-800">{student?.enrollment_no}</p></div>
            <div><p className="text-slate-400">College / Institute</p><p className="font-bold text-slate-800">{student?.college?.name}</p></div>
            <div><p className="text-slate-400">Discipline / Branch</p><p className="font-bold text-slate-800">{student?.discipline} ({student?.branch})</p></div>
            <div><p className="text-slate-400">CGPA Status</p><p className="font-bold text-slate-800">{student?.cgpa} / 10.00</p></div>
          </div>
        </div>

        {/* Application Status Tracker */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase">Application Progress</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {/* Stage 1: Registration */}
            <div className="p-3 border border-emerald-200 bg-emerald-50 rounded-xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase">1. Registration</span>
              <span className="text-xs font-bold text-emerald-700 mt-1">✅ Completed</span>
            </div>
            {/* Stage 2: Terms Accepted */}
            <div className="p-3 border border-emerald-200 bg-emerald-50 rounded-xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase">2. Terms Accepted</span>
              <span className="text-xs font-bold text-emerald-700 mt-1">✅ Completed</span>
            </div>
            {/* Stage 3: Application Submitted */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp ? 'border-slate-200 bg-slate-50' :
              app.status === 'Draft' ? 'border-amber-200 bg-amber-50' :
              'border-emerald-200 bg-emerald-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">3. Submitted</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp ? 'text-slate-400' :
                app.status === 'Draft' ? 'text-amber-700' :
                'text-emerald-700'
              }`}>
                {!hasActiveApp ? '⚪ Waiting' :
                 app.status === 'Draft' ? 'Draft' :
                 '✅ Completed'}
              </span>
            </div>
            {/* Stage 4: College Review */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp || app.status === 'Draft' ? 'border-slate-200 bg-slate-50' :
              app.status === 'Rejected by College' || app.college_review_status === 'Rejected' ? 'border-rose-200 bg-rose-50' :
              app.verified_by_college || ['Shortlisted by College', 'Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'border-emerald-200 bg-emerald-50' :
              'border-amber-200 bg-amber-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">4. College Review</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp || app.status === 'Draft' ? 'text-slate-400' :
                app.status === 'Rejected by College' || app.college_review_status === 'Rejected' ? 'text-rose-700' :
                app.verified_by_college || ['Shortlisted by College', 'Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'text-emerald-700' :
                'text-amber-700'
              }`}>
                {!hasActiveApp || app.status === 'Draft' ? '⚪ Waiting' :
                 app.status === 'Rejected by College' || app.college_review_status === 'Rejected' ? '❌ Rejected' :
                 app.verified_by_college || ['Shortlisted by College', 'Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? '✅ Approved' :
                 '🟡 Pending'}
              </span>
            </div>
            {/* Stage 5: College Shortlisted */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review'].includes(app.status) ? 'border-slate-200 bg-slate-50' :
              app.status === 'Rejected by College' ? 'border-rose-200 bg-rose-50' :
              app.college_shortlisted || ['Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'border-emerald-200 bg-emerald-50' :
              'border-amber-200 bg-amber-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">5. Shortlisted</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review'].includes(app.status) ? 'text-slate-400' :
                app.status === 'Rejected by College' ? 'text-rose-700' :
                app.college_shortlisted || ['Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'text-emerald-700' :
                'text-amber-700'
              }`}>
                {!hasActiveApp || ['Draft', 'Submitted', 'Pending College Review'].includes(app.status) ? '⚪ Waiting' :
                 app.status === 'Rejected by College' ? '❌ Rejected' :
                 app.college_shortlisted || ['Forwarded to Admin', 'Verified by Admin', 'Approved', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? '✅ Shortlisted' :
                 '🟡 Pending'}
              </span>
            </div>
            {/* Stage 6: Admin Approval */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College'].includes(app.status) ? 'border-slate-200 bg-slate-50' :
              app.status === 'Rejected' ? 'border-rose-200 bg-rose-50' :
              ['Approved', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'border-emerald-200 bg-emerald-50' :
              'border-amber-200 bg-amber-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">6. Admin Approval</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College'].includes(app.status) ? 'text-slate-400' :
                app.status === 'Rejected' ? 'text-rose-700' :
                ['Approved', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'text-emerald-700' :
                'text-amber-700'
              }`}>
                {!hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College'].includes(app.status) ? '⚪ Waiting' :
                 app.status === 'Rejected' ? '❌ Rejected' :
                 ['Approved', 'Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? '✅ Approved' :
                 '🟡 Pending'}
              </span>
            </div>
            {/* Stage 7: Interview */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review'].includes(app.status) ? 'border-slate-200 bg-slate-50' :
              app.status === 'Interview Scheduled' ? 'border-blue-200 bg-blue-50' :
              'border-emerald-200 bg-emerald-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">7. Interview</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review'].includes(app.status) ? 'text-slate-400' :
                app.status === 'Interview Scheduled' ? 'text-blue-700' :
                'text-emerald-700'
              }`}>
                {!hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review'].includes(app.status) ? '⚪ Not Started' :
                 app.status === 'Interview Scheduled' ? '🟡 Scheduled' :
                 '✅ Completed'}
              </span>
            </div>
            {/* Stage 8: Selection Result */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review', 'Interview Scheduled'].includes(app.status) ? 'border-slate-200 bg-slate-50' :
              app.status === 'Rejected' ? 'border-rose-200 bg-rose-50' :
              ['Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'border-emerald-200 bg-emerald-50' :
              'border-amber-200 bg-amber-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">8. Selection Result</span>
              <span className={`text-xs font-bold mt-1 ${
                !hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review', 'Interview Scheduled'].includes(app.status) ? 'text-slate-400' :
                app.status === 'Rejected' ? 'text-rose-700' :
                ['Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? 'text-emerald-700' :
                'text-amber-700'
              }`}>
                {!hasActiveApp || ['Draft', 'Submitted', 'Pending College Review', 'Shortlisted by College', 'Forwarded to Admin', 'Under Review', 'Interview Scheduled'].includes(app.status) ? '⚪ Waiting' :
                 app.status === 'Rejected' ? '❌ Rejected' :
                 ['Selected', 'Offer Sent', 'Offer Accepted', 'Assigned', 'Completed'].includes(app.status) ? '✅ Selected' :
                 '🟡 Waiting'}
              </span>
            </div>
            {/* Stage 9: Project Allocation */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !assignment ? 'border-slate-200 bg-slate-50' : 'border-emerald-200 bg-emerald-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">9. Project Allocation</span>
              <span className={`text-xs font-bold mt-1 ${
                !assignment ? 'text-slate-400' : 'text-emerald-700'
              }`}>
                {!assignment ? '⚪ Waiting' : '✅ Allocated'}
              </span>
            </div>
            {/* Stage 10: Internship Started */}
            <div className={`p-3 border rounded-xl flex flex-col justify-between ${
              !assignment || assignment.status !== 'Active' ? 'border-slate-200 bg-slate-50' : 'border-emerald-200 bg-emerald-50'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase">10. Internship Started</span>
              <span className={`text-xs font-bold mt-1 ${
                !assignment || assignment.status !== 'Active' ? 'text-slate-400' : 'text-emerald-700'
              }`}>
                {!assignment || assignment.status !== 'Active' ? '⚪ Waiting' : '✅ Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Application Status Timeline Details Card */}
        {hasActiveApp ? (
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-3">Application Pipeline</h3>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Track ID: #{app.id} | Applied for: {app.sector}</p>
                <p className="text-base font-bold text-sail-dark mt-1">Current Status: <span className="text-sail-accent">{app.status}</span></p>
                {app.status === 'Rejected by College' && app.college_rejection_reason && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
                    ❌ <strong>Rejection Reason:</strong> {app.college_rejection_reason}
                  </div>
                )}
                {app.interview && (
                  <div className="mt-4 p-4 bg-indigo-50/50 border border-indigo-200 text-indigo-900 rounded-2xl text-xs space-y-2 max-w-md">
                    <p className="font-bold text-indigo-950 flex items-center gap-1.5 text-sm">
                      🎥 Interview Scheduled
                    </p>
                    <p><b>Date & Time:</b> {new Date(app.interview.interview_date).toLocaleString()}</p>
                    <p>
                      <b>Join Interview:</b>{' '}
                      <a
                        href={app.interview.zoom_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 underline font-bold"
                      >
                        Launch Zoom Meeting
                      </a>
                    </p>
                  </div>
                )}
              </div>
              
              {/* Offer Letter Action */}
              {app.status === 'Offer Sent' && (
                <div className="flex items-center gap-3">
                  <a 
                    href={`http://localhost:8000/${app.offer_letter_url}`} 
                    target="_blank" rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-700"
                  >
                    View Offer PDF
                  </a>
                  <button onClick={() => handleOfferAction('Accept')} className="px-4 py-2 bg-teal-600 text-white rounded-lg text-xs font-bold hover:bg-teal-700 cursor-pointer">
                    Accept Offer
                  </button>
                  <button onClick={() => handleOfferAction('Reject')} className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 cursor-pointer">
                    Decline
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 bg-blue-50 border border-blue-200 rounded-2xl text-center">
            <p className="text-sm text-slate-600 mb-4">You have not submitted an internship application draft yet.</p>
            <a href="/student/apply" className="px-5 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-md">
              Create Application Draft
            </a>
          </div>
        )}

        {/* Modules Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Module 1: Bank Details */}
          {renderModuleCard({
            title: "Bank Details",
            description: "Submit/update your bank details for monthly stipend disbursement.",
            isCardLocked: !isApproved,
            lockedReason: "Your application is under review. Bank details can only be added after your application has been approved.",
            tooltipText: "Complete your application and wait for Admin approval to access this section.",
            activeContent: (
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 font-semibold text-emerald-600">✓ Access Unlocked</span>
                <a href="/student/bank" className="px-4 py-2 bg-sail-accent hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm">
                  Go to Bank Details
                </a>
              </div>
            )
          })}

          {/* Module 2: Daily Attendance */}
          {renderModuleCard({
            title: "Daily Attendance",
            description: "Mark daily present or request leaves for your matched project duration.",
            isCardLocked: !isApproved,
            lockedReason: "Attendance will be enabled after your internship has been officially approved and assigned.",
            tooltipText: "Available after internship approval and project allocation.",
            activeContent: !assignment ? (
              <p className="text-xs text-slate-500 italic">Awaiting project allocation to enable attendance marking.</p>
            ) : (
              <div className="space-y-4">
                <p className="text-[11px] text-slate-400">Marking logs your IP address and GPS coordinates.</p>
                <div className="flex gap-3">
                  <button onClick={() => handleMarkAttendance('Present')} className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-all">
                    Mark Present
                  </button>
                  <button onClick={() => handleMarkAttendance('Leave')} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-all">
                    Request Leave
                  </button>
                </div>
                <div className="mt-3 border-t border-slate-100 pt-3 flex justify-between text-[11px] text-slate-400">
                  <p>Logged: <b>{attendance.length} days</b></p>
                  <p>Period: <b>{assignment.start_date} to {assignment.end_date}</b></p>
                </div>
              </div>
            )
          })}

          {/* Module 3: Daily Activity Log */}
          {renderModuleCard({
            title: "Daily Activity Log",
            description: "Keep a record of your daily activities, tasks, and project updates.",
            isCardLocked: !isApproved,
            lockedReason: "Activity logging is available only after project allocation.",
            tooltipText: "This feature will be enabled after project allocation.",
            activeContent: !assignment ? (
              <p className="text-xs text-slate-500 italic">Awaiting project allocation to enable activity logging.</p>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 font-semibold text-emerald-600">✓ Daily Activity Log Active</span>
                <span className="text-[11px] bg-indigo-50 border border-indigo-200 text-indigo-700 px-2.5 py-1 rounded-full font-bold">
                  Active Logging
                </span>
              </div>
            )
          })}

          {/* Module 4: Report Submission */}
          {renderModuleCard({
            title: "Report Submission",
            description: "Submit monthly progress reports for your Guide and HRD approval.",
            isCardLocked: !isApproved,
            lockedReason: "You can submit reports only after your internship begins.",
            tooltipText: "This feature will be enabled after your internship officially starts.",
            activeContent: !assignment ? (
              <p className="text-xs text-slate-500 italic">Awaiting project allocation to enable report submission.</p>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleReportSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Month</label>
                      <input type="month" required id="report_month_input" className="w-full p-2 border border-slate-200 rounded text-xs focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">PDF File</label>
                      <input type="file" required id="report_file_input" accept=".pdf" className="w-full text-xs" />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-2 bg-sail-dark hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer transition-all">
                    Upload PDF Report
                  </button>
                </form>
              </div>
            )
          })}

          {/* Module 5: Internship Assignment */}
          {renderModuleCard({
            title: "Internship Assignment",
            description: "Your matched project, guide, and SAIL plant allocation details.",
            isCardLocked: !isApproved,
            lockedReason: "Allocation details will be displayed here once project matching is complete.",
            tooltipText: "Internship assignment details are locked until approval.",
            activeContent: !assignment ? (
              <p className="text-xs text-slate-500 italic">Matching in progress by SAIL Administrator.</p>
            ) : (
              <div className="space-y-2 text-xs text-slate-600">
                <div><p className="text-slate-400 text-[10px] uppercase font-bold">Matched Project</p><p className="font-bold text-slate-800">{assignment.project?.title}</p></div>
                <div><p className="text-slate-400 text-[10px] uppercase font-bold">Project Guide</p><p className="font-bold text-slate-800">{assignment.guide?.user?.first_name} {assignment.guide?.user?.last_name}</p></div>
                <div><p className="text-slate-400 text-[10px] uppercase font-bold">Plant / Unit</p><p className="font-bold text-slate-800">{assignment.plant?.name} ({assignment.unit?.name})</p></div>
              </div>
            )
          })}

          {/* If completed, show certificate download link */}
          {assignment && assignment.status === 'Completed' && (
            <div className="md:col-span-2 p-6 bg-teal-50 border border-teal-200 rounded-2xl flex items-center justify-between">
              <div>
                <h4 className="font-bold text-teal-800 text-sm">Congratulations! Internship Completed.</h4>
                <p className="text-xs text-teal-600 mt-1">Your certificate has been generated and approved by the SAIL training division.</p>
              </div>
              <a 
                href="/student/reports"
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs shadow-md"
              >
                Download Certificate PDF
              </a>
            </div>
          )}
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: COLLEGE PLACEMENT CELL ---
  const renderCollegeDashboard = () => {
    const college = data?.college;
    const applications = data?.applications || [];

    const handleUploadLetter = async (e) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const authFile = document.getElementById('college_auth_file');
      if (!authFile.files[0]) {
        setError("Please select a signed authorization PDF/image first.");
        return;
      }
      const form = new FormData();
      form.append('auth_doc', authFile.files[0]);
      try {
        await api.post('/colleges/documents', form, { headers: { 'Content-Type': 'multipart/form-data' } });
        setSuccessMsg("Verification document uploaded successfully!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Upload failed.");
      }
    };

    const handleSubmitList = async (e) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const emailsList = inputText.split(',').map(em => em.trim()).filter(em => em);
      if (emailsList.length === 0) {
        setError("Please enter at least one valid student email address.");
        return;
      }
      try {
        await api.post('/colleges/students/submit', emailsList);
        setSuccessMsg(`Successfully authorized ${emailsList.length} student email(s).`);
        setInputText('');
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Email list submission failed.");
      }
    };

    const handleShortlist = async (appId) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.post(`/applications/${appId}/college-shortlist`);
        setSuccessMsg("✓ Application successfully approved for shortlisting!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to shortlist application.");
      }
    };

    const handleForward = async (appId) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.post(`/applications/${appId}/college-forward`);
        setSuccessMsg("✓ Application forwarded to Admin successfully!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to forward application.");
      }
    };

    const handleReject = async (e) => {
      e.preventDefault();
      if (!rejectionReason.trim()) {
        setError("Rejection reason is mandatory.");
        return;
      }
      setError('');
      setSuccessMsg('');
      try {
        await api.post(`/applications/${rejectionAppId}/college-reject`, { reason: rejectionReason });
        setSuccessMsg("✓ Application rejected successfully.");
        setRejectionAppId(null);
        setRejectionReason('');
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Rejection failed.");
      }
    };

    const statusColor = (status) => {
      const map = {
        'Draft': 'bg-slate-100 text-slate-600 border border-slate-200',
        'Pending College Review': 'bg-amber-100 text-amber-700 border border-amber-200',
        'Shortlisted by College': 'bg-teal-100 text-teal-800 border border-teal-200',
        'Rejected by College': 'bg-red-100 text-red-700 border border-red-200',
        'Forwarded to Admin': 'bg-blue-100 text-blue-700 border border-blue-200',
        'Verified by Admin': 'bg-emerald-100 text-emerald-800 border border-emerald-200',
        'Interview Scheduled': 'bg-indigo-100 text-indigo-700 border border-indigo-200',
        'Interviewed': 'bg-purple-100 text-purple-700 border border-purple-200',
        'Selected': 'bg-green-100 text-green-700 border border-green-200',
        'Offer Sent': 'bg-cyan-100 text-cyan-700 border border-cyan-200',
        'Offer Accepted': 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'Offer Rejected': 'bg-red-100 text-red-600 border border-red-200',
        'Rejected': 'bg-red-100 text-red-700 border border-red-200',
        'Completed': 'bg-slate-100 text-slate-700 border border-slate-200',
      };
      return map[status] || 'bg-slate-100 text-slate-600';
    };

    if (!college) {
      return (
        <div className="p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-3">
          <p className="text-2xl">⏳</p>
          <h3 className="text-sm font-bold text-amber-800">College Profile Pending Admin Setup</h3>
          <p className="text-xs text-amber-700 max-w-md mx-auto">
            Your account has been created, but an Admin MTI/SDTD has not yet linked your institution's college profile.
            Please contact the SAIL Training Division to complete the setup.
          </p>
        </div>
      );
    }

    const shortlistedApps = applications.filter(a => a.college_shortlisted);
    const shortlistedCount = shortlistedApps.length;

    // Filter and search logic
    const filteredApps = applications.filter(app => {
      // 1. Status Filter
      let matchStatus = true;
      if (collegeFilter === 'Pending Review') {
        matchStatus = app.status === 'Pending College Review';
      } else if (collegeFilter === 'Shortlisted') {
        matchStatus = app.status === 'Shortlisted by College';
      } else if (collegeFilter === 'Rejected') {
        matchStatus = app.status === 'Rejected by College';
      } else if (collegeFilter === 'Forwarded') {
        matchStatus = [
          'Forwarded to Admin', 'Verified by Admin', 'Interview Scheduled', 'Interviewed', 'Selected', 'Rejected'
        ].includes(app.status);
      }
      
      if (!matchStatus) return false;

      // 2. Text Search
      if (collegeSearch.trim() !== '') {
        const query = collegeSearch.toLowerCase();
        const fullName = `${app.student.user.first_name} ${app.student.user.last_name}`.toLowerCase();
        const email = app.student.user.email.toLowerCase();
        const enroll = app.student.enrollment_no.toLowerCase();
        
        return fullName.includes(query) || email.includes(query) || enroll.includes(query);
      }
      
      return true;
    });

    return (
      <div className="space-y-6">
        {successMsg && <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>}
        {error && <div className="p-4 bg-red-100 text-red-700 rounded-xl text-xs font-semibold">{error}<button className="ml-3 underline" onClick={() => setError('')}>Dismiss</button></div>}

        {/* College info header */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">College Profile</p>
            <h2 className="text-base font-extrabold text-slate-800 mt-0.5">{college.name}</h2>
            <p className="text-xs text-slate-500 mt-1">{college.category} · NIRF Rank #{college.nirf_rank} · TPO: {college.placement_officer_name}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold">
              Shortlisted: {shortlistedCount}/15
            </span>
            <span className={`px-3 py-1.5 rounded-xl text-[10px] font-bold tracking-wide ${
              college.is_verified ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {college.is_verified ? '✔ VERIFIED' : '⏳ PENDING VERIFICATION'}
            </span>
          </div>
        </div>

        {/* Limit Warning */}
        {shortlistedCount >= 15 && (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold flex items-center gap-2">
            ⚠️ <strong>Maximum limit of 15 shortlisted students has been reached.</strong> No more applications can be approved for shortlisting.
          </div>
        )}

        {/* ── APPLICATIONS TABLE ─────────────────────────────────────────── */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-700">Student Applications</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Showing {filteredApps.length} of {applications.length} application(s)
                </p>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Pending Review', 'Shortlisted', 'Rejected', 'Forwarded'].map(f => (
                  <button
                    key={f}
                    onClick={() => setCollegeFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      collegeFilter === f ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search Name, Enroll No, Email..."
                  value={collegeSearch}
                  onChange={e => setCollegeSearch(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          </div>

          {filteredApps.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No student applications match the selected filters or search queries.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 uppercase text-[10px] tracking-wide border-b border-slate-100">
                    <th className="px-4 py-3">Student Details</th>
                    <th className="px-4 py-3">Enroll No.</th>
                    <th className="px-4 py-3">Course & Branch</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">App Date</th>
                    <th className="px-4 py-3">Documents</th>
                    <th className="px-4 py-3">Current Status</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.map(app => {
                    const resumeDoc = app.documents?.find(d => d.document_type === 'Resume');
                    const collegeIdDoc = app.documents?.find(d => d.document_type === 'College_ID');
                    const aadharDoc = app.documents?.find(d => d.document_type === 'Aadhar_Card');
                    const isShortlisted = app.college_shortlisted;
                    const canShortlist = app.status === 'Pending College Review' && shortlistedCount < 15;
                    const canReject = app.status === 'Pending College Review';
                    const canForward = app.status === 'Shortlisted by College';

                    return (
                      <tr key={app.id} className="hover:bg-slate-50/50 transition">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{app.student.user.first_name} {app.student.user.last_name}</p>
                          <p className="text-slate-400 text-[10px]">{app.student.user.email}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-mono font-medium">{app.student.enrollment_no}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {app.student.discipline}
                          <span className="block text-[10px] text-slate-400">{app.student.branch}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {new Date(app.student.created_at).getFullYear()}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1 text-[10px]">
                            {resumeDoc && (
                              <a href={`http://localhost:8000/${resumeDoc.file_path}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-medium hover:underline">
                                📄 Resume
                              </a>
                            )}
                            {collegeIdDoc && (
                              <a href={`http://localhost:8000/${collegeIdDoc.file_path}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-medium hover:underline">
                                🪪 College ID
                              </a>
                            )}
                            {aadharDoc && (
                              <a href={`http://localhost:8000/${aadharDoc.file_path}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-medium hover:underline">
                                💳 Aadhaar Card
                              </a>
                            )}
                            <button onClick={() => setSelectedApp(app)} className="text-[#DC2626] font-medium text-left hover:underline cursor-pointer">
                              📝 SOP Content
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor(app.status)}`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedApp(app)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                            >
                              View
                            </button>

                            {canShortlist && (
                              <button
                                onClick={() => handleShortlist(app.id)}
                                className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold cursor-pointer"
                              >
                                Shortlist
                              </button>
                            )}

                            {canReject && (
                              <button
                                onClick={() => { setRejectionAppId(app.id); setRejectionReason(''); }}
                                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            )}

                            {canForward && (
                              <button
                                onClick={() => handleForward(app.id)}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold cursor-pointer flex items-center gap-0.5"
                              >
                                Forward
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── BOTTOM UTILITIES ───────────────────────────────────────── */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Upload Authorization Letter */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-2">Upload Authorization Letter</h3>
            <p className="text-xs text-slate-500 mb-4">Stamped / signed document for admin verification.</p>
            <form onSubmit={handleUploadLetter} className="space-y-3">
              <input type="file" required id="college_auth_file" className="w-full text-xs" />
              <button type="submit" className="w-full py-2.5 bg-sail-dark hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer">
                Submit for Verification
              </button>
            </form>
          </div>

          {/* Pre-authorize student emails */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-2">Authorize Student Emails</h3>
            <p className="text-xs text-slate-500 mb-4">Comma-separated emails allowed to register under your college.</p>
            <form onSubmit={handleSubmitList} className="space-y-3">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="student1@college.edu.in, student2@college.edu.in"
                className="w-full h-20 p-2.5 border border-slate-200 rounded-lg text-xs focus:outline-none"
              />
              <button type="submit" className="w-full py-2.5 bg-sail-accent hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer">
                Authorize Emails
              </button>
            </form>
          </div>
        </div>

        {/* --- VIEW APPLICATION MODAL --- */}
        {selectedApp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col p-6 animate-hero-fade">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="font-bold text-slate-800 text-base">Application Details · #{selectedApp.id}</h3>
                <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer">✕</button>
              </div>
              
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-slate-400">Student Name</p><p className="font-bold text-slate-800 text-sm">{selectedApp.student.user.first_name} {selectedApp.student.user.last_name}</p></div>
                  <div><p className="text-slate-400">Email Address</p><p className="font-bold text-slate-800 font-mono">{selectedApp.student.user.email}</p></div>
                  <div><p className="text-slate-400">Enrollment ID</p><p className="font-bold text-slate-800 font-mono">{selectedApp.student.enrollment_no}</p></div>
                  <div><p className="text-slate-400">CGPA</p><p className="font-bold text-slate-800">{parseFloat(selectedApp.student.cgpa).toFixed(2)}</p></div>
                  <div><p className="text-slate-400">Course / Discipline</p><p className="font-bold text-slate-800">{selectedApp.student.discipline}</p></div>
                  <div><p className="text-slate-400">Branch</p><p className="font-bold text-slate-800">{selectedApp.student.branch}</p></div>
                </div>
                
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-slate-400 font-bold mb-1">Statement of Purpose (SOP)</p>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-slate-600 whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto font-mono text-[11px]">
                    {selectedApp.statement_of_purpose}
                  </div>
                </div>
                
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-slate-400 font-bold mb-2">Uploaded Documents</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.documents.map(doc => (
                      <a
                        key={doc.id}
                        href={`http://localhost:8000/${doc.file_path}`}
                        target="_blank" rel="noopener noreferrer"
                        className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-200 flex items-center gap-1.5"
                      >
                        📄 {doc.document_type.replace('_', ' ')}
                      </a>
                    ))}
                    {selectedApp.documents.length === 0 && <p className="text-slate-400">No documents uploaded.</p>}
                  </div>
                </div>

                {selectedApp.college_rejection_reason && (
                  <div className="border-t border-slate-100 pt-3 bg-red-50 p-3 rounded-xl border border-red-200">
                    <p className="text-red-700 font-bold mb-1">College Rejection Reason</p>
                    <p className="text-red-600 font-semibold">{selectedApp.college_rejection_reason}</p>
                  </div>
                )}
              </div>
              
              <div className="mt-6 border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button onClick={() => setSelectedApp(null)} className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs cursor-pointer">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- REJECTION DIALOG MODAL --- */}
        {rejectionAppId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full flex flex-col p-6 animate-hero-fade">
              <h3 className="font-bold text-slate-800 text-base mb-2">Reject Application</h3>
              <p className="text-xs text-slate-400 mb-4">Please provide a mandatory reason for rejecting this student's application. The student will be able to view this reason on their dashboard.</p>
              
              <form onSubmit={handleReject} className="space-y-4">
                <div>
                  <textarea
                    required
                    rows={4}
                    value={rejectionReason}
                    onChange={e => setRejectionReason(e.target.value)}
                    placeholder="e.g., Academic credentials do not match department eligibility list."
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-red-500 font-medium"
                  />
                </div>
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => { setRejectionAppId(null); setRejectionReason(''); }} className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300 cursor-pointer">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 cursor-pointer">
                    Reject Application
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- SUB-DASHBOARD: GUIDE ---
  const renderGuideDashboard = () => {
    const projects = data?.projects || [];
    const assignments = data?.assignments || [];
    const reports = data?.reports || [];

    const handleCreateProject = async (e) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const title = document.getElementById('proj_title').value;
      const desc = document.getElementById('proj_desc').value;
      const sector = document.getElementById('proj_sector').value;
      const max_interns = parseInt(document.getElementById('proj_max_interns').value);

      try {
        await api.post('/projects', {
          title, description: desc, sector, max_interns,
          plant_id: 1 // Bhilai Steel Plant (Default for guide test)
        });
        setSuccessMsg("Project proposal submitted for HRD Approval!");
        fetchDashboardData();
        // Clear fields
        document.getElementById('proj_title').value = '';
        document.getElementById('proj_desc').value = '';
      } catch (err) {
        setError(err.response?.data?.detail || "Proposal submission failed.");
      }
    };

    const handleReviewReport = async (e, reportId) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const remarks = document.getElementById(`remarks_${reportId}`).value;
      const rating = document.getElementById(`rating_${reportId}`).value;
      const eval_type = document.getElementById(`eval_type_${reportId}`).value;

      try {
        await api.post(`/reports/${reportId}/review`, { remarks, rating, evaluation_type: eval_type });
        setSuccessMsg("Report review submitted successfully!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Review submission failed.");
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Propose a Project */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Propose new project</h3>
            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Project Title</label>
                <input type="text" required id="proj_title" className="w-full p-2.5 border border-slate-200 rounded focus:outline-none" placeholder="e.g. ERP System integration" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Detailed Description</label>
                <textarea required id="proj_desc" className="w-full h-20 p-2.5 border border-slate-200 rounded focus:outline-none" placeholder="Project deliverables, stacks, tasks..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Sector Track</label>
                  <select id="proj_sector" className="w-full p-2 border border-slate-200 rounded focus:outline-none">
                    <option value="Technical">Technical</option>
                    <option value="Management">Management</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Intern Slots</label>
                  <input type="number" required id="proj_max_interns" min="1" max="5" defaultValue="1" className="w-full p-2 border border-slate-200 rounded focus:outline-none" />
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-sail-accent hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer">
                Submit Project Draft
              </button>
            </form>
          </div>

          {/* Assigned Interns */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">My Assigned Interns</h3>
            
            <div className="space-y-3 overflow-y-auto max-h-[320px]">
              {assignments.map(assign => (
                <div key={assign.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <h4 className="font-bold text-slate-800">{assign.student.user.first_name} {assign.student.user.last_name}</h4>
                    <p className="text-[10px] text-slate-400">{assign.student.college.name}</p>
                    <p className="text-[10px] text-sail-accent font-semibold mt-1">Project: {assign.project.title}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-teal-50 text-teal-700 font-semibold rounded text-[10px] border border-teal-100">
                    {assign.status}
                  </span>
                </div>
              ))}
              {assignments.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">No interns assigned to your projects currently.</p>
              )}
            </div>
          </div>
        </div>

        {/* Review monthly progress reports */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Review Submitted Reports</h3>
          
          <div className="space-y-4">
            {reports.filter(r => r.status === 'Submitted').map(rep => (
              <div key={rep.id} className="p-4 border border-slate-100 rounded-xl text-xs flex flex-col sm:flex-row gap-4 items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-800">Billing Month: {rep.report_month}</h4>
                  <p className="text-slate-400">Intern: {rep.student_id} | Submitted At: {new Date(rep.submitted_at).toLocaleDateString()}</p>
                  <a href={`http://localhost:8000/${rep.report_file_path}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-sail-accent font-semibold underline">
                    Open PDF Report
                  </a>
                </div>

                <form onSubmit={(e) => handleReviewReport(e, rep.id)} className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 w-full sm:w-auto">
                  <select id={`rating_${rep.id}`} className="p-1.5 border border-slate-200 rounded text-xs">
                    <option value="A">Grade A (Excellent)</option>
                    <option value="B">Grade B (Good)</option>
                    <option value="C">Grade C (Satisfactory)</option>
                    <option value="D">Grade D (Unsatisfactory)</option>
                  </select>
                  
                  <select id={`eval_type_${rep.id}`} className="p-1.5 border border-slate-200 rounded text-xs">
                    <option value="Monthly">Monthly Evaluation</option>
                    <option value="Final">Final Completion</option>
                  </select>

                  <input type="text" required id={`remarks_${rep.id}`} placeholder="Feedback comments" className="p-1.5 border border-slate-200 rounded text-xs w-48" />

                  <button type="submit" className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded font-bold text-xs cursor-pointer">
                    Approve
                  </button>
                </form>
              </div>
            ))}
            {reports.filter(r => r.status === 'Submitted').length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No pending progress reports for review.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: PLANT HRD ---
  const renderHRDDashboard = () => {
    const projects = data?.projects || [];
    const reports = data?.reports || [];
    const payments = data?.payments || [];

    const handleApproveProject = async (projId, actionVal) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.put(`/projects/${projId}/hrd-review`, { status: actionVal, remarks: "Reviewed by Plant HRD Coordinator" });
        setSuccessMsg(`Project successfully ${actionVal.toLowerCase()}! ${actionVal === 'Approved' ? 'Forwarded to Evaluation Committee.' : ''}`);
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Action failed.");
      }
    };

    const handleForwardPayment = async (reportId) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.post(`/reports/${reportId}/forward`);
        setSuccessMsg("Stipend advice verified and forwarded to Admin MTI/SDTD!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Forwarding action failed.");
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Guide project approval requests */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Pending Project Proposals</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {projects.filter(p => p.status === 'Pending HRD Approval').map(proj => (
                <div key={proj.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <h4 className="font-bold text-slate-800">{proj.title}</h4>
                    <p className="text-[10px] text-slate-400">Proposed by: {proj.guide.user.first_name} {proj.guide.user.last_name}</p>
                    <p className="text-[10px] text-slate-400">Sector: {proj.sector} | Max Interns: {proj.max_interns}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleApproveProject(proj.id, 'Approved')} className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded font-semibold text-[10px] cursor-pointer">
                      Approve
                    </button>
                    <button onClick={() => handleApproveProject(proj.id, 'Rejected')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded font-semibold text-[10px] cursor-pointer">
                      Reject
                    </button>
                  </div>
                </div>
              ))}
              {projects.filter(p => p.status === 'Pending HRD Approval').length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">No project proposals pending approval.</p>
              )}
            </div>
          </div>

          {/* Stipend verification lists */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Stipend Forwarding Queue</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {reports.filter(r => r.status === 'Approved').map(rep => {
                // Find matching payment advice
                const matchingPayment = payments.find(p => p.assignment_id === rep.assignment_id && p.report_month === rep.report_month);
                if (matchingPayment && matchingPayment.status !== 'Pending HRD Forward') return null;
                
                return (
                  <div key={rep.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                    <div>
                      <h4 className="font-bold text-slate-800">Billing Month: {rep.report_month}</h4>
                      <p className="text-[10px] text-slate-400">Assignment ID: #{rep.assignment_id}</p>
                      <p className="text-[10px] text-teal-600 font-semibold mt-1">Status: Guide Remarks Approved</p>
                    </div>
                    <button onClick={() => handleForwardPayment(rep.id)} className="px-4 py-1.5 bg-sail-accent hover:bg-red-700 text-white rounded font-semibold text-[10px] cursor-pointer">
                      Forward Payment
                    </button>
                  </div>
                );
              })}
              {reports.filter(r => r.status === 'Approved').length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">No stipend payments pending verification.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: COMMITTEE ---
  const renderCommitteeDashboard = () => {
    const interviews = data?.interviews || [];

    const handleGradeCandidate = async (e, interviewId) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      const score = parseFloat(document.getElementById(`score_${interviewId}`).value);
      const recStatus = document.getElementById(`rec_status_${interviewId}`).value;
      const remarks = document.getElementById(`remarks_${interviewId}`).value;

      try {
        await api.post(`/interviews/${interviewId}/score`, { score, recommended_status: recStatus, remarks });
        setSuccessMsg("Evaluation grading submitted successfully!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Grading submission failed.");
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Scheduled Interviews & Evaluations</h3>
          <div className="space-y-4">
            {interviews.filter(i => i.status === 'Scheduled').map(inter => (
              <div key={inter.id} className="p-4 border border-slate-100 rounded-xl flex flex-col md:flex-row gap-4 justify-between items-start text-xs hover:bg-slate-50">
                <div>
                  <h4 className="font-bold text-slate-800">Candidate ID: {inter.application_id}</h4>
                  <p className="text-slate-400 mt-1">Date: {new Date(inter.interview_date).toLocaleString()}</p>
                  <a href={inter.zoom_link} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-800 rounded text-[10px] font-bold border border-blue-200">
                    Join Video Conference Link
                  </a>
                </div>

                <form onSubmit={(e) => handleGradeCandidate(e, inter.id)} className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 w-full md:w-auto">
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Score (0-10)</label>
                    <input type="number" step="0.1" min="0" max="10" required id={`score_${inter.id}`} placeholder="8.5" className="p-1 border border-slate-200 rounded text-xs w-16" />
                  </div>
                  
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Decision</label>
                    <select id={`rec_status_${inter.id}`} className="p-1 border border-slate-200 rounded text-xs">
                      <option value="Selected">Select Candidate</option>
                      <option value="Rejected">Reject Candidate</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-[9px] text-slate-400 mb-0.5">Remarks / Assessment</label>
                    <input type="text" required id={`remarks_${inter.id}`} placeholder="Interview performance remarks" className="p-1 border border-slate-200 rounded text-xs w-48" />
                  </div>

                  <button type="submit" className="mt-4 px-4 py-1.5 bg-sail-accent hover:bg-red-700 text-white rounded font-bold text-xs cursor-pointer">
                    Submit Grade
                  </button>
                </form>
              </div>
            ))}
            {interviews.filter(i => i.status === 'Scheduled').length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No scheduled interviews currently assigned to you.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: ADMINISTRATIVE (MTI & SDTD) ---
  const renderAdminDashboard = () => {
    const colleges = data?.colleges || [];
    const applications = data?.applications || [];
    const projects = data?.projects || [];

    const handleVerifyCollege = async (collegeId) => {
      setError('');
      setSuccessMsg('');
      try {
        await api.put(`/colleges/${collegeId}/verify`);
        setSuccessMsg("College successfully approved and verified!");
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Approval action failed.");
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        {/* Status statistics grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm text-left">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Colleges Registered</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{colleges.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm text-left">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Intern Applications</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{applications.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm text-left">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Proposed Projects</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{projects.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm text-left">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Active Interns</p>
            <p className="text-2xl font-black text-sail-accent mt-1">
              {applications.filter(a => a.status === 'Assigned').length}
            </p>
          </div>
        </div>

        {/* Verification lists and queues */}
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* Verify Colleges Placement cells queue */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Verify Registered Colleges</h3>
            
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {colleges.filter(c => !c.is_verified).map(col => (
                <div key={col.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <h4 className="font-bold text-slate-800">{col.name}</h4>
                    <p className="text-[10px] text-slate-400">NIRF Category: {col.category} (Rank #{col.nirf_rank})</p>
                    {col.auth_doc_url && (
                      <a href={`http://localhost:8000/${col.auth_doc_url}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-sail-accent font-semibold underline block mt-1">
                        View Authorization doc
                      </a>
                    )}
                  </div>
                  <button onClick={() => handleVerifyCollege(col.id)} className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded font-semibold text-[10px] cursor-pointer">
                    Approve College
                  </button>
                </div>
              ))}
              {colleges.filter(c => !c.is_verified).length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">No colleges pending verification review.</p>
              )}
            </div>
          </div>

          {/* Intern applications review pipeline */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Applications Review Queue</h3>
            
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {applications.filter(a => a.status === 'Submitted').map(app => (
                <div key={app.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <h4 className="font-bold text-slate-800">{app.student.user.first_name} {app.student.user.last_name}</h4>
                    <p className="text-[10px] text-slate-400">College: {app.student.college.name}</p>
                    <p className="text-[10px] text-slate-400">Sector: {app.sector} | CGPA: {app.student.cgpa}</p>
                  </div>
                  <a href={`/admin/applications`} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded font-semibold text-[10px]">
                    Manage
                  </a>
                </div>
              ))}
              {applications.filter(a => a.status === 'Submitted').length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">No new student applications in verification queue.</p>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: SUPER ADMIN ---
  const renderSuperAdminDashboard = () => {
    const users = data?.users || [];
    const projects = data?.projects || [];
    const auditLogs = data?.auditLogs || [];

    const handleResetPassword = async (userId) => {
      const newPwd = window.prompt('Enter new temporary password for user ID #' + userId);
      if (!newPwd) return;
      try {
        await api.post(`/auth/admin/users/${userId}/reset-password`, { password: newPwd });
        setSuccessMsg('Password reset successfully!');
      } catch (err) {
        setError(err.response?.data?.detail || 'Reset failed.');
      }
    };
    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        {/* Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Users</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{users.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Projects</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{projects.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Audit Events</p>
            <p className="text-2xl font-black text-sail-accent mt-1">{auditLogs.length}</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* User Management */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">All System Users</h3>
            <div className="space-y-2 max-h-[320px] overflow-y-auto">
              {users.map(u => (
                <div key={u.id} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <p className="font-bold text-slate-800">{u.first_name} {u.last_name}</p>
                    <p className="text-[10px] text-slate-400">{u.email} &mdash; <span className="font-semibold text-sail-dark">{u.role}</span></p>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      u.is_active ? 'bg-teal-50 text-teal-700 border-teal-100' : 'bg-red-50 text-red-600 border-red-100'
                    }`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                    <button
                      onClick={() => handleResetPassword(u.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold cursor-pointer"
                    >
                      Reset Pwd
                    </button>
                  </div>
                </div>
              ))}
              {users.length === 0 && <p className="text-xs text-slate-400 text-center py-8">No users found.</p>}
            </div>
          </div>

          {/* Audit Log */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Recent Audit Events</h3>
            <div className="space-y-2 max-h-[320px] overflow-y-auto font-mono">
              {auditLogs.slice(0, 20).map(log => (
                <div key={log.id} className="p-2.5 border border-slate-100 rounded-lg text-[10px] bg-slate-50 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-sail-dark">{log.action_type}</span>
                    <span className="text-slate-400 ml-2">table: {log.table_name} #{log.record_id}</span>
                  </div>
                  <span className="text-slate-400 ml-4 shrink-0">{new Date(log.created_at).toLocaleTimeString()}</span>
                </div>
              ))}
              {auditLogs.length === 0 && <p className="text-xs text-slate-400 text-center py-8">No recent audit events.</p>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: DIRECTOR PERSONNEL ---
  const renderDirectorDashboard = () => {
    const pendingProjects = data?.pendingProjects || [];
    const allProjects = data?.allProjects || [];

    const handleDirectorDecision = async (projId, statusVal) => {
      setError('');
      setSuccessMsg('');
      const comments = window.prompt(`Enter comments for ${statusVal} decision (optional):`) || '';
      try {
        await api.put(`/projects/${projId}/director-approval`, { status: statusVal, comments });
        setSuccessMsg(`Project ${statusVal.toLowerCase()} by Director!`);
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || 'Decision submission failed.');
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Awaiting Director Sign-off</p>
            <p className="text-2xl font-black text-sail-accent mt-1">{pendingProjects.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Approved</p>
            <p className="text-2xl font-black text-teal-600 mt-1">{allProjects.filter(p => p.status === 'Approved').length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Projects</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{allProjects.length}</p>
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Projects Awaiting Director Approval</h3>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {pendingProjects.map(proj => (
              <div key={proj.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:bg-slate-50">
                <div>
                  <h4 className="font-bold text-slate-800">{proj.title}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Guide: {proj.guide?.user?.first_name} {proj.guide?.user?.last_name} &bull; Plant: {proj.plant?.name}</p>
                  <p className="text-[10px] text-slate-400">Sector: {proj.sector} &bull; Max Interns: {proj.max_interns}</p>
                  <p className="text-[10px] text-amber-600 font-semibold mt-1">Status: {proj.status}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDirectorDecision(proj.id, 'Approved')}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded font-semibold text-[10px] cursor-pointer"
                  >
                    Final Approve
                  </button>
                  <button
                    onClick={() => handleDirectorDecision(proj.id, 'Rejected')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded font-semibold text-[10px] cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
            {pendingProjects.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No projects pending Director approval.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- SUB-DASHBOARD: PROJECT EVALUATION COMMITTEE ---
  const renderPECDashboard = () => {
    const pendingProjects = data?.pendingProjects || [];
    const allProjects = data?.allProjects || [];

    const handlePECDecision = async (projId, statusVal) => {
      setError('');
      setSuccessMsg('');
      const comments = window.prompt(`Enter evaluation comments for ${statusVal} decision:`) || 'Reviewed by PEC';
      try {
        await api.put(`/projects/${projId}/pec-review`, { status: statusVal, comments });
        setSuccessMsg(`Project ${statusVal.toLowerCase()} by PEC!`);
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || 'Decision submission failed.');
      }
    };

    return (
      <div className="space-y-6">
        {successMsg && (
          <div className="p-4 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold">{successMsg}</div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Awaiting PEC Review</p>
            <p className="text-2xl font-black text-sail-accent mt-1">{pendingProjects.length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Approved by PEC</p>
            <p className="text-2xl font-black text-teal-600 mt-1">{allProjects.filter(p => p.status === 'Pending Director Approval' || p.status === 'Approved').length}</p>
          </div>
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Projects</p>
            <p className="text-2xl font-black text-sail-dark mt-1">{allProjects.length}</p>
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-4">Projects Pending PEC Evaluation</h3>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {pendingProjects.map(proj => (
              <div key={proj.id} className="p-4 border border-slate-100 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs hover:bg-slate-50">
                <div>
                  <h4 className="font-bold text-slate-800">{proj.title}</h4>
                  <p className="text-[10px] text-slate-500 mt-1">{proj.description?.substring(0, 120)}{proj.description?.length > 120 ? '...' : ''}</p>
                  <p className="text-[10px] text-slate-400 mt-1">Guide: {proj.guide?.user?.first_name} {proj.guide?.user?.last_name} &bull; Plant: {proj.plant?.name}</p>
                  <p className="text-[10px] text-blue-600 font-semibold mt-1">Status: {proj.status}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handlePECDecision(proj.id, 'Approved')}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded font-semibold text-[10px] cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handlePECDecision(proj.id, 'Rejected')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded font-semibold text-[10px] cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
            {pendingProjects.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No projects awaiting PEC review currently.</p>
            )}
          </div>
        </div>
      </div>
    );
  };
  // Switch display panel
  const renderDashboardContent = () => {
    switch (role) {
      case 'Student':
        return renderStudentDashboard();
      case 'College Placement Cell':
        return renderCollegeDashboard();
      case 'Project Guide':
        return renderGuideDashboard();
      case 'Plant/Unit HRD':
        return renderHRDDashboard();
      case 'Selection Committee':
        return renderCommitteeDashboard();
      case 'Admin MTI':
      case 'Admin SDTD':
        return renderAdminDashboard();
      case 'Super Admin':
        return renderSuperAdminDashboard();
      case 'Director Personnel':
        return renderDirectorDashboard();
      case 'Project Evaluation Committee':
        return renderPECDashboard();
      default:
        return <p className="text-xs text-slate-400">Unauthorized role view.</p>;
    }
  };


  return (
    <div className="space-y-4">
      {/* Welcome header widget */}
      <div className="p-6 bg-slate-900 rounded-3xl text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Hello, {user?.name}!</h2>
          <p className="text-xs text-slate-400 mt-1">Welcome to the SAIL Internship Management portal. Dashboard synced.</p>
        </div>
        <span className="px-4 py-1.5 bg-sail-accent rounded-xl text-xs font-bold text-white shadow-lg shadow-red-500/20 uppercase tracking-wide">
          {role}
        </span>
      </div>

      {renderDashboardContent()}
    </div>
  );
};

export default Dashboard;
