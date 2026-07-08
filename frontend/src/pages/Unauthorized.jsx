import React from 'react';
import { Link } from 'react-router-dom';

const Unauthorized = () => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="h-16 w-16 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center text-4xl mb-6 font-bold">!</div>
      <h2 className="text-3xl font-extrabold text-white mb-2">403 - Unauthorized Access</h2>
      <p className="text-sm text-slate-400 max-w-md mb-8">
        Your user account role does not have the necessary clearance or permissions to view this system resource.
      </p>
      <Link to="/dashboard" className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white font-semibold text-xs rounded-xl shadow-lg transition">
        Return to Portal Dashboard
      </Link>
    </div>
  );
};

export default Unauthorized;
