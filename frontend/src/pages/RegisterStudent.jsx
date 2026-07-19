import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SailLogo from '../components/SailLogo';
import api from '../services/api';

// Eye icon components
const EyeOpen = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);
const EyeClosed = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
  </svg>
);

// Password input with eye toggle
const PasswordInput = ({ name, value, onChange, placeholder }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        required
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition pr-10"
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
        tabIndex={-1}
      >
        {show ? <EyeClosed /> : <EyeOpen />}
      </button>
    </div>
  );
};

const RegisterStudent = () => {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  // Multi-step state: 1 = Personal Details, 2 = Academic Info
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    first_name: '', last_name: '', email: '',
    password: '', confirm_password: '',
    college_name: '', college_id: '',
    enrollment_no: '', branch: '', discipline: 'IT', cgpa: '', mobile: '',
  });

  const [collegeResults, setCollegeResults]   = useState([]);
  const [collegeSearching, setCollegeSearching] = useState(false);
  const [collegeSelected, setCollegeSelected]   = useState(null);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Reset password flow
  const [showReset, setShowReset]       = useState(false);
  const [resetEmail, setResetEmail]     = useState('');
  const [resetMsg, setResetMsg]         = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const set = (e) => setFormData(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleCollegeInput = async (val) => {
    setFormData(f => ({ ...f, college_name: val, college_id: '' }));
    setCollegeSelected(null);
    if (val.length < 2) { setCollegeResults([]); return; }
    setCollegeSearching(true);
    try {
      const res = await api.get('/colleges/search', { params: { q: val } });
      setCollegeResults(res.data || []);
    } catch { setCollegeResults([]); }
    setCollegeSearching(false);
  };

  const selectCollege = (college) => {
    setCollegeSelected(college);
    setFormData(f => ({ ...f, college_name: college.name, college_id: college.id }));
    setCollegeResults([]);
  };

  // Move to step 2 after validation
  const handleNextStep = () => {
    setError('');
    const { first_name, last_name, email, mobile, password, confirm_password } = formData;
    if (!first_name || !last_name || !email || !mobile || !password || !confirm_password) {
      setError('Please fill in all personal details.');
      return;
    }
    if (password !== confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');

    const { college_id, enrollment_no, branch, discipline, cgpa } = formData;
    if (!college_id) { setError('Please select your college from the suggestions.'); return; }
    if (!enrollment_no || !branch || !discipline || !cgpa) { setError('Please fill in all academic fields.'); return; }
    if (parseFloat(cgpa) < 0 || parseFloat(cgpa) > 10) { setError('CGPA must be between 0.00 and 10.00.'); return; }

    setLoading(true);
    try {
      await registerStudent({
        first_name: formData.first_name, last_name: formData.last_name,
        email: formData.email, password: formData.password,
        college_id: parseInt(formData.college_id),
        enrollment_no: formData.enrollment_no, branch: formData.branch,
        discipline: formData.discipline, cgpa: parseFloat(formData.cgpa),
        mobile: formData.mobile,
      });
      setSuccess('Account registered successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please check all fields.');
    } finally { setLoading(false); }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetMsg(''); setResetLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg('If this email is registered, a reset link has been sent.');
    } catch {
      setResetMsg('If this email is registered, a reset link has been sent.');
    } finally { setResetLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FAFC] via-[#EEF5FF] to-[#FFFFFF] flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#2563EB]/5 to-[#06B6D4]/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-bl from-[#DC2626]/3 to-[#2563EB]/3 blur-[100px] pointer-events-none" />

      {/* Reset password modal */}
      {showReset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-8 w-full max-w-sm shadow-[0_20px_50px_rgba(15,23,42,0.08)] animate-slideUp">
            <h3 className="font-bold text-[#0F172A] text-lg mb-1">Reset Password</h3>
            <p className="text-xs text-[#64748B] mb-5">Enter your registered email. We'll send reset instructions.</p>
            {resetMsg ? (
              <div className="p-3.5 bg-[#06B6D4]/5 border border-[#06B6D4]/15 rounded-xl text-xs text-[#0891B2] font-semibold mb-4 animate-fadeIn">
                {resetMsg}
              </div>
            ) : null}
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="email" required value={resetEmail}
                onChange={e => setResetEmail(e.target.value)}
                placeholder="your.email@college.edu.in"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-xs focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition"
              />
              <button type="submit" disabled={resetLoading}
                className="w-full py-3 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50 transition duration-200">
                {resetLoading ? 'Sending...' : 'Send Reset Instructions'}
              </button>
            </form>
            <button onClick={() => { setShowReset(false); setResetMsg(''); setResetEmail(''); }}
              className="mt-4 w-full py-2 text-xs text-[#64748B] hover:text-[#0F172A] hover:underline cursor-pointer font-medium">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-[20px] p-10 shadow-[0_15px_45px_rgba(15,23,42,0.04)] my-8 relative z-10 animate-fadeIn">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6"><SailLogo size="xl" dark={false} /></div>
          <h2 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">Student Registration Internship Programme</h2>
          <p className="text-sm text-[#64748B] mt-2 font-medium">Open to students from IIT, IIM, and Top 50 NIRF ranked institutions.</p>
        </div>

        {/* Progress Tracker (Horizontal Indicator) */}
        <div className="flex items-center justify-between max-w-md mx-auto mb-10">
          <div className="flex items-center gap-3">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step >= 1 ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>
              1
            </div>
            <span className={`text-sm font-bold transition-all duration-300 ${step >= 1 ? 'text-[#0F172A]' : 'text-slate-400'}`}>
              Personal Details
            </span>
          </div>
          
          <div className={`flex-1 h-0.5 mx-4 transition-all duration-500 ${step > 1 ? 'bg-[#2563EB]' : 'bg-slate-200'}`} />

          <div className="flex items-center gap-3">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step === 2 ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>
              2
            </div>
            <span className={`text-sm font-bold transition-all duration-300 ${step === 2 ? 'text-[#0F172A]' : 'text-slate-400'}`}>
              Academic Info
            </span>
          </div>
        </div>

        {error && <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] font-semibold animate-fadeIn">{error}</div>}
        {success && <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-xs text-[#16A34A] font-semibold animate-fadeIn">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* STEP 1: Personal Details */}
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <span className="inline-flex px-3 py-1 bg-[#2563EB]/5 text-[#2563EB] text-xs font-bold tracking-wider rounded-full border border-[#2563EB]/10 uppercase">
                1. Personal Details
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">First Name</label>
                  <input required name="first_name" value={formData.first_name} onChange={set} placeholder="Arjun"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Last Name</label>
                  <input required name="last_name" value={formData.last_name} onChange={set} placeholder="Mehta"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Email Address</label>
                  <input required type="email" name="email" value={formData.email} onChange={set} placeholder="arjun@iitd.ac.in"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Mobile</label>
                  <input required name="mobile" value={formData.mobile} onChange={set} placeholder="9876543210"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Password</label>
                  <PasswordInput name="password" value={formData.password} onChange={set} placeholder="Min 8 characters" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Confirm Password</label>
                  <PasswordInput name="confirm_password" value={formData.confirm_password} onChange={set} placeholder="Re-enter password" />
                </div>
              </div>

              {/* Reset password link */}
              {/* <div className="text-right">
                <button type="button" onClick={() => setShowReset(true)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
                  Forgot password?
                </button>
              </div> */}

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm shadow-md transition duration-200 cursor-pointer"
                >
                  Next Step →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Academic Info */}
          {step === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <span className="inline-flex px-3 py-1 bg-[#06B6D4]/5 text-[#0891B2] text-xs font-bold tracking-wider rounded-full border border-[#06B6D4]/10 uppercase">
                2. Academic Information
              </span>

              {/* Searchable College Dropdown */}
              <div className="relative">
                <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">College / Institution Name</label>
                <input
                  type="text"
                  value={formData.college_name}
                  onChange={e => handleCollegeInput(e.target.value)}
                  placeholder="Type your college name e.g. IIT Delhi..."
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition"
                />
                {collegeSelected && (
                  <div className="mt-2.5">
                    <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#06B6D4]/5 text-[#0891B2] border border-[#06B6D4]/15 shadow-sm inline-flex items-center gap-1.5 animate-fadeIn">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4] animate-pulse"></span>
                      {collegeSelected.category} · NIRF #{collegeSelected.nirf_rank} · Verified
                    </span>
                  </div>
                )}
                {collegeResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#E2E8F0] rounded-xl shadow-[0_10px_30px_rgba(15,23,42,0.06)] z-50 overflow-hidden max-h-60 overflow-y-auto animate-fadeIn">
                    {collegeResults.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectCollege(c)}
                        className="w-full text-left px-4 py-3 text-sm text-[#0F172A] hover:bg-[#F1F5F9] transition-colors border-b border-[#E2E8F0] last:border-0"
                      >
                        <span className="font-semibold block">{c.name}</span>
                        <span className="text-[#64748B] text-xs mt-0.5 block">{c.category} · NIRF #{c.nirf_rank}</span>
                      </button>
                    ))}
                  </div>
                )}
                {collegeSearching && <p className="text-xs text-[#64748B] mt-1.5">Searching...</p>}
                {formData.college_name.length >= 2 && !collegeSelected && collegeResults.length === 0 && !collegeSearching && (
                  <p className="text-xs text-[#DC2626] font-semibold mt-1.5">No match found. Your Placement Cell must register the institution first.</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Discipline / Sector</label>
                  <select name="discipline" value={formData.discipline} onChange={set}
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition">
                    <option value="Technical">Technical / Engineering</option>
                    <option value="Management">Management (HR / Finance / Operations)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Enrollment / Roll Number</label>
                  <input required name="enrollment_no" value={formData.enrollment_no} onChange={set} placeholder="2024CS1023"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Branch / Major</label>
                  <input required name="branch" value={formData.branch} onChange={set} placeholder="e.g. Computer Science"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">CGPA (out of 10.00)</label>
                  <input required type="number" step="0.01" min="0" max="10" name="cgpa" value={formData.cgpa} onChange={set} placeholder="8.75"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition" />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition duration-200 cursor-pointer"
                >
                  ← Previous Step
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm shadow-lg shadow-red-500/10 transition duration-200 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? 'Registering...' : 'Register Student Account'}
                </button>
              </div>
            </div>
          )}

        </form>

        <div className="mt-8 text-center text-xs text-[#64748B] font-medium border-t border-[#E2E8F0] pt-6">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-[#2563EB] hover:underline ml-1">Login here</Link>
        </div>
      </div>
      
      <div className="text-center">
        <Link to="/" className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition duration-200">
          ← Back to Homepage
        </Link>
      </div>
    </div>
  );
};

export default RegisterStudent;
