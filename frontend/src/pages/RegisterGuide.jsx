import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SailLogo from '../components/SailLogo';

const RegisterGuide = () => {
  const { registerGuide } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
    employee_id: '',
    designation: '',
    grade: 'E7',
    plant_id: '1',
    department: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const plants = [
    { id: 1, name: "Bhilai Steel Plant (BSP)" },
    { id: 2, name: "Bokaro Steel Plant (BSL)" },
    { id: 3, name: "Rourkela Steel Plant (RSP)" },
    { id: 4, name: "Durgapur Steel Plant (DSP)" },
    { id: 5, name: "SAIL Corporate Office" }
  ];

  const grades = ['E7', 'E8', 'E9', 'F1', 'F2'];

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
      await registerGuide({
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        password: formData.password,
        employee_id: formData.employee_id,
        designation: formData.designation,
        grade: formData.grade,
        plant_id: parseInt(formData.plant_id),
        department: formData.department
      });
      setSuccess("Project Guide registered successfully! You can now log in.");
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Check if employee ID or email is already in use.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl z-10">
        
        <div className="text-center mb-8">
          <span className="text-[10px] font-bold tracking-widest text-sail-accent uppercase">SAIL Personnel</span>
          <h2 className="text-3xl font-extrabold text-white mt-1">Register Project Guide</h2>
          <p className="text-xs text-slate-400 mt-2">Only executive personnel of Grade E7 or above are eligible to supervise.</p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">SAIL Email (Used for login)</label>
              <input
                type="email" required name="email" value={formData.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="name@sail.co.in"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Employee ID</label>
              <input
                type="text" required name="employee_id" value={formData.employee_id} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="e.g. 518476"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 font-medium mb-2">Designation</label>
              <input
                type="text" required name="designation" value={formData.designation} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="e.g. Chief General Manager / AGM"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Executive Grade</label>
              <select
                name="grade" value={formData.grade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              >
                {grades.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">SAIL Plant Location</label>
              <select
                name="plant_id" value={formData.plant_id} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              >
                {plants.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 font-medium mb-2">Department</label>
              <input
                type="text" required name="department" value={formData.department} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
                placeholder="e.g. C&IT / Management Studies"
              />
            </div>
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
            {loading ? 'Registering Guide...' : 'Register Guide Account'}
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

export default RegisterGuide;
