import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, AudioLines, Bot, Download, FileText, GitBranch, Link2, PenLine, Sparkles, Wand2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Logo } from '../components/ui/Logo';
import { HeroStage } from '../components/home/HeroStage';
import { FORMATS, LANGUAGES, TONES, TUNED_LINE } from '../components/home/sampleLecture';

const YOUTUBE = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i;
const PENDING_URL_KEY = 'afterword-pending-url';

/** Section opener: a timestamp chip and a serif heading, like a chapter marker. */
function Chapter({ time, title, children }: { time: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="mb-3 inline-flex items-center gap-2 font-mono text-xs text-[#c2412d] dark:text-[#ff8a70]">
        <span className="h-2 w-2 rotate-45 bg-current" />
        {time}
      </p>
      <h2 className="font-display text-4xl leading-[1.05] text-[#16181d] dark:text-[#ecebe6] sm:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-lg text-gray-600">{children}</p>}
    </div>
  );
}

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function PasteForm({ size = 'lg', onDark = false }: { size?: 'lg' | 'md'; onDark?: boolean }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!YOUTUBE.test(url.trim())) {
      setError('Paste a YouTube link (youtube.com or youtu.be).');
      return;
    }
    sessionStorage.setItem(PENDING_URL_KEY, url.trim());
    navigate(isAuthenticated ? '/generate' : '/register');
  };

  return (
    <form onSubmit={submit} className="w-full" noValidate>
      <div className={`flex items-center gap-2 rounded-full border p-1.5 pl-5 shadow-sm focus-within:border-[#ff5a3c] focus-within:ring-4 focus-within:ring-[#ff5a3c]/15 ${onDark ? 'border-transparent bg-[#fbf8f1] text-[#16181d]' : 'border-[#16181d]/15 bg-white dark:border-white/10'} ${size === 'lg' ? 'max-w-xl' : 'max-w-md'}`}>
        <Link2 className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
        <label htmlFor={`paste-${size}`} className="sr-only">YouTube link</label>
        <input
          id={`paste-${size}`}
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(''); }}
          placeholder="https://youtube.com/watch?v=…"
          className={`min-w-0 flex-1 border-0 bg-transparent py-2 text-[15px] placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:!bg-transparent ${onDark ? '!text-[#16181d]' : 'text-gray-900'}`}
        />
        <button type="submit" className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition hover:bg-[#ff5a3c] hover:text-white ${onDark ? 'bg-[#16181d] text-white' : 'bg-[#16181d] text-white dark:bg-[#ecebe6] dark:text-[#16181d]'}`}>
          Make notes <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 min-h-[20px] pl-5 text-sm text-red-600" role="alert">{error}</p>
    </form>
  );
}

function FormatsSection() {
  const [active, setActive] = useState(0);
  return (
    <section id="formats" className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <Reveal>
        <Chapter time="01:12 · formats" title={<>One video, <em className="italic text-[#c2412d] dark:text-[#ff8a70]">four</em> ways out.</>}>
          Pick what you need from the same talk. Each one is written from the transcript, not from the model’s imagination.
        </Chapter>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Output formats">
          {FORMATS.map((f, i) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${active === i
                ? 'border-[#16181d] bg-[#16181d] text-white dark:border-[#ecebe6] dark:bg-[#ecebe6] dark:text-[#16181d]'
                : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-gray-600">{FORMATS[active].blurb}</p>
      </Reveal>

      {/* fanned sheets: the chosen one comes to the front */}
      <div className="relative mx-auto h-[340px] w-full max-w-[460px]" aria-live="polite">
        {FORMATS.map((f, i) => {
          const offset = (i - active + FORMATS.length) % FORMATS.length;
          return (
            <motion.button
              key={f.id}
              type="button"
              onClick={() => setActive(i)}
              tabIndex={-1}
              aria-hidden={offset !== 0}
              className="absolute inset-0 origin-bottom-left cursor-pointer rounded-md border border-[#16181d]/10 bg-[#fbf8f1] p-6 text-left shadow-[0_18px_40px_-18px_rgba(20,22,29,0.45)]"
              animate={{ rotate: offset * 4.5, x: offset * 14, y: offset * -6, zIndex: FORMATS.length - offset, opacity: offset > 2 ? 0 : 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#c2412d]">{f.label}</p>
              <div className="mt-4 space-y-3 font-[450] text-[#16181d]">
                {f.sample.map((line, j) => {
                  const heading = line.startsWith('#');
                  const text = line.replace(/^#+\s*/, '').replace(/^-\s*/, '• ');
                  const parts = text.split(/(\*\*.*?\*\*)/);
                  return (
                    <p key={j} className={heading ? 'font-display text-2xl leading-tight' : 'text-[15px] leading-relaxed text-[#16181d]/80'}>
                      {parts.map((p, k) => (p.startsWith('**') ? <strong key={k}>{p.slice(2, -2)}</strong> : p))}
                    </p>
                  );
                })}
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

const STEPS = [
  { time: '00:00', icon: Link2, title: 'Paste a link', text: 'Any public YouTube video up to 90 minutes. Live streams and private videos are turned away with a clear message.' },
  { time: '00:05', icon: AudioLines, title: 'We transcribe it', text: 'The audio goes to OpenAI’s speech-to-text model. Long talks are split into parts and stitched back together.' },
  { time: '00:20', icon: PenLine, title: 'GPT writes it up', text: 'Your format, tone and length, using only what the speaker said, plus the real title and channel. No made-up sources.' },
];

function HowSection() {
  return (
    <section id="how" className="relative overflow-hidden bg-[#16181d] py-24 text-[#ecebe6]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <p className="mb-3 inline-flex items-center gap-2 font-mono text-xs text-[#ff8a70]"><span className="h-2 w-2 rotate-45 bg-current" />02:40 · how it works</p>
          <h2 className="max-w-2xl font-display text-4xl leading-[1.05] sm:text-5xl">About twenty seconds for a five-minute talk.</h2>
        </Reveal>
        {/* a timeline with three chapters */}
        <div className="relative mt-16">
          <div className="absolute left-0 right-0 top-[18px] hidden h-1 rounded-full bg-white/10 md:block">
            <motion.div
              className="h-full rounded-full bg-[#ff5a3c]"
              initial={{ width: '0%' }}
              whileInView={{ width: '100%' }}
              viewport={{ once: true }}
              transition={{ duration: 1.8, ease: 'easeInOut' }}
            />
          </div>
          <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={0.25 + i * 0.35}>
                <li className="relative">
                  <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-4 border-[#16181d] bg-[#ffd84d] text-[#16181d]">
                    <s.icon className="h-4 w-4" />
                  </span>
                  <p className="mt-5 font-mono text-xs text-[#ecebe6]/50">{s.time}</p>
                  <h3 className="mt-1 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#ecebe6]/70">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function TuneSection() {
  const [tone, setTone] = useState<(typeof TONES)[number]>('casual');
  const [lang, setLang] = useState<(typeof LANGUAGES)[number]['id']>('en');
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <Chapter time="03:55 · make it yours" title={<>Same facts. <em className="italic text-[#c2412d] dark:text-[#ff8a70]">Your</em> voice.</>}>
            Set the tone, language, length, audience level and layout (standard, Q&amp;A or tutorial), or just tell it what you want changed.
          </Chapter>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <fieldset className="flex items-center gap-1.5">
                <legend className="sr-only">Tone</legend>
                {TONES.map((t) => (
                  <button key={t} type="button" onClick={() => setTone(t)} aria-pressed={tone === t}
                    className={`rounded-md px-3 py-1.5 text-sm capitalize transition ${tone === t ? 'bg-[#ffd84d] font-semibold text-[#16181d]' : 'text-gray-600 hover:bg-gray-100'}`}>
                    {t}
                  </button>
                ))}
              </fieldset>
              <fieldset className="flex items-center gap-1.5">
                <legend className="sr-only">Language</legend>
                {LANGUAGES.map((l) => (
                  <button key={l.id} type="button" onClick={() => setLang(l.id)} aria-pressed={lang === l.id}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-xs transition ${lang === l.id ? 'bg-[#16181d] text-white dark:bg-[#ecebe6] dark:text-[#16181d]' : 'text-gray-500 hover:bg-gray-100'}`}>
                    {l.label}
                  </button>
                ))}
              </fieldset>
            </div>
            <motion.p
              key={`${tone}-${lang}`}
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.35 }}
              className="mt-6 min-h-[96px] font-display text-2xl leading-snug text-gray-900"
            >
              “{TUNED_LINE[lang][tone]}”
            </motion.p>
            <p className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-sm text-gray-500">
              <Wand2 className="h-4 w-4" /> Or ask in plain words: “shorter, with a quiz at the end”.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: GitBranch, title: 'Every version kept', text: 'Regenerate as often as you like. Older versions stay in the video’s folder, ready to restore.' },
  { icon: Sparkles, title: 'Edit, or update with AI', text: 'Fix a line in the Markdown editor, or describe the change and let it rewrite.' },
  { icon: Download, title: 'Export to PDF or Word', text: 'Take your notes to print, to class or into your own docs.' },
  { icon: Link2, title: 'Share a link', text: 'A clean, read-only page anyone can open. Turn it off whenever you want.' },
  { icon: Bot, title: 'Ask about it', text: 'Chat with an assistant about the content you generated.' },
  { icon: FileText, title: 'Folders per video', text: 'Every link gets its own folder, so a lecture’s notes, post and translation live together.' },
];

function FeaturesSection() {
  return (
    <section className="border-y border-gray-200 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <Reveal>
          <Chapter time="04:30 · after the notes" title="Everything you do next, in one place." />
        </Reveal>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 0.08} className="h-full">
              <div className="group h-full bg-white p-7 transition hover:bg-gray-50">
                <f.icon className="h-6 w-6 text-[#c2412d] transition group-hover:-rotate-6 group-hover:scale-110 dark:text-[#ff8a70]" />
                <h3 className="mt-5 text-lg font-semibold text-gray-900">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-gray-600">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const PLANS = [
  { name: 'Free', gen: '5', edit: '10', exp: '3', note: 'Start here, no card needed.' },
  { name: 'Essential', gen: '20', edit: '50', exp: '15', note: 'For a weekly study routine.' },
  { name: 'Advanced', gen: '50', edit: '100', exp: '50', note: 'For heavy course loads.' },
  { name: 'Premium', gen: '∞', edit: '∞', exp: '∞', note: 'No hourly limits.' },
];

function PlansSection() {
  return (
    <section id="plans" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <Reveal>
        <Chapter time="05:20 · plans" title="Start free. Raise the limits when you need to.">
          Limits are per hour. Paid plans are billed through Stripe; see prices in the app.
        </Chapter>
      </Reveal>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => (
          <Reveal key={p.name} delay={i * 0.07}>
            <div className={`flex h-full flex-col rounded-2xl border p-6 ${i === 0 ? 'border-[#16181d] bg-[#16181d] text-white dark:border-[#ecebe6]/30 dark:bg-[#ecebe6]/[0.06]' : 'border-gray-200 bg-white'}`}>
              <p className={`font-display text-3xl ${i === 0 ? '' : 'text-gray-900'}`}>{p.name}</p>
              <p className={`mt-1 text-sm ${i === 0 ? 'text-white/70' : 'text-gray-500'}`}>{p.note}</p>
              <dl className={`mt-6 space-y-2 font-mono text-sm ${i === 0 ? 'text-white/90' : 'text-gray-700'}`}>
                {[['notes / hour', p.gen], ['edits / hour', p.edit], ['exports / hour', p.exp]].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-dashed border-current/20 pb-2">
                    <dt className="opacity-70">{k}</dt><dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const FAQ = [
  ['Which videos work?', 'Public YouTube videos up to 90 minutes. Private, removed and region-locked videos can’t be opened, and live streams can be done once they end.'],
  ['How accurate is the transcript?', 'It comes from OpenAI’s speech-to-text model and is saved with your notes, so you can always check a line against what was said.'],
  ['Will it make things up?', 'The prompt only allows facts from the transcript, and the model gets the real video title and channel. Short clips get short notes.'],
  ['Can I change the result?', 'Yes: edit it by hand, ask the AI to update it, or regenerate with different settings. Every version is kept.'],
];

function FaqSection() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 sm:px-8">
      <Reveal><Chapter time="05:58 · questions" title="Before you paste." /></Reveal>
      <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium text-gray-900">
              {q}
              <span className="font-mono text-xl text-[#c2412d] transition group-open:rotate-45 dark:text-[#ff8a70]">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-gray-600">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** The footer is the video's end screen. */
function EndScreen() {
  return (
    <footer className="bg-[#16181d] text-[#ecebe6]">
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-20 sm:px-8">
        <p className="font-mono text-xs text-[#ecebe6]/50">06:24 / 06:24</p>
        <div className="mt-3 h-1.5 rounded-full bg-[#ff5a3c]" />
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <h2 className="font-display text-5xl leading-none sm:text-7xl">That’s a wrap.<br /><em className="italic text-[#ffd84d]">Your notes are ready.</em></h2>
            <div className="mt-8"><PasteForm size="md" onDark /></div>
          </div>
          {/* end-screen cards */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-3">
            {[
              ['Up next', 'Create an account', '/register'],
              ['Watch again', 'Log in', '/login'],
              ['Chapter', 'How it works', '#how'],
              ['Chapter', 'Plans', '#plans'],
            ].map(([kicker, label, href]) =>
              href.startsWith('#') ? (
                <a key={label} href={href} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-[#ffd84d]/60 hover:bg-white/[0.07]">
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-[#ecebe6]/45">{kicker}</span>
                  <span className="mt-1 block font-medium">{label}</span>
                </a>
              ) : (
                <Link key={label} to={href} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-[#ffd84d]/60 hover:bg-white/[0.07]">
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-[#ecebe6]/45">{kicker}</span>
                  <span className="mt-1 block font-medium">{label}</span>
                </Link>
              ),
            )}
          </nav>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm text-[#ecebe6]/50">
          <span>Afterword · open source under the MIT licence</span>
          <a href="https://github.com/harshu6397/afterword" className="hover:text-[#ecebe6]" target="_blank" rel="noreferrer">Source on GitHub ↗</a>
        </div>
      </div>
    </footer>
  );
}

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="home min-h-screen bg-[#f6f2ea] text-[#16181d] dark:bg-[#0b0e14] dark:text-[#ecebe6]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-[#16181d]/[0.07] bg-[#f6f2ea]/85 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#0b0e14]/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-gray-600 md:flex" aria-label="Main">
            <a href="#formats" className="hover:text-gray-900">Formats</a>
            <a href="#how" className="hover:text-gray-900">How it works</a>
            <a href="#plans" className="hover:text-gray-900">Plans</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to="/dashboard" className="rounded-full bg-[#16181d] px-4 py-2 text-sm font-semibold text-white dark:bg-[#ecebe6] dark:text-[#16181d]">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hidden rounded-full px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 sm:block">Log in</Link>
                <Link to="/register" className="rounded-full bg-[#16181d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ff5a3c] dark:bg-[#ecebe6] dark:text-[#16181d] dark:hover:bg-[#ff5a3c] dark:hover:text-white">Start free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero: headline on paper, the stage on a desk band below */}
        <section className="relative">
          <div className="mx-auto max-w-6xl px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
            <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-[3.2rem] leading-[0.95] tracking-tight sm:text-7xl lg:text-[5.6rem]"
              >
                Watch it once.<br />
                <em className="relative italic text-[#c2412d] dark:text-[#ff8a70]">
                  Keep the notes.
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                    <motion.path d="M2 8 C 80 2, 200 2, 298 7" fill="none" stroke="#ffd84d" strokeWidth="5" strokeLinecap="round"
                      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6, duration: 0.8 }} />
                  </svg>
                </em>
              </motion.h1>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.6 }}>
                <p className="mb-6 text-lg leading-relaxed text-gray-600">
                  Paste a YouTube link. Afterword transcribes the talk and writes study notes, a blog post or an article from what was actually said.
                </p>
                <PasteForm />
              </motion.div>
            </div>
          </div>
          {/* the desk */}
          <div className="relative">
            <div className="absolute inset-x-0 bottom-0 top-24 bg-[#e9e2d4] dark:bg-[#11151d]" aria-hidden="true">
              <div className="desk-grain absolute inset-0" />
            </div>
            <div className="relative mx-auto max-w-6xl px-5 pb-20 sm:px-8">
              <HeroStage />
            </div>
          </div>
        </section>

        <FormatsSection />
        <HowSection />
        <TuneSection />
        <FeaturesSection />
        <PlansSection />
        <FaqSection />
      </main>

      <EndScreen />
    </div>
  );
}
