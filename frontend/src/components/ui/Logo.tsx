import { Link } from 'react-router-dom';

/**
 * The Afterword mark: a play button that is also a fountain-pen nib (slit and
 * breather hole), over a highlighter stroke. Video in, writing out.
 */
export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-[#16181d] dark:fill-[#ecebe6]" />
      <path
        d="M21.5 13.8 Q18.5 12.9 18.5 16.2 L18.5 47.8 Q18.5 51.1 21.5 50.2 C33.5 46.2 44.5 39.6 52.4 32.6 Q53.1 32 52.4 31.4 C44.5 24.4 33.5 17.8 21.5 13.8 Z"
        fill="#ff5a3c"
        className="origin-[35px_32px] transition-transform duration-300 group-hover:scale-[1.06]"
      />
      <path d="M51.6 32 H36.5" strokeWidth="2.2" strokeLinecap="round" className="stroke-[#16181d] dark:stroke-[#ecebe6]" />
      <circle cx="33.4" cy="32" r="3.3" className="fill-[#16181d] dark:fill-[#ecebe6]" />
      <rect
        x="14" y="53" width="36" height="4.2" rx="2.1" fill="#ffd84d" transform="rotate(-2 32 55)"
        className="origin-left transition-transform duration-500 group-hover:scale-x-110"
      />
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
