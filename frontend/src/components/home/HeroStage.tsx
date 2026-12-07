import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Subtitles } from 'lucide-react';
import { CHAPTERS, LECTURE, formatTime } from './sampleLecture';

const DURATION = LECTURE.durationSeconds;
const PLAY_SECONDS = 16; // the 6:24 lecture plays through in about 16 s

const chapterEnd = (i: number) => (i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].at : DURATION);

/** Split "text [[highlight]] text" into parts. */
function parseNote(note: string) {
  return note.split(/(\[\[.*?\]\])/).filter(Boolean).map((part) =>
    part.startsWith('[[') ? { text: part.slice(2, -2), mark: true } : { text: part, mark: false },
  );
}

/** Note text typed up to `count` characters, keeping highlight spans. */
function TypedNote({ note, count, done }: { note: string; count: number; done: boolean }) {
  let left = count;
  return (
    <>
      {parseNote(note).map((part, i) => {
        const shown = part.text.slice(0, Math.max(0, left));
        left -= part.text.length;
        if (!shown) return null;
        return part.mark ? (
          <mark key={i} className={`hl ${done ? 'hl-on' : ''}`}>{shown}</mark>
        ) : (
          <span key={i}>{shown}</span>
        );
      })}
    </>
  );
}

/** The forgetting curve drawn on the "lecture" screen, growing with the playhead. */
function CurveBoard({ t }: { t: number }) {
  const drawn = Math.min(1, t / (CHAPTERS[2].at + 40));
  const reviews = t >= CHAPTERS[2].at;
  return (
    <svg viewBox="0 0 400 200" className="h-full w-full" aria-hidden="true">
      <g stroke="#e8e4da" strokeOpacity="0.35" strokeWidth="1.5" fill="none">
        <path d="M40 20 V170 H380" />
      </g>
      <text x="44" y="16" fill="#e8e4da" fillOpacity="0.55" fontSize="10" fontFamily="JetBrains Mono Variable, monospace">memory</text>
      <text x="330" y="186" fill="#e8e4da" fillOpacity="0.55" fontSize="10" fontFamily="JetBrains Mono Variable, monospace">days →</text>
      {/* forgetting curve */}
      <path
        d="M42 28 C 70 110, 110 140, 180 152 S 320 162, 378 164"
        fill="none" stroke="#ff7a5c" strokeWidth="3" strokeLinecap="round"
        pathLength={1} strokeDasharray="1" strokeDashoffset={1 - drawn}
        style={{ transition: 'stroke-dashoffset 120ms linear' }}
      />
      {/* reviews flatten it */}
      <path
        d="M42 28 C 60 70, 80 78, 96 82 L 96 34 C 120 60, 150 66, 176 68 L 176 36 C 220 52, 270 56, 312 58 L 312 38 C 340 46, 360 48, 378 49"
        fill="none" stroke="#ffd84d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray="1"
        strokeDashoffset={reviews ? 1 - Math.min(1, (t - CHAPTERS[2].at) / 120) : 1}
        style={{ transition: 'stroke-dashoffset 120ms linear' }}
      />
      {reviews && [96, 176, 312].map((x, i) => (
        <g key={x} opacity={Math.min(1, Math.max(0, (t - CHAPTERS[2].at - i * 30) / 30))}>
          <circle cx={x} cy={i === 0 ? 34 : i === 1 ? 36 : 38} r="4" fill="#ffd84d" />
          <text x={x - 14} y={i === 0 ? 26 : 28} fill="#ffd84d" fontSize="9" fontFamily="JetBrains Mono Variable, monospace">review</text>
        </g>
      ))}
    </svg>
  );
}

export function HeroStage() {
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [t, setT] = useState(reduceMotion ? DURATION : 0);
  const [playing, setPlaying] = useState(!reduceMotion);
  const [visible, setVisible] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  // Only animate while the stage is on screen.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((prev) => {
        const next = prev + dt * (DURATION / PLAY_SECONDS);
        if (next >= DURATION) {
          setPlaying(false);
          return DURATION;
        }
        return next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);

  const current = CHAPTERS.reduce((acc, c, i) => (t >= c.at ? i : acc), 0);
  const chapter = CHAPTERS[current];
  const within = Math.min(1, (t - chapter.at) / (chapterEnd(current) - chapter.at));
  const words = chapter.transcript.split(' ');
  const spoken = Math.ceil(words.length * Math.min(1, within * 1.25));
  const ended = t >= DURATION;

  const togglePlay = () => {
    if (ended) setT(0);
    setPlaying((p) => (ended ? true : !p));
  };

  return (
    <div ref={stageRef} className="relative grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-0">
      {/* The "video" */}
      <figure className="relative z-10 overflow-hidden rounded-2xl bg-[#14171f] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] ring-1 ring-black/10 lg:-mr-8 lg:mt-6">
        <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-mono text-[#e8e4da]/60">
          <span className="truncate">{LECTURE.title}</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#ff5a3c]" />lecture</span>
        </div>
        <div className="relative aspect-[16/9] px-4 sm:pb-6">
          <CurveBoard t={t} />
        </div>
        {/* captions, spoken word by word */}
        <figcaption className="relative z-10 px-4 pt-2 text-center sm:-mt-12 sm:px-6 sm:pt-0" aria-live="off">
          <span className="inline rounded-md bg-black/60 px-2 py-1 text-[13px] leading-6 sm:text-sm [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
            {words.map((w, i) => (
              <span key={i} className={i < spoken ? 'text-white' : 'text-white/30'}>{w} </span>
            ))}
          </span>
        </figcaption>
        {/* controls */}
        <div className="flex items-center gap-3 px-4 pb-4 pt-2">
          <button
            type="button"
            onClick={togglePlay}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5a3c] text-white transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd84d]"
            aria-label={ended ? 'Replay' : playing ? 'Pause' : 'Play'}
          >
            {ended ? <RotateCcw className="h-4 w-4" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#ff5a3c]" style={{ width: `${(t / DURATION) * 100}%` }} />
              {CHAPTERS.slice(1).map((c) => (
                <span key={c.at} className="absolute top-0 h-full w-[3px] bg-[#14171f]" style={{ left: `${(c.at / DURATION) * 100}%` }} />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={DURATION}
              step={1}
              value={Math.round(t)}
              onPointerDown={() => setPlaying(false)}
              onKeyDown={() => setPlaying(false)}
              onChange={(e) => setT(Number(e.target.value))}
              aria-label="Scrub the lecture"
              aria-valuetext={`${formatTime(t)} of ${formatTime(DURATION)}`}
              className="scrubber relative w-full"
            />
          </div>
          <span className="w-[84px] shrink-0 text-right font-mono text-[11px] text-[#e8e4da]/70">
            {formatTime(t)} / {formatTime(DURATION)}
          </span>
          <Subtitles className="hidden h-4 w-4 text-[#e8e4da]/60 sm:block" aria-hidden="true" />
        </div>
      </figure>

      {/* The notebook */}
      <div className="relative lg:pl-0">
        <div className="notebook relative rotate-[1.2deg] rounded-[6px] pb-6 pl-14 pr-6 pt-5 shadow-[0_24px_60px_-24px_rgba(20,22,29,0.45)] lg:ml-0">
          <div className="flex items-baseline justify-between gap-3 border-b-2 border-[#16181d]/80 pb-2">
            <p className="font-display text-2xl text-[#16181d]">Study notes</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#16181d]/55">auto · {formatTime(t)}</p>
          </div>
          <ol className="ruled mt-1 space-y-0 text-[15px] leading-8 text-[#16181d] -ml-14 pl-14 -mr-6 pr-6">
            {CHAPTERS.map((c, i) => {
              if (t < c.at) return null;
              const total = c.note.replace(/\[\[|\]\]/g, '').length;
              const typeWindow = (chapterEnd(i) - c.at) * 0.45;
              const count = Math.ceil(total * Math.min(1, (t - c.at) / typeWindow));
              const done = count >= total;
              return (
                <li key={c.at} className={`flex gap-2 ${c.kind === 'heading' ? 'font-semibold' : ''}`}>
                  <span className="w-11 shrink-0 font-mono text-[11px] leading-8 text-[#c2412d]/80">{formatTime(c.at)}</span>
                  <span className={c.kind === 'tip' ? 'italic' : ''}>
                    {c.kind === 'point' && '— '}
                    {c.kind === 'tip' && '★ '}
                    <TypedNote note={c.note} count={count} done={done} />
                    {!done && <span className="caret" aria-hidden="true" />}
                  </span>
                </li>
              );
            })}
          </ol>
          {ended && (
            <p className="stamp absolute -bottom-4 right-6 rotate-[-6deg] rounded-md border-2 border-[#c2412d] bg-[#fbf8f1] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#c2412d]">
              Notes ready
            </p>
          )}
        </div>
        <p className="mt-6 text-center font-mono text-[11px] text-gray-500 lg:text-left lg:pl-14">
          ↖ drag the timeline: the notes write (and un-write) with it
        </p>
      </div>
    </div>
  );
}
