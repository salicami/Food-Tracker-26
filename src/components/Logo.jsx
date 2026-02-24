/**
 * Logo SVG component — replaces "FT" placeholder.
 * Replace the SVG below with the official company logo when available.
 * Usage: <Logo size={36} /> or <Logo size={64} className="..." />
 */
export default function Logo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Food Tracker"
    >
      <rect width="64" height="64" rx="14" fill="#3D9B63" />
      <circle cx="32" cy="34" r="16" stroke="#fff" strokeWidth="2.5" />
      <circle cx="32" cy="34" r="10" stroke="#fff" strokeWidth="1.5" opacity=".5" />
      {/* Fork */}
      <path
        d="M22 12v14M19 12v6a3 3 0 0 0 3 3 3 3 0 0 0 3-3v-6"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Knife */}
      <path
        d="M42 12v4c0 3.5 2.5 5 2.5 8v2H42v-2c0-3-2.5-4.5-2.5-8v-4"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
