import { Link } from 'react-router-dom';

/**
 * The Afterword mark: a coral tile with a play button whose tip runs into three
 * lines of text, the middle one highlighted. Video in, writing out.
 * (Direction from Canva AI, redrawn as vector.)
 */
export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#ff5a3c" />
      <path
        d="M13.5 20.5 Q13.5 18 15.7 19.2 L33 30 Q35 31.2 33 32.6 L15.7 43.6 Q13.5 44.9 13.5 42.3 Z"
        fill="#fbf8f1"
        className="transition-transform duration-300 group-hover:translate-x-[1.5px]"
      />
      <rect x="36" y="20" width="16" height="4.2" rx="2.1" fill="#16181d" />
      <rect
        x="34" y="27.2" width="20" height="9.6" rx="2.6" fill="#ffd84d"
        className="origin-left transition-transform duration-500 group-hover:scale-x-[1.08]"
      />
      <rect x="36" y="29.9" width="16" height="4.2" rx="2.1" fill="#16181d" />
      <rect x="36" y="39.8" width="11" height="4.2" rx="2.1" fill="#16181d" />
    </svg>
  );
}

/** Mark plus the "Afterword" wordmark. */
export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="group flex items-center gap-2.5" aria-label="Afterword home">
      <LogoMark />
      <span className="font-display text-[23px] leading-none tracking-tight text-[#16181d] dark:text-[#ecebe6]">
        After<em className="italic text-[#c2412d] dark:text-[#ff8a70]">word</em>
      </span>
    </Link>
  );
}
