// Readiness report: shared types, colour rules and wording.
// Used by the admin page and by the Word export, so both always match.

export type ReadinessRow = {
  roster_id: number; full_name: string; company: string | null; email: string;
  core_seen: number; core_total: number; first_try_pct: number | null;
  plan_done: number; plan_total: number;
  days_on_platform: number; days_practising: number; weeks_practising: number; weeks_total: number;
  last_practice: string | null; days_since_practice: number | null;
  live_answered: number; live_held: number;
  tables_seen: number; tables_total: number;
  full_exams: number; answer_key_views: number;
  mock_status: 'Submitted' | 'In progress' | 'Not taken';
  mock_pct: number | null; mock_minutes: number | null;
  mock_table_min_per_q: number | null; mock_core_min_per_q: number | null; mock_tables_correct: number | null;
  idx: number; idx_parts: Record<string, number | null>; flags: string[] | null;
  recommendation: 'Pay for the exam' | 'Supervised retest first' | 'Not ready yet';
};

export type Tone = 'good' | 'warn' | 'bad' | 'none';

export const TONE_BG: Record<Tone, string> = { good: '#D9EFE3', warn: '#FCE8CF', bad: '#F6D5D5', none: '#EEEEEE' };
export const TONE_FG: Record<Tone, string> = { good: '#14532D', warn: '#7A4A0B', bad: '#8B1A1A', none: '#555555' };
export const TONE_LABEL: Record<Tone, string> = { good: 'Good', warn: 'Below target', bad: 'Concern', none: 'No data' };

const band = (v: number | null | undefined, good: number, warn: number): Tone =>
  v == null ? 'none' : v >= good ? 'good' : v >= warn ? 'warn' : 'bad';
const bandLow = (v: number | null | undefined, good: number, warn: number): Tone =>
  v == null ? 'none' : v <= good ? 'good' : v <= warn ? 'warn' : 'bad';
const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);

export type Col = {
  key: string;
  head: string;          // column header
  hint: string;          // what it measures + the colour rule (legend)
  text: (r: ReadinessRow) => string;
  tone: (r: ReadinessRow) => Tone;
};

export const COLUMNS: Col[] = [
  {
    key: 'coverage', head: 'Question bank practised',
    hint: 'Core questions answered at least once before the mock. Green ≥ 90%, amber ≥ 60%.',
    text: (r) => `${r.core_seen}/${r.core_total} (${pct(r.core_seen, r.core_total)}%)`,
    tone: (r) => band(pct(r.core_seen, r.core_total), 90, 60),
  },
  {
    key: 'firsttry', head: 'First-try accuracy',
    hint: 'Correct on the first ever attempt at each question: the fairest measure of knowledge. Green ≥ 75%, amber ≥ 65%. Fewer than 100 questions is marked amber at best.',
    text: (r) => (r.first_try_pct == null ? '—' : `${r.first_try_pct}%${r.core_seen < 100 ? ` (only ${r.core_seen} Qs)` : ''}`),
    tone: (r) => {
      const t = band(r.first_try_pct, 75, 65);
      return r.core_seen < 100 && t === 'good' ? 'warn' : t;
    },
  },
  {
    key: 'days', head: 'Days on platform',
    hint: 'Separate days the participant signed in or used the platform. Green ≥ 40, amber ≥ 20.',
    text: (r) => String(r.days_on_platform),
    tone: (r) => band(r.days_on_platform, 40, 20),
  },
  {
    key: 'regular', head: 'Weeks practising',
    hint: 'Weeks with at least one practice session, out of the course weeks. Green ≥ 75% of weeks, amber ≥ 50%.',
    text: (r) => `${r.weeks_practising}/${r.weeks_total} (${r.days_practising} days)`,
    tone: (r) => band(pct(r.weeks_practising, r.weeks_total), 75, 50),
  },
  {
    key: 'recent', head: 'Last practice',
    hint: 'Days between the last practice session and the mock (or today). Green ≤ 7 days, amber ≤ 20.',
    text: (r) => (r.days_since_practice == null ? 'Never' : r.days_since_practice === 0 ? 'Same day' : `${r.days_since_practice} days before`),
    tone: (r) => (r.days_since_practice == null ? 'bad' : bandLow(r.days_since_practice, 7, 20)),
  },
  {
    key: 'live', head: 'Live class answered',
    hint: 'Live-class rounds answered, out of rounds held. Green ≥ 60%, amber ≥ 30%.',
    text: (r) => `${r.live_answered}/${r.live_held}`,
    tone: (r) => band(pct(r.live_answered, r.live_held), 60, 30),
  },
  {
    key: 'tables', head: 'FPH table Qs practised',
    hint: 'Table questions practised (finding answers in FPH tables). Green ≥ 150, amber ≥ 30.',
    text: (r) => `${r.tables_seen}/${r.tables_total}`,
    tone: (r) => band(r.tables_seen, 150, 30),
  },
  {
    key: 'full', head: 'Full 100-Q practice exams',
    hint: 'Timed 100-question practice exams completed (80+ answered). Green ≥ 2, amber 1.',
    text: (r) => String(r.full_exams),
    tone: (r) => band(r.full_exams, 2, 1),
  },
  {
    key: 'keys', head: 'Sets opened only for answers',
    hint: 'Practice sets submitted with no answer at all, i.e. opened just to read the answer key. Green ≤ 2, amber ≤ 9.',
    text: (r) => String(r.answer_key_views),
    tone: (r) => bandLow(r.answer_key_views, 2, 9),
  },
  {
    key: 'mock', head: 'Mock exam',
    hint: 'Score and time. Green ≥ 75%, amber ≥ 65%. Least important measure; anything unusual is listed under concerns.',
    text: (r) => (r.mock_status !== 'Submitted' ? r.mock_status : `${r.mock_pct}% in ${r.mock_minutes} min`),
    tone: (r) => (r.mock_status !== 'Submitted' ? 'none' : band(r.mock_pct, 75, 65)),
  },
  {
    key: 'idx', head: 'Readiness index',
    hint: 'Weighted 0–100 score (see method). Green ≥ 75, amber ≥ 60.',
    text: (r) => String(r.idx),
    tone: (r) => band(r.idx, 75, 60),
  },
];

export const RECS = ['Pay for the exam', 'Supervised retest first', 'Not ready yet'] as const;
export const REC_TONE: Record<string, Tone> = {
  'Pay for the exam': 'good', 'Supervised retest first': 'warn', 'Not ready yet': 'bad',
};
export const REC_TEXT: Record<string, string> = {
  'Pay for the exam':
    'Studied consistently, practised the full question bank and answered correctly on first attempts.',
  'Supervised retest first':
    'Some evidence of readiness, but accuracy or practice is below the target. Pay only after a short supervised test (camera on, no platform access).',
  'Not ready yet':
    'Practice record does not support exam readiness yet: low first-try accuracy or limited, irregular practice.',
};

export const WEIGHTS: { key: string; label: string; max: number; rule: string }[] = [
  { key: 'knowledge', label: 'Knowledge (first-try accuracy)', max: 25, rule: '0 at 40%, full at 85%; reduced if fewer than 100 questions' },
  { key: 'coverage', label: 'Question bank practised', max: 25, rule: 'share of the core bank answered' },
  { key: 'regular', label: 'Regular study', max: 20, rule: 'half days on platform (full at 40), half weeks practising' },
  { key: 'live', label: 'Live class participation', max: 10, rule: 'full at 60% of rounds answered' },
  { key: 'tables', label: 'FPH table practice', max: 5, rule: 'full at 150 table questions' },
  { key: 'full_exams', label: 'Full 100-Q practice exams', max: 5, rule: 'full at 2 exams' },
  { key: 'mock', label: 'Mock exam', max: 10, rule: 'score × 10; if not taken, the index is scaled from 90' },
];

/** Plain-language reasons for one participant: concerns first, then strengths. */
export function reasons(r: ReadinessRow): { concerns: string[]; strengths: string[] } {
  const concerns: string[] = [...(r.flags ?? [])];
  const strengths: string[] = [];
  for (const c of COLUMNS) {
    if (c.key === 'mock' || c.key === 'idx') continue;
    const t = c.tone(r);
    if (t === 'bad') concerns.push(`${c.head}: ${c.text(r)}`);
    if (t === 'good') strengths.push(`${c.head}: ${c.text(r)}`);
  }
  return { concerns, strengths };
}

export const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Cairo' }).format(d);
