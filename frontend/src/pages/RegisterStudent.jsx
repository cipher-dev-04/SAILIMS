import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SailLogo from '../components/SailLogo';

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
        className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600 pr-10"
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (formData.password !== formData.confirm_password) { setError('Passwords do not match.'); return; }
    if (parseFloat(formData.cgpa) < 0 || parseFloat(formData.cgpa) > 10) { setError('CGPA must be between 0.00 and 10.00.'); return; }
    if (!formData.college_id) { setError('Please select your college from the suggestions.'); return; }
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
      // Simple flow — in real system this would send email; here we just confirm the email exists
      await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg('If this email is registered, a reset link has been sent.');
    } catch {
      // Always show generic message for security
      setResetMsg('If this email is registered, a reset link has been sent.');
    } finally { setResetLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans">

      {/* Reset password modal */}
      {showReset && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
            <h3 className="font-bold text-white text-lg mb-1">Reset Password</h3>
            <p className="text-xs text-slate-400 mb-5">Enter your registered email. We'll send reset instructions.</p>
            {resetMsg ? (
              <div className="p-3 bg-teal-500/10 border border-teal-500/20 rounded-xl text-xs text-teal-400 font-medium mb-4">
                {resetMsg}
              </div>
            ) : null}
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="email" required value={resetEmail}
                onChange={e => setResetEmail(e.target.value)}
                placeholder="your.email@college.edu.in"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600"
              />
              <button type="submit" disabled={resetLoading}
                className="w-full py-2.5 bg-sail-accent hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50">
                {resetLoading ? 'Sending...' : 'Send Reset Instructions'}
              </button>
            </form>
            <button onClick={() => { setShowReset(false); setResetMsg(''); setResetEmail(''); }}
              className="mt-4 w-full py-2 text-xs text-slate-400 hover:text-white cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl my-8">

        <div className="text-center mb-8">
          <div className="flex justify-center mb-4"><SailLogo size="lg" dark /></div>
          <h2 className="text-3xl font-extrabold text-white mt-1">Join SAIL Internship Program</h2>
          <p className="text-xs text-slate-400 mt-2">Open to students from IIT, IIM, and Top 50 NIRF ranked institutions.</p>
        </div>

        {error && <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-medium">{error}</div>}
        {success && <div className="mb-5 p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs text-teal-400 font-medium">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <p className="text-[10px] font-bold text-slate-500 tracking-widest uppercase border-b border-slate-800 pb-2">1. Personal Details</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">First Name</label>
              <input required name="first_name" value={formData.first_name} onChange={set} placeholder="Arjun"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Last Name</label>
              <input required name="last_name" value={formData.last_name} onChange={set} placeholder="Mehta"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Email Address</label>
              <input required type="email" name="email" value={formData.email} onChange={set} placeholder="arjun@iitd.ac.in"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Mobile</label>
              <input required name="mobile" value={formData.mobile} onChange={set} placeholder="9876543210"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Password</label>
              <PasswordInput name="password" value={formData.password} onChange={set} placeholder="Min 8 characters" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Confirm Password</label>
              <PasswordInput name="confirm_password" value={formData.confirm_password} onChange={set} placeholder="Re-enter password" />
            </div>
          </div>

          {/* Reset password link */}
          <div className="text-right -mt-2">
            <button type="button" onClick={() => setShowReset(true)}
              className="text-[11px] text-sail-accent hover:underline cursor-pointer">
              Forgot password?
            </button>
          </div>

          <p className="text-[10px] font-bold text-slate-500 tracking-widest uppercase border-b border-slate-800 pb-2 pt-1">2. Academic Information</p>

          {/* College search */}
          <div className="relative">
            <label className="block text-xs text-slate-300 font-medium mb-1.5">College / Institution Name</label>
            <input
              type="text" value={formData.college_name}
              onChange={e => handleCollegeInput(e.target.value)}
              placeholder="Type your college name e.g. IIT Delhi..."
              autoComplete="off"
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600"
            />
            {collegeSelected && (
              <div className="mt-1.5">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  ✓ {collegeSelected.category} · NIRF #{collegeSelected.nirf_rank} · Verified
                </span>
              </div>
            )}
            {collegeResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">
                {collegeResults.map(c => (
                  <button key={c.id} type="button" onClick={() => selectCollege(c)}
                    className="w-full text-left px-4 py-3 text-xs text-slate-200 hover:bg-slate-800 transition-colors border-b border-slate-800 last:border-0">
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-slate-400 ml-2">{c.category} · NIRF #{c.nirf_rank}</span>
                    {c.is_verified && <span className="ml-2 text-teal-400 font-bold">✓ Verified</span>}
                  </button>
                ))}
              </div>
            )}
            {collegeSearching && <p className="text-[10px] text-slate-400 mt-1">Searching...</p>}
            {formData.college_name.length >= 2 && !collegeSelected && collegeResults.length === 0 && !collegeSearching && (
              <p className="text-[10px] text-amber-400 mt-1">No match found. Your Placement Cell must register the institution first.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Discipline / Sector</label>
              <select name="discipline" value={formData.discipline} onChange={set}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600">
                <option value="IT">IT / Technical / Engineering</option>
                <option value="Management">Management (HR / Finance / Operations)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Enrollment / Roll Number</label>
              <input required name="enrollment_no" value={formData.enrollment_no} onChange={set} placeholder="2024CS1023"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">Branch / Major</label>
              <input required name="branch" value={formData.branch} onChange={set} placeholder="e.g. Computer Science"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-1.5">CGPA (out of 10.00)</label>
              <input required type="number" step="0.01" min="0" max="10" name="cgpa" value={formData.cgpa} onChange={set} placeholder="8.75"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-slate-600" />
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-sail-accent hover:bg-red-700 text-white font-semibold text-sm rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50">
            {loading ? 'Registering...' : 'Register Student Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-sail-accent hover:underline">Login here</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterStudent;
