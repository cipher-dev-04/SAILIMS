import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterCommittee = () => {
  const { registerCommittee } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await registerCommittee({
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        password: formData.password,
        role_id: 7 // Matches Selection Committee role
      });
      setSuccess("Selection Committee account registered successfully! You can now log in.");
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Email might already be registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl z-10">
        
        <div className="text-center mb-8">
          <span className="text-[10px] font-bold tracking-widest text-sail-accent uppercase">Evaluation Panel</span>
          <h2 className="text-3xl font-extrabold text-white mt-1">Register Selection Committee</h2>
          <p className="text-xs text-slate-400 mt-2">Register account to access candidate interviews, resumes, and enter scores.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-medium">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs text-teal-400 font-medium">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">First Name</label>
              <input
                type="text" required name="first_name" value={formData.first_name} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="First name"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Last Name</label>
              <input
                type="text" required name="last_name" value={formData.last_name} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="Last name"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 font-medium mb-2">Email Address</label>
            <input
              type="email" required name="email" value={formData.email} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              placeholder="committee@sail.co.in"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Password</label>
              <input
                type="password" required name="password" value={formData.password} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Confirm Password</label>
              <input
                type="password" required name="confirm_password" value={formData.confirm_password} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-3 bg-sail-accent hover:bg-red-700 text-white font-semibold text-xs rounded-xl shadow-lg transition duration-200 cursor-pointer disabled:bg-slate-800"
          >
            {loading ? 'Registering Panelist...' : 'Register Committee Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-sail-accent hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterCommittee;
