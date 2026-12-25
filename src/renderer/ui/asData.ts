// Loads the Anatomy Standard pages: first from the public data repository over Wi-Fi / mobile data (pictures are then fetched only when a page is opened),
// the last downloaded copy when there is no network, and the copy inside the app as the last resort.
// Names are shown in Latin (page titles are made from the Latin file names) and Dutch (from the app's own names); English translations are not shown.
import { getCached, putCached } from '../ios/diskCache';

const BASE = 'https://cdn.jsdelivr.net/gh/PwndAtomic/osteoatlas-anatomystandard@main/';

interface Fig { a: string; b: string | null }
interface Term { la: string; en: string }
interface Page { id: string; title: string; orig?: string; thumb?: string; section: string; figures: Fig[]; terms: Term[] }
interface Data { pages: Page[] }

export const norm = (x: string): string => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

let dutchMap: Record<string, string> = {};
export const setDutch = (m: Record<string, string>): void => { dutchMap = m; };
export const dutchOf = (latin: string): string => dutchMap[norm(latin)] ?? '';

const ABBR: Record<string, string> = { art: 'articulatio', artt: 'articulationes', lig: 'ligamentum', ligg: 'ligamenta', m: 'musculus', mm: 'musculi', n: 'nervus', nn: 'nervi', a: 'arteria', aa: 'arteriae', v: 'vena', vv: 'venae' };
export const latinTitle = (id: string): string => {
  const last = id.split('/').pop() ?? id;
  const words: string[] = [];
  for (const x of last.replace(/_/g, '-').split('-').filter(Boolean)) {
    const isCode = /^[a-z]{1,2}\d+$/i.test(x);
    const w = isCode ? x.charAt(0).toUpperCase() + x.slice(1) : (ABBR[x.toLowerCase()] ?? x);
    if (isCode && words.length > 0 && /^[A-Z][a-z]?\d+/.test(words[words.length - 1].split('\u2013').pop() ?? '')) words[words.length - 1] += '\u2013' + w;
    else words.push(w);
  }
  const s = words.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const SHORT: [RegExp, string][] = [
  [/\bArticulationes\b/g, 'Artt.'], [/\bArticulatio\b/g, 'Art.'], [/\bLigamenta\b/g, 'Ligg.'], [/\bLigamentum\b/g, 'Lig.'],
  [/\bMusculi\b/g, 'Mm.'], [/\bMusculus\b/g, 'M.'], [/\bNervus\b/g, 'N.'], [/\bArteria\b/g, 'A.'], [/\bVena\b/g, 'V.'],
  [/\bProcessus\b/g, 'Proc.'], [/\bTuberculum\b/g, 'Tub.'], [/\bVertebrae\b/g, 'Vertt.'], [/\bVertebra\b/g, 'Vert.'], [/\bFacies\b/g, 'Fac.'],
  [/\bForamen\b/g, 'For.'], [/\bIntervertebralis\b/g, 'Intervert.'], [/\bIntervertebrales\b/g, 'Intervert.'], [/\bMembrana\b/g, 'Membr.'],
];
/** Short form for lists: usual anatomical abbreviations (Lig., Artt., M., ...). */
export const shortName = (name: string): string => SHORT.reduce((s, [re, to]) => s.replace(re, to), name);

function localize(d: Data): Data {
  return {
    ...d,
    pages: d.pages.map((p) => {
      if (p.section === 'biomechanics') return { ...p, terms: p.terms.map((t) => ({ la: t.la, en: dutchOf(t.la) })) };
      const la = latinTitle(p.id), nl = dutchOf(la);
      return { ...p, orig: p.title, title: nl && nl.toLowerCase() !== la.toLowerCase() ? `${la} \u00b7 ${nl}` : la, terms: p.terms.map((t) => ({ la: t.la, en: dutchOf(t.la) })) };
    }),
  };
}

async function read(url: string, prefix: string): Promise<Data | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const d = (await r.json()) as Data;
    if (!d.pages || d.pages.length === 0) return null;
    if (prefix) for (const p of d.pages) { if (p.thumb) p.thumb = prefix + p.thumb; for (const f of p.figures) { f.a = prefix + f.a; if (f.b) f.b = prefix + f.b; } }
    return d;
  } catch { return null; }
}

let raw: Promise<Data | null> | null = null;
export async function loadAS(): Promise<Data | null> {
  raw ??= (async () => {
    const remote = await read(BASE + 'pages.json', BASE);
    if (remote) { void putCached('as:pages', remote); return remote; }
    const kept = await getCached<Data>('as:pages');
    if (kept) return kept;
    return read('data-as/pages.json', '');
  })();
  const d = await raw;
  return d ? localize(JSON.parse(JSON.stringify(d)) as Data) : null;
}
