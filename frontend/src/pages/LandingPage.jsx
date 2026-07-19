import React from 'react';
import { Link } from 'react-router-dom';
import SailLogo from '../components/SailLogo';
import sailHomeSlider from '../assets/landingimage/sail_home_slider.gif';

const LandingPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#334155] font-sans relative overflow-hidden">
      {/* Self-contained animations style block */}
      <style>{`
        @keyframes heroFadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
          100% { transform: translateY(0px); }
        }
        .animate-hero-fade {
          opacity: 0;
          animation: heroFadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
        .delay-200 {
          animation-delay: 200ms;
        }
      `}</style>

      {/* Background Decorative Gradient Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#2563EB]/8 to-[#06B6D4]/8 blur-[100px] pointer-events-none z-0" />
      <div className="absolute top-[15%] right-[-10%] w-[450px] h-[450px] rounded-full bg-gradient-to-bl from-[#06B6D4]/6 to-[#2563EB]/6 blur-[90px] pointer-events-none z-0" />

      {/* Top Header / Navbar */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-slate-800/80 bg-[#0F172A] sticky top-0 z-50 shadow-sm relative">
        <div className="flex items-center gap-3">
          <SailLogo size="md" dark showText />
        </div>
      </header>

      {/* Floating Info Banner */}
      <div className="w-full max-w-4xl mx-auto px-6 pt-8 relative z-10 animate-float">
        <div className="p-4 bg-white/80 backdrop-blur-md border border-blue-100 rounded-2xl shadow-sm text-center text-xs sm:text-sm font-semibold text-slate-700 flex items-center justify-center gap-3">
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-xs font-extrabold">🏢</span>
          <span>Steel Authority of India Limited a Maharatna Steel Manufacturing Central Public Sector Enterprise</span>
        </div>
      </div>

      {/* Two-Column Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center px-6 sm:px-8 lg:px-12 py-12 lg:py-16 relative z-10 max-w-7xl mx-auto w-full">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center w-full">
          
          {/* Left Column: Text & CTA Buttons */}
          <div className="lg:col-span-6 flex flex-col justify-center text-left animate-hero-fade">
            {/* Category Badge Pill with pulsing live indicator */}
            <div className="inline-flex self-start items-center gap-2.5 px-4 py-1.5 bg-[#2563EB]/5 text-[#2563EB] text-xs font-semibold rounded-full border border-[#2563EB]/15 mb-6 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#06B6D4] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#06B6D4]"></span>
              </span>
              Premier Institutes Internship Programme
            </div>
            
            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#0F172A] tracking-tight leading-tight mb-2">
              Shape Impact with Purpose
            </h1>

            {/* Sub Heading */}
            <h2 className="text-xl sm:text-2xl font-bold text-[#2563EB] mb-6">
              Learning Today, Leading Tomorrow
            </h2>
            
            {/* Description */}
            <p className="text-base sm:text-lg text-[#64748B] leading-relaxed mb-8">
              Join SAIL's prestigious Internship Programme designed exclusively for students from IIMs, IITs, and other Top 50 NIRF-ranked institutions. Work on high-impact industrial and management projects, collaborate with experienced mentors, and gain real-world exposure within one of India's largest integrated steel producers.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/register-student"
                className="px-8 py-3.5 rounded-xl bg-[#DC2626] font-bold text-white shadow-lg shadow-[#DC2626]/20 hover:bg-[#B91C1C] hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 text-base"
              >
                Register Now
              </Link>
              <Link
                to="/login"
                className="px-8 py-3.5 rounded-xl bg-white border-2 border-[#0F172A] font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 text-base"
              >
                Sign In
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive GIF slider */}
          <div className="lg:col-span-6 flex justify-center items-center w-full animate-hero-fade delay-200">
            <div className="w-full max-w-[580px] lg:max-w-none rounded-2xl overflow-hidden shadow-[0_15px_40px_rgba(0,0,0,0.04)] border border-slate-200/60 bg-[#FFFFFF] p-2 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)] transition-shadow duration-300">
              <img
                src={sailHomeSlider}
                alt="SAIL Internship slider"
                className="w-full h-auto object-contain rounded-xl select-none"
                loading="lazy"
              />
            </div>
          </div>

        </div>

        {/* Separator spacing */}
        <div className="my-16" />

        {/* Eligibility Section Container Card */}
        <section className="w-full bg-[#FFFFFF] border border-slate-200/80 rounded-2xl p-10 shadow-[0_8px_30px_rgb(0,0,0,0.02)] mb-12 hover:shadow-[0_12px_40px_rgb(0,0,0,0.04)] transition-all duration-300 ease-in-out">
          <h3 className="text-2xl font-bold text-[#0F172A] mb-10 text-center">Program Guidelines & Eligibility</h3>
          <div className="grid sm:grid-cols-3 gap-8 text-left">
            <div className="border-l-4 border-[#2563EB] pl-5 py-1">
              <h4 className="font-bold text-[#0F172A] text-base mb-2">Eligible Institutes</h4>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Applicants must be currently enrolled in an IIT, an IIM, or an institute ranked within the Top 50 of the National Institutional Ranking Framework (NIRF).
              </p>
            </div>
            
            <div className="border-l-4 border-[#06B6D4] pl-5 py-1">
              <h4 className="font-bold text-[#0F172A] text-base mb-2">Duration Rules</h4>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Standard duration is 2 months, with a maximum limit of 4 months. No extensions are allowed beyond the approved duration.
              </p>
            </div>

            <div className="border-l-4 border-[#DC2626] pl-5 py-1">
              <h4 className="font-bold text-[#0F172A] text-base mb-2">Stipend & Assessment</h4>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Disbursements are processed based on monthly guide remarks, approved progress reports, and verified daily attendance logs.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 bg-[#0F172A] text-center text-xs text-slate-400 relative z-10">
        <p className="mb-2 text-slate-300">© 2026 Steel Authority of India Limited (SAIL). All rights reserved.</p>
        <p className="mb-3 text-slate-500">Corporate Office: New Delhi, India. Designed for MTI & SDTD Administrative divisions.</p>
        <p className="text-slate-300 font-medium">
          Reach us out at: <a href="https://www.sail.co.in/en" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline font-semibold">https://www.sail.co.in/en</a>
        <br/>Tecnical Interns contact:  <a href= "nehagupta@sail.in" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline font-semibold">nehagupta@sail.in</a>
        <br/>Management Interns contact:  <a href= "daisy.hembrom@sail.in" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline font-semibold">daisy.hembrom@sail.in</a>
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
