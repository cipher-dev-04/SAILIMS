import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SailLogo from '../components/SailLogo';
import api from '../services/api';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password flow
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Incorrect email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetMsg('');
    setResetLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg('If this email is registered, a reset link has been sent.');
    } catch {
      // Always show generic message for security
      setResetMsg('If this email is registered, a reset link has been sent.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F8FAFC] via-[#EEF5FF] to-[#FFFFFF] font-sans items-center justify-center p-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-[#2563EB]/5 to-[#06B6D4]/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-bl from-[#DC2626]/3 to-[#2563EB]/3 blur-[100px] pointer-events-none" />

      {/* Forgot Password Modal */}
      {showReset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-8 w-full max-w-sm shadow-[0_20px_50px_rgba(15,23,42,0.08)] animate-slideUp">
            <h3 className="font-bold text-[#0F172A] text-lg mb-1">Reset Password</h3>
            <p className="text-xs text-[#64748B] mb-5">Enter your registered email. We'll send reset instructions.</p>
            
            {resetMsg && (
              <div className="p-3.5 bg-[#06B6D4]/5 border border-[#06B6D4]/15 rounded-xl text-xs text-[#0891B2] font-semibold mb-4">
                {resetMsg}
              </div>
            )}
            
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={e => setResetEmail(e.target.value)}
                placeholder="your.email@college.edu.in"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-xs focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition"
              />
              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-3 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50 transition duration-200"
              >
                {resetLoading ? 'Sending...' : 'Send Reset Instructions'}
              </button>
            </form>
            
            <button
              onClick={() => { setShowReset(false); setResetMsg(''); setResetEmail(''); }}
              className="mt-4 w-full py-2 text-xs text-[#64748B] hover:text-[#0F172A] hover:underline cursor-pointer font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="w-full max-w-[460px] relative z-10">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <SailLogo size="lg" dark={false} />
        </div>

        {/* Card */}
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-10 shadow-[0_15px_45px_rgba(15,23,42,0.04)]">
          <h2 className="text-3xl font-extrabold text-[#0F172A] mb-2 tracking-tight">Welcome Back</h2>
          <p className="text-sm text-[#64748B] mb-8 font-medium">Sign in to access your SAIL Internship Portal</p>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-2 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your.email@organisation.in"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  onClick={() => setShowReset(true)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-sm focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/10 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm transition shadow-lg shadow-red-500/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Verifying...
                </>
              ) : 'Access Portal'}
            </button>
          </form>

          {/* Student register link */}
          <div className="mt-8 pt-6 border-t border-[#E2E8F0] text-center text-xs text-[#64748B] font-medium">
            New student applicant?{' '}
            <Link to="/register-student" className="font-bold text-[#2563EB] hover:underline ml-1">
              Apply for Internship
            </Link>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link to="/" className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition duration-200">
            ← Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
