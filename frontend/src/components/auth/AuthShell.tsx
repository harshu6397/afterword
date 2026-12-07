import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { CHAPTERS, LECTURE, formatTime } from '../home/sampleLecture';

const TICKER = [
  'Study notes with key terms highlighted',
  'A blog post with a hook and a takeaway',
  'An article for your newsletter',
  'The same talk, translated',
];

/** Strip the [[ ]] highlight markers, keeping the highlighted words separate. */
function NoteLine({ note }: { note: string }) {
  return (
    <>
      {note.split(/(\[\[.*?\]\])/).filter(Boolean).map((part, i) =>
        part.startsWith('[[') ? <mark key={i} className="hl hl-on">{part.slice(2, -2)}</mark> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

/** The ink panel: a notebook page filling itself in, line by line. */
function Showcase() {
  const reduce = useReducedMotion();
  const [lines, setLines] = useState(reduce ? CHAPTERS.length : 1);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setLines((n) => (n >= CHAPTERS.length + 2 ? 1 : n + 1)), 1400);
    return () => window.clearInterval(id);
  }, [reduce]);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setTick((n) => (n + 1) % TICKER.length), 2600);
    return () => window.clearInterval(id);
  }, [reduce]);

  const shown = Math.min(lines, CHAPTERS.length);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#16181d] p-10 text-[#ecebe6] xl:p-14">
      {/* soft glow of the "screen" */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#ff5a3c]/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#ffd84d]/10 blur-3xl" aria-hidden="true" />

      <div className="relative">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#ecebe6]/50">Now playing</p>
        <p className="mt-2 font-display text-3xl leading-tight xl:text-4xl">{LECTURE.title}</p>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full bg-[#ff5a3c]"
              animate={{ width: `${(shown / CHAPTERS.length) * 100}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <span className="font-mono text-[11px] text-[#ecebe6]/60">
            {formatTime(CHAPTERS[shown - 1].at)} / {formatTime(LECTURE.durationSeconds)}
          </span>
        </div>
      </div>

      {/* the notebook */}
      <div className="relative my-10">
        <div className="notebook relative -rotate-[1.5deg] rounded-[6px] pb-5 pl-14 pr-6 pt-5 text-[#16181d] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
          <div className="flex items-baseline justify-between border-b-2 border-[#16181d]/80 pb-2">
            <p className="font-display text-2xl">Study notes</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#16181d]/50">auto</p>
          </div>
          <ol className="ruled -ml-14 -mr-6 pl-14 pr-6 text-[14px] leading-8" style={{ minHeight: '12rem' }}>
            <AnimatePresence initial={false}>
              {CHAPTERS.slice(0, shown).map((c) => (
                <motion.li
                  key={c.at}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className={`flex gap-2 ${c.kind === 'heading' ? 'font-semibold' : ''}`}
                >
                  <span className="w-11 shrink-0 font-mono text-[11px] leading-8 text-[#c2412d]/80">{formatTime(c.at)}</span>
                  <span className="truncate"><NoteLine note={c.note} /></span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </div>
      </div>

      <div className="relative">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#ecebe6]/50">One link gets you</p>
        <div className="relative mt-2 h-8 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={tick}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -24, opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="text-lg text-[#ffd84d]"
            >
              {TICKER[tick]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

interface AuthShellProps {
  kicker: string;
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Split-screen frame for login and sign-up: form on paper, showcase on ink. */
export function AuthShell({ kicker, title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-screen bg-[#f6f2ea] dark:bg-[#0b0e14] lg:grid-cols-[1fr_minmax(440px,0.9fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12"
        >
          <p className="mb-3 inline-flex items-center gap-2 font-mono text-xs text-[#c2412d] dark:text-[#ff8a70]">
            <span className="h-2 w-2 rotate-45 bg-current" />
            {kicker}
          </p>
          <h1 className="font-display text-[2.75rem] leading-[1] tracking-tight text-[#16181d] dark:text-[#ecebe6]">{title}</h1>
          <p className="mt-3 text-gray-600">{subtitle}</p>
          <div className="mt-9">{children}</div>
          {footer && <div className="mt-8 text-sm text-gray-600">{footer}</div>}
        </motion.div>
        <p className="text-center font-mono text-[11px] text-gray-400">Open source · MIT licence</p>
      </div>
      <div className="hidden lg:block lg:sticky lg:top-0 lg:h-screen">
        <Showcase />
      </div>
    </div>
  );
}
