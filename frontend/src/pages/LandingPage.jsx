import React from 'react';
import { Link } from 'react-router-dom';
import SailLogo from '../components/SailLogo';

const LandingPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 font-sans">
      {/* Top Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <SailLogo size="md" dark showText />
        </div>
        
        <div className="flex items-center gap-4">
          <Link to="/login" className="px-5 py-2 rounded-lg bg-slate-800 border border-slate-700 font-medium hover:bg-slate-700 transition duration-200 cursor-pointer">
            Sign In
          </Link>
          <Link to="/register-student" className="px-5 py-2 rounded-lg bg-sail-accent font-semibold text-white hover:bg-red-700 shadow-md shadow-red-500/10 transition duration-200 cursor-pointer">
            Apply Now
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center px-6 text-center max-w-6xl mx-auto py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-500/10 text-red-400 text-xs font-semibold rounded-full border border-red-500/20 mb-6 animate-pulse">
          Premier Institutes Internship Program
        </div>
        
        <h2 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight mb-6 max-w-4xl">
          Nurturing Future Leaders in <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">Steel & Management</span>
        </h2>
        
        <p className="text-lg text-slate-400 max-w-3xl leading-relaxed mb-10">
          SAIL invites eligible students from premier institutes including <b>IITs</b>, <b>IIMs</b>, and <b>Top 50 NIRF ranked universities</b> to undertake high-impact summer and technical internships at our state-of-the-art steel plants and management units.
        </p>

        {/* Categories cards */}
        <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl mb-16">
          <div className="p-8 rounded-2xl bg-slate-950/40 border border-slate-800 backdrop-blur-sm text-left hover:border-slate-700 transition duration-300">
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 text-2xl mb-5 font-bold">IT</div>
            <h3 className="text-xl font-bold text-white mb-2">Technical & IT Sector</h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Apply for technical tracks covering operations research, systems design, software engineering, and smart manufacturing. Supervised by Grade E7+ expert guides.
            </p>
            <span className="text-xs font-semibold text-blue-400 tracking-wider">SDTD DIVISION</span>
          </div>

          <div className="p-8 rounded-2xl bg-slate-950/40 border border-slate-800 backdrop-blur-sm text-left hover:border-slate-700 transition duration-300">
            <div className="h-12 w-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 text-2xl mb-5 font-bold">MG</div>
            <h3 className="text-xl font-bold text-white mb-2">Management Sector</h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Apply for management tracks including HRD development, financial analytics, corporate strategy, marketing, and logistics optimization.
            </p>
            <span className="text-xs font-semibold text-teal-400 tracking-wider">MTI DIVISION</span>
          </div>
        </div>

        {/* Eligibility Section */}
        <section className="w-full bg-slate-950/60 border border-slate-800 rounded-3xl p-10 backdrop-blur-md mb-12">
          <h3 className="text-2xl font-bold text-white mb-8">Program Guidelines & Eligibility</h3>
          <div className="grid sm:grid-cols-3 gap-6 text-left">
            <div className="border-l-4 border-sail-accent pl-4">
              <h4 className="font-bold text-white text-base mb-1">Eligible Institutes</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Applicants must be currently enrolled in an IIT, an IIM, or an institute ranked within the Top 50 of the National Institutional Ranking Framework (NIRF).
              </p>
            </div>
            
            <div className="border-l-4 border-blue-500 pl-4">
              <h4 className="font-bold text-white text-base mb-1">Duration Rules</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Standard duration is 2 months, with a maximum limit of 4 months. No extensions are allowed beyond the approved duration.
              </p>
            </div>

            <div className="border-l-4 border-teal-500 pl-4">
              <h4 className="font-bold text-white text-base mb-1">Stipend & Assessment</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Disbursements are processed based on monthly guide remarks, approved progress reports, and verified daily attendance logs.
              </p>
            </div>
          </div>
        </section>

        {/* Quick Registration portal links */}
        <div className="w-full border-t border-slate-800 pt-12 text-slate-500">
          <p className="text-sm font-semibold tracking-wide text-slate-400 mb-6">REGISTRATION PORTALS FOR OTHER ROLES</p>
          <div className="flex flex-wrap justify-center gap-4 text-xs font-medium">
            <Link to="/register-college" className="px-4 py-2 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300">
              College Placement Cell
            </Link>
            <Link to="/register-guide" className="px-4 py-2 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300">
              Project Guide (E7+)
            </Link>
            <Link to="/register-committee" className="px-4 py-2 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300">
              Selection Committee
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 bg-slate-950 text-center text-xs text-slate-500">
        <p>© 2026 Steel Authority of India Limited (SAIL). All rights reserved.</p>
        <p className="mt-1">Corporate Office: New Delhi, India. Designed for MTI & SDTD Administrative divisions.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
