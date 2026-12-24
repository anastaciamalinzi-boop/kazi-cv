// The Pata Ajira logo mark: a briefcase with a gold "sahihi" tick.
// The same drawing is used for the browser-tab icon (src/app/icon.svg) and the logo files in public/brand.
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#0b6e4f" />
      <path d="M25 21v-3a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" fill="none" stroke="#fff" strokeWidth="4" />
      <rect x="11" y="21" width="42" height="29" rx="5" fill="#fff" />
      <path d="M23 35l6 6 12-13" fill="none" stroke="#f2a541" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
