import React from 'react';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  light?: boolean;
}

export function CleanCityLogo({ className = 'w-8 h-8', showWordmark = true, light = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={light ? 'rgba(255,255,255,0.16)' : '#15803D'}
        />
        {/* Minimalist recycling / eco arc */}
        <path
          d="M20 7.5C26.9 7.5 32.5 13.1 32.5 20C32.5 26.9 26.9 32.5 20 32.5C13.6 32.5 8.3 27.7 7.6 21.5"
          stroke={light ? '#A7F3D0' : '#10B981'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M10.5 23.2L7.5 20.5L5.2 23.8"
          stroke={light ? '#A7F3D0' : '#10B981'}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Clean city skyline silhouette */}
        <path
          d="M13 28V19.5H16.5V28M16.5 28V14.5H21.5V28M21.5 28V17.5H26V28M26 28V22H28.5V28"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Leaf accent */}
        <path
          d="M23.5 12.2C26.2 10.6 28.4 11.4 28.8 11.8C28.4 14.3 26.7 15.6 24.4 15.2C23.5 15 23 13.4 23.5 12.2Z"
          fill={light ? '#FFFFFF' : '#6EE7B7'}
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            light ? 'text-white' : 'text-[#1E293B]'
          }`}
        >
          CleanCity
        </span>
      )}
    </span>
  );
}
