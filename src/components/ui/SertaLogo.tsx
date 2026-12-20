interface SertaLogoProps {
  size?: number;
  className?: string;
}

export function SertaLogo({ size = 28, className = '' }: SertaLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="32" height="32" rx="7" fill="#080808" />
      <rect
        x="6"
        y="7.5"
        width="20"
        height="17"
        rx="2.5"
        stroke="#ffffff"
        strokeWidth="2.25"
      />
      <path
        d="M11.5 16.3L14.6 19.3L20.5 13.2"
        stroke="#00d722"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
