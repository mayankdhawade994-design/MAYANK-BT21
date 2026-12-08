import React from 'react';

/**
 * Animated student studying illustration used across all loading states
 * instead of an ordinary circular spinner.
 */
export default function StudyingLoader({ message = 'SmartLearn AI is preparing your study session...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
      <div className="relative w-48 h-40 mb-3">
        {/* Floating code & AI badges */}
        <span className="absolute top-1 left-2 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-mono text-xs font-semibold animate-float-slow shadow-sm">
          {'</>'}
        </span>
        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-mono text-xs font-semibold animate-float-delayed shadow-sm">
          AI
        </span>
        <span className="absolute bottom-8 right-0 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-mono text-xs font-semibold animate-float-slow shadow-sm">
          {'{RAG}'}
        </span>

        {/* Student studying at desk SVG */}
        <svg viewBox="0 0 220 170" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Soft glow */}
          <ellipse cx="110" cy="145" rx="76" ry="12" fill="#E0E7FF" />
          {/* Desk */}
          <rect x="35" y="122" width="150" height="10" rx="5" fill="#4F46E5" />
          {/* Student body */}
          <path d="M78 122 C78 96, 142 96, 142 122 Z" fill="#6366F1" />
          {/* Student head */}
          <circle cx="110" cy="68" r="21" fill="#FDE68A" />
          {/* Hair */}
          <path d="M89 65 C89 47, 131 47, 131 65 C124 56, 96 56, 89 65 Z" fill="#312E81" />
          {/* Glasses */}
          <rect x="97" y="65" width="10" height="7" rx="2" stroke="#1E1B4B" strokeWidth="2" />
          <rect x="113" y="65" width="10" height="7" rx="2" stroke="#1E1B4B" strokeWidth="2" />
          <line x1="107" y1="68" x2="113" y2="68" stroke="#1E1B4B" strokeWidth="2" />
          {/* Open book / laptop */}
          <path d="M72 110 L110 118 L148 110 L142 122 L78 122 Z" fill="#FFFFFF" stroke="#818CF8" strokeWidth="2" />
          <line x1="110" y1="110" x2="110" y2="122" stroke="#818CF8" strokeWidth="2" />
          {/* Animated reading lines */}
          <line x1="84" y1="113" x2="103" y2="116" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" className="animate-pulse" />
          <line x1="117" y1="116" x2="136" y2="113" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" className="animate-pulse" />
          {/* Thinking sparkle */}
          <path d="M156 42 L159 50 L167 53 L159 56 L156 64 L153 56 L145 53 L153 50 Z" fill="#8B5CF6" className="animate-pulse-soft" />
        </svg>
      </div>
      <p className="text-sm font-medium text-indigo-700 animate-pulse">{message}</p>
    </div>
  );
}
