import React from 'react';

/**
 * SAIL brand logo component — uses the official SAIL logo (LOGO SAIL.jpg).
 *
 * Props:
 *   size      — 'sm' | 'md' | 'lg' | 'xl'  (default 'md')
 *   dark      — true = variant for dark/navy backgrounds (adds subtle bg for legibility)
 *   showText  — show "SAIL IMS" text label beside logo (default true)
 *   className — additional CSS classes on the wrapper
 */

const imgHeights = { sm: 32, md: 44, lg: 56, xl: 140 };
const textSizes  = {
  sm: { title: 'text-sm',   sub: 'text-[9px]'  },
  md: { title: 'text-base', sub: 'text-[10px]' },
  lg: { title: 'text-xl',   sub: 'text-xs'     },
  xl: { title: 'text-3xl',  sub: 'text-sm'     },
  
};

const SailLogo = ({ size = 'xl', dark = false, showText = true, className = '' }) => {
  const h  = imgHeights[size]  || imgHeights.md;
  const ts = textSizes[size]   || textSizes.md;

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>

      {/*
        The official SAIL logo JPG has a white background.
        On dark (navy) sidebars/navbars we wrap it in a small rounded white pill
        so it stays legible without distorting the colours.
        On light backgrounds we render it directly with no background.
      */}
      <div
        className={`flex items-center justify-center shrink-0 rounded-md overflow-hidden
          ${dark
            ? 'bg-white/90 px-1.5 py-0.5'  // white pill on dark backgrounds
            : ''
          }`}
        style={{ height: `${h}px` }}
      >
        <img
          src="/sail-logo-official.jpg"
          alt="SAIL — Steel Authority of India Limited"
          style={{
            height: `${h}px`,
            width: 'auto',
            objectFit: 'contain',
            objectPosition: 'left center',   // crop to just the logo, not the "Great Place" badge
            maxWidth: `${h * 1.05}px`,       // ~square crop keeping only the diamond + text
          }}
          draggable={false}
          className="select-none"
        />
      </div>

      {showText && (
        <div className="leading-tight select-none">
          <p className={`font-extrabold tracking-wide ${ts.title} ${dark ? 'text-white' : 'text-[#1B3B6F]'}`}>
            SAIL IMS
          </p>
          <p className={`font-semibold tracking-wider uppercase ${ts.sub} ${dark ? 'text-blue-200' : 'text-slate-500'}`}>
            Internship Management System
          </p>
        </div>
      )}

    </div>
  );
};

export default SailLogo;
