import React from 'react';

/**
 * SAIL brand logo component.
 * Props:
 *   size  — 'sm' | 'md' | 'lg' | 'xl'  (default 'md')
 *   dark  — true = white text variant for dark backgrounds (default false)
 *   showText — show "SAIL IMS" text beside logo (default true)
 */
const sizes = {
  sm: { img: 28, title: 'text-sm',  sub: 'text-[9px]' },
  md: { img: 36, title: 'text-base',sub: 'text-[10px]' },
  lg: { img: 48, title: 'text-xl',  sub: 'text-xs' },
  xl: { img: 72, title: 'text-3xl', sub: 'text-sm' },
};

const SailLogo = ({ size = 'md', dark = false, showText = true, className = '' }) => {
  const s = sizes[size] || sizes.md;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img
        src="/sail-logo.svg"
        alt="SAIL Logo"
        width={s.img}
        height={s.img}
        className="shrink-0 select-none"
        style={{ filter: dark ? 'brightness(1.8) saturate(0.5)' : 'none' }}
      />
      {showText && (
        <div className="leading-tight">
          <p className={`font-extrabold tracking-wide ${s.title} ${dark ? 'text-white' : 'text-slate-900'}`}>
            SAIL IMS
          </p>
          <p className={`font-semibold tracking-wider uppercase ${s.sub} ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Internship Management System
          </p>
        </div>
      )}
    </div>
  );
};

export default SailLogo;
