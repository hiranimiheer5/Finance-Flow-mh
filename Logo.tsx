import React from 'react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className }) => {
  return (
    <svg
      viewBox="0 0 256 256"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Finance Flow Logo"
    >
      <path
        d="M 64 128 C 64 80, 104 80, 128 128 C 152 176, 192 176, 192 128 C 192 80, 152 80, 128 128 C 104 176, 64 176, 64 128 Z"
        fill="none"
        stroke="hsl(var(--color-accent))"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default React.memo(Logo);