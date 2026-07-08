import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterCollege = () => {
  const { registerCollege } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    nirf_rank: '',
    category: 'IIT',
    placement_officer_name: '',
    placement_officer_email: '',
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

    const rankInt = parseInt(formData.nirf_rank);
    if (formData.category === 'Top 50 NIRF' && rankInt > 50) {
      setError("Only Top 50 NIRF ranked colleges are eligible for this program.");
      return;
    }

    setLoading(true);
    try {
      await registerCollege({
        name: formData.name,
        nirf_rank: rankInt,
        category: formData.category,
        placement_officer_name: formData.placement_officer_name,
        placement_officer_email: formData.placement_officer_email,
        password: formData.password
      });
      setSuccess("Placement Cell registered successfully! Admin MTI/SDTD will review and verify your details shortly.");
      setTimeout(() => navigate('/login'), 4000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Check if details are already registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl z-10">
        
        <div className="text-center mb-8">
          <span className="text-[10px] font-bold tracking-widest text-sail-accent uppercase">Placement Cell</span>
          <h2 className="text-3xl font-extrabold text-white mt-1">Register Placement Cell</h2>
          <p className="text-xs text-slate-400 mt-2">Submit institution credentials for internship eligibility verification.</p>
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
          <div>
            <label className="block text-xs text-slate-300 font-medium mb-2">College Name (Official Name)</label>
            <input
              type="text" required name="name" value={formData.name} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              placeholder="e.g. Indian Institute of Technology, Bombay"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Category</label>
              <select
                name="category" value={formData.category} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              >
                <option value="IIT">IIT</option>
                <option value="IIM">IIM</option>
                <option value="Top 50 NIRF">Top 50 NIRF</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">NIRF Rank</label>
              <input
                type="number" required name="nirf_rank" value={formData.nirf_rank} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="e.g. 5"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 font-medium mb-2">Placement Officer Name</label>
            <input
              type="text" required name="placement_officer_name" value={formData.placement_officer_name} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              placeholder="Full name of TPO officer"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 font-medium mb-2">Placement Officer Email (Used for login)</label>
            <input
              type="email" required name="placement_officer_email" value={formData.placement_officer_email} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              placeholder="tpo@college.ac.in"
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
            {loading ? 'Submitting Registration...' : 'Register College Account'}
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

export default RegisterCollege;
