import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

// Public Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import RegisterStudent from './pages/RegisterStudent';
import RegisterCollege from './pages/RegisterCollege';
import RegisterGuide from './pages/RegisterGuide';
import RegisterCommittee from './pages/RegisterCommittee';
import Unauthorized from './pages/Unauthorized';

// Dashboard (role-based overview)
import Dashboard from './pages/Dashboard';

// Admin Pages
import AdminColleges from './pages/admin/AdminColleges';
import AdminApplications from './pages/admin/AdminApplications';
import AdminInterviews from './pages/admin/AdminInterviews';
import AdminProjects from './pages/admin/AdminProjects';
import AdminAssignments from './pages/admin/AdminAssignments';
import AdminPayments from './pages/admin/AdminPayments';
import AdminCertificates from './pages/admin/AdminCertificates';
import AdminHRDAccounts from './pages/admin/AdminHRDAccounts';
import SuperAdminUsers from './pages/superadmin/SuperAdminUsers';
import SuperAdminAuditLogs from './pages/superadmin/SuperAdminAuditLogs';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';

// Director Personnel Pages
import DirectorProjects from './pages/director/DirectorProjects';

// Project Evaluation Committee Pages
import PECProjects from './pages/pec/PECProjects';

// Student Pages
import StudentApplication from './pages/student/StudentApplication';
import StudentBankDetails from './pages/student/StudentBankDetails';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentReports from './pages/student/StudentReports';

// College Pages
import CollegeDocuments from './pages/college/CollegeDocuments';
import CollegeStudents from './pages/college/CollegeStudents';

// Guide Pages
import GuideProjects from './pages/guide/GuideProjects';
import GuideInterns from './pages/guide/GuideInterns';
import GuideReview from './pages/guide/GuideReview';

// HRD Pages
import HRDProjects from './pages/hrd/HRDProjects';
import HRDPayments from './pages/hrd/HRDPayments';

// Committee Pages
import CommitteeInterviews from './pages/committee/CommitteeInterviews';

// Smart redirect: if already logged in, go to dashboard
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

// Helper: wrap a page in Layout + PrivateRoute
const Protected = ({ roles, children }) => (
  <PrivateRoute allowedRoles={roles}>
    <Layout>{children}</Layout>
  </PrivateRoute>
);

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* ─── Public Routes ─────────────────────────────────── */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/register-student" element={<PublicOnlyRoute><RegisterStudent /></PublicOnlyRoute>} />
          <Route path="/register-college" element={<PublicOnlyRoute><RegisterCollege /></PublicOnlyRoute>} />
          <Route path="/register-guide" element={<PublicOnlyRoute><RegisterGuide /></PublicOnlyRoute>} />
          <Route path="/register-committee" element={<PublicOnlyRoute><RegisterCommittee /></PublicOnlyRoute>} />

          {/* ─── Dashboard (all roles) ──────────────────────────── */}
          <Route path="/dashboard" element={
            <PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>
          } />

          {/* ─── Admin Routes ───────────────────────────────────── */}
          <Route path="/admin/colleges" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminColleges /></Protected>
          } />
          <Route path="/admin/applications" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminApplications /></Protected>
          } />
          <Route path="/admin/interviews" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminInterviews /></Protected>
          } />
          <Route path="/admin/projects" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminProjects /></Protected>
          } />
          <Route path="/admin/assignments" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminAssignments /></Protected>
          } />
          <Route path="/admin/payments" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminPayments /></Protected>
          } />
          <Route path="/admin/certificates" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminCertificates /></Protected>
          } />
          <Route path="/admin/hrd-accounts" element={
            <Protected roles={['Admin MTI', 'Admin SDTD']}><AdminHRDAccounts /></Protected>
          } />
          {/* ─── Super Admin Routes ─────────────────────────── */}
          <Route path="/superadmin/manage" element={
            <Protected roles={['Super Admin']}><SuperAdminDashboard /></Protected>
          } />
          <Route path="/admin/users" element={
            <Protected roles={['Admin MTI', 'Admin SDTD', 'Super Admin']}><SuperAdminUsers /></Protected>
          } />
          <Route path="/admin/audit-logs" element={
            <Protected roles={['Admin MTI', 'Admin SDTD', 'Super Admin']}><SuperAdminAuditLogs /></Protected>
          } />

          {/* ─── Director Personnel Routes ───────────────────── */}
          <Route path="/director/projects" element={
            <Protected roles={['Director Personnel']}><DirectorProjects /></Protected>
          } />

          {/* ─── Project Evaluation Committee Routes ─────────── */}
          <Route path="/pec/projects" element={
            <Protected roles={['Project Evaluation Committee']}><PECProjects /></Protected>
          } />

          {/* ─── College Routes ─────────────────────────────────── */}
          <Route path="/college/documents" element={
            <Protected roles={['College Placement Cell']}><CollegeDocuments /></Protected>
          } />
          <Route path="/college/students" element={
            <Protected roles={['College Placement Cell']}><CollegeStudents /></Protected>
          } />

          {/* ─── Student Routes ─────────────────────────────────── */}
          <Route path="/student/apply" element={
            <Protected roles={['Student']}><StudentApplication /></Protected>
          } />
          <Route path="/student/bank" element={
            <Protected roles={['Student']}><StudentBankDetails /></Protected>
          } />
          <Route path="/student/attendance" element={
            <Protected roles={['Student']}><StudentAttendance /></Protected>
          } />
          <Route path="/student/reports" element={
            <Protected roles={['Student']}><StudentReports /></Protected>
          } />

          {/* ─── Guide Routes ───────────────────────────────────── */}
          <Route path="/guide/projects" element={
            <Protected roles={['Project Guide']}><GuideProjects /></Protected>
          } />
          <Route path="/guide/interns" element={
            <Protected roles={['Project Guide']}><GuideInterns /></Protected>
          } />
          <Route path="/guide/review" element={
            <Protected roles={['Project Guide']}><GuideReview /></Protected>
          } />

          {/* ─── Plant HRD Routes ───────────────────────────────── */}
          <Route path="/hrd/projects" element={
            <Protected roles={['Plant/Unit HRD']}><HRDProjects /></Protected>
          } />
          <Route path="/hrd/payments" element={
            <Protected roles={['Plant/Unit HRD']}><HRDPayments /></Protected>
          } />

          {/* ─── Committee Routes ───────────────────────────────── */}
          <Route path="/committee/interviews" element={
            <Protected roles={['Selection Committee']}><CommitteeInterviews /></Protected>
          } />

          {/* ─── Utility ────────────────────────────────────────── */}
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
