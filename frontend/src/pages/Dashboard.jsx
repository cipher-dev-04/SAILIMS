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
          const [collegeRes, studentsRes] = await Promise.all([
            api.get('/colleges/me'),
            api.get('/colleges/my-students')
          ]);
          setData({ college: collegeRes.data, students: studentsRes.data });
        } catch (collegeErr) {
          // 404 = college not yet created/linked by admin — show pending state
          if (collegeErr.response?.status === 404) {
            setData({ college: null, students: [] });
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

        {/* Application status timeline */}
        {hasActiveApp ? (
          <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-3">Application Pipeline</h3>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Track ID: #{app.id} | Applied for: {app.sector}</p>
                <p className="text-base font-bold text-sail-dark mt-1">Current Status: <span className="text-sail-accent">{app.status}</span></p>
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

        {/* Assignment, Attendance and Reports */}
        {assignment ? (
          <div className="grid md:grid-cols-2 gap-6">
            
            {/* Daily Attendance marking */}
            <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-3">Mark Daily Attendance</h3>
              <p className="text-xs text-slate-500 mb-4">Marking logs your IP address ({window.location.hostname}) and GPS coordinates.</p>
              
              <div className="flex gap-4">
                <button onClick={() => handleMarkAttendance('Present')} className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs cursor-pointer">
                  Mark Present
                </button>
                <button onClick={() => handleMarkAttendance('Leave')} className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs cursor-pointer">
                  Request Leave
                </button>
              </div>

              {/* Display recent attendance count */}
              <div className="mt-6 border-t border-slate-100 pt-4 flex justify-between text-xs text-slate-400">
                <p>Total logged dates: <b>{attendance.length} days</b></p>
                <p>Active Period: <b>{assignment.start_date} to {assignment.end_date}</b></p>
              </div>
            </div>

            {/* Monthly Progress report upload */}
            <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-400 tracking-wide uppercase mb-3">Submit Monthly Report</h3>
              
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Billing Month</label>
                    <input type="month" required id="report_month_input" className="w-full p-2 border border-slate-200 rounded text-xs focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">PDF File</label>
                    <input type="file" required id="report_file_input" accept=".pdf" className="w-full text-xs" />
                  </div>
                </div>
                <button type="submit" className="w-full py-2.5 bg-sail-dark hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer">
                  Upload PDF Report
                </button>
              </form>
            </div>
            
            {/* If completed, show certificate download link */}
            {assignment.status === 'Completed' && (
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
        ) : (
          hasActiveApp && app.status === 'Offer Accepted' && (
            <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center">
              <p className="text-sm text-slate-600">
                You have accepted the offer! The SAIL Administrator will match you to a Project and Guide shortly.
              </p>
            </div>
          )
        )}
      </div>
    );
  };

  // --- SUB-DASHBOARD: COLLEGE PLACEMENT CELL ---
  const renderCollegeDashboard = () => {
    const college = data?.college;
    const students = data?.students || [];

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

    const handleToggleStudent = (appId) => {
      setSelectedAppIds(prev =>
        prev.includes(appId)
          ? prev.filter(id => id !== appId)
          : prev.length < 15 ? [...prev, appId] : prev
      );
    };

    const handleForwardShortlist = async () => {
      setError('');
      setSuccessMsg('');
      if (selectedAppIds.length === 0) {
        setError("Please select at least 1 student to forward.");
        return;
      }
      try {
        const res = await api.post('/colleges/forward-shortlist', selectedAppIds);
        setSuccessMsg(res.data.detail);
        setSelectedAppIds([]);
        fetchDashboardData();
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to forward shortlist.");
      }
    };

    const statusColor = (status) => {
      const map = {
        'Draft': 'bg-slate-100 text-slate-600',
        'Submitted': 'bg-blue-100 text-blue-700',
        'Under Review': 'bg-amber-100 text-amber-700',
        'Shortlisted': 'bg-purple-100 text-purple-700',
        'Interview Scheduled': 'bg-indigo-100 text-indigo-700',
        'Selected': 'bg-teal-100 text-teal-700',
        'Offer Sent': 'bg-green-100 text-green-700',
        'Offer Accepted': 'bg-emerald-100 text-emerald-700',
        'Rejected': 'bg-red-100 text-red-600',
        'No Application': 'bg-slate-100 text-slate-400',
      };
      return map[status] || 'bg-slate-100 text-slate-600';
    };

    // College record not yet linked — show waiting state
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

    const alreadyForwarded = students.filter(s => s.verified_by_college);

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
          <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wide ${
            college.is_verified ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {college.is_verified ? '✔ VERIFIED' : '⏳ PENDING VERIFICATION'}
          </span>
        </div>

        {/* ── STUDENT ROSTER ─────────────────────────────────────────── */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-700">Registered Students</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {students.length} student{students.length !== 1 ? 's' : ''} registered · {selectedAppIds.length}/15 selected for shortlist
              </p>
            </div>
            <button
              onClick={handleForwardShortlist}
              disabled={selectedAppIds.length === 0}
              className="px-5 py-2 bg-sail-accent hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-xl text-xs shadow-sm transition duration-150 cursor-pointer disabled:cursor-not-allowed"
            >
              Forward {selectedAppIds.length > 0 ? `(${selectedAppIds.length})` : ''} to SAIL →
            </button>
          </div>

          {students.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No students have registered under your college yet.
              <br />Use the "Authorize Student Emails" section below to pre-authorize them.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 uppercase text-[10px] tracking-wide">
                    <th className="px-4 py-3 text-left w-10">#</th>
                    <th className="px-4 py-3 text-left">Student</th>
                    <th className="px-4 py-3 text-left">Enroll No.</th>
                    <th className="px-4 py-3 text-left">Branch / Discipline</th>
                    <th className="px-4 py-3 text-center">CGPA</th>
                    <th className="px-4 py-3 text-center">Application Status</th>
                    <th className="px-4 py-3 text-center">Forwarded</th>
                    <th className="px-4 py-3 text-center">Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s, idx) => {
                    const hasApp = !!s.application_id;
                    const isSelected = selectedAppIds.includes(s.application_id);
                    const canSelect = hasApp && !['Rejected', 'No Application'].includes(s.application_status);
                    return (
                      <tr key={s.id} className={`transition-colors ${
                        isSelected ? 'bg-red-50' : 'hover:bg-slate-50'
                      }`}>
                        <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{s.first_name} {s.last_name}</p>
                          <p className="text-slate-400">{s.email}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-mono">{s.enrollment_no}</td>
                        <td className="px-4 py-3 text-slate-600">{s.branch}<br /><span className="text-[10px] text-slate-400">{s.discipline}</span></td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-bold ${
                            s.cgpa >= 8.5 ? 'text-teal-600' : s.cgpa >= 7 ? 'text-blue-600' : 'text-amber-600'
                          }`}>{s.cgpa.toFixed(2)}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${statusColor(s.application_status)}`}>
                            {s.application_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {s.verified_by_college
                            ? <span className="text-teal-600 font-bold">✔</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {canSelect ? (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleStudent(s.application_id)}
                              disabled={!isSelected && selectedAppIds.length >= 15}
                              className="w-4 h-4 accent-red-600 cursor-pointer"
                            />
                          ) : (
                            <span className="text-[10px] text-slate-300">N/A</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {alreadyForwarded.length > 0 && (
            <div className="px-6 py-3 bg-teal-50 border-t border-teal-100 text-[11px] text-teal-700">
              ✔ <strong>{alreadyForwarded.length}</strong> student(s) already forwarded to SAIL in the current cycle.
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
                    <option value="IT">IT / Technical</option>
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
