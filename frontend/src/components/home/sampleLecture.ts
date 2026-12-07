// Sample lecture used by the home page demo. Written for this page; not taken from a real video.

export const LECTURE = {
  title: 'Why we forget (and how to stop)',
  channel: 'Sample lecture',
  durationSeconds: 384, // 6:24
};

export interface Chapter {
  /** Start, in seconds. */
  at: number;
  /** What the speaker says in this stretch. */
  transcript: string;
  /** The line the notebook gets for it. Text inside [[ ]] is highlighted. */
  note: string;
  kind: 'heading' | 'point' | 'tip';
}

export const CHAPTERS: Chapter[] = [
  {
    at: 0,
    transcript: 'In 1885 Hermann Ebbinghaus tested his own memory with nonsense syllables, and what he found still holds today.',
    note: 'The forgetting curve (Ebbinghaus, 1885)',
    kind: 'heading',
  },
  {
    at: 52,
    transcript: 'Without review, most of what we learn fades within days, and the drop is steepest in the first few hours.',
    note: 'Memory fades [[fastest in the first hours]] after learning',
    kind: 'point',
  },
  {
    at: 118,
    transcript: 'Each time you review just before you would forget, the curve flattens and the memory lasts longer.',
    note: 'Review at growing gaps: the [[spacing effect]]',
    kind: 'point',
  },
  {
    at: 190,
    transcript: 'Rereading feels productive, but testing yourself, pulling the answer out of memory, works far better.',
    note: 'Quiz yourself instead of rereading: [[retrieval practice]]',
    kind: 'point',
  },
  {
    at: 262,
    transcript: 'Mixing related topics in one session is harder in the moment, yet it leads to better long-term recall.',
    note: 'Interleave topics; [[harder now, stronger later]]',
    kind: 'point',
  },
  {
    at: 330,
    transcript: 'So, a simple plan: review after one day, then three, then a week, and test yourself every time.',
    note: 'Plan: review on [[day 1, day 3, day 7]], always as a quiz',
    kind: 'tip',
  },
];

export const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** The same lecture in each output format, for the "four ways out" section. */
export const FORMATS = [
  {
    id: 'notes',
    label: 'Study notes',
    blurb: 'Headings, key terms and a revision plan you can learn from.',
    sample: [
      '## The forgetting curve',
      '- Memory fades fastest in the first hours',
      '- **Spacing effect:** review at growing gaps',
      '- **Retrieval practice:** quiz, don’t reread',
    ],
  },
  {
    id: 'blog',
    label: 'Blog post',
    blurb: 'A readable post with a hook, sections and a takeaway.',
    sample: [
      '# You’re not bad at remembering. You’re reviewing wrong.',
      'In 1885 a German psychologist spent months memorising nonsense…',
      'Here’s what his forgetting curve means for how you study.',
    ],
  },
  {
    id: 'article',
    label: 'Article',
    blurb: 'A structured, professional piece for a site or newsletter.',
    sample: [
      '# Spaced Repetition: The Evidence for Reviewing Less, Better',
      '**Summary.** Reviews timed just before forgetting flatten the curve…',
      '**Why it works.** Each successful recall strengthens the trace…',
    ],
  },
  {
    id: 'translation',
    label: 'Translation',
    blurb: 'The talk rewritten in another language, in your chosen format.',
    sample: [
      '## La courbe de l’oubli',
      '- La mémoire s’efface surtout dans les premières heures',
      '- **Effet d’espacement :** réviser à intervalles croissants',
    ],
  },
] as const;

/** One line of the lecture in each tone and language, for the "tune it" demo. */
export const TONES = ['professional', 'casual', 'academic'] as const;
export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
] as const;

export const TUNED_LINE: Record<(typeof LANGUAGES)[number]['id'], Record<(typeof TONES)[number], string>> = {
  en: {
    professional: 'Schedule reviews at increasing intervals and test yourself each time; this retains far more than rereading.',
    casual: 'Don’t just reread your notes. Quiz yourself, then do it again a few days later. Way more sticks.',
    academic: 'Distributed retrieval practice yields substantially greater long-term retention than massed restudy.',
  },
  es: {
    professional: 'Programe repasos a intervalos crecientes y póngase a prueba cada vez; retendrá mucho más que releyendo.',
    casual: 'No releas tus apuntes sin más. Ponte a prueba y repite unos días después. Se te queda mucho más.',
    academic: 'La práctica de recuperación distribuida produce una retención a largo plazo notablemente mayor que el reestudio masivo.',
  },
  fr: {
    professional: 'Planifiez des révisions à intervalles croissants et testez-vous à chaque fois : vous retiendrez bien plus qu’en relisant.',
    casual: 'Ne te contente pas de relire. Teste-toi, puis recommence quelques jours plus tard. Ça reste beaucoup mieux.',
    academic: 'La pratique de récupération espacée produit une rétention à long terme nettement supérieure à la réétude massée.',
  },
};
