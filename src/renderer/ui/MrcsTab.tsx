// MRCS-notities: the curated structure notes of Live Anatomy Atlas (course, branches, territory, surgical notes, links between structures), read in a sheet over the 3D model.
// The notes are in English and marked "draft" by their authors; the app says so. "Toon in 3D" lights the structure (and its linked structures) on the model you are using.
// Same rules as the Course: the left panels close while this tab is open (button at the top left to show them) and the lit structures are fitted and centred in the free part of the window (computer), see ui/courseLayout.tsx.
// NOTE: scripts/global-patch2.mjs translates this file at build time. It adds a line that declares the language flag right after the line that casts the engine, so do not declare that flag here.
// Also keep the exact text of that cast line out of comments: the patch looks for it in the whole file and would write into the comment.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bootstrap, LayerId, Structure } from '../../shared/types';
import type { ViewerEngine } from '../viewer/engine';
import { Icon } from './States';
import { CourseDockButton, scheduleFit, useCourseLayout } from './courseLayout';
import '../course.css';
import '../mrcs.css';
import '../tools.css';

interface Detail { field: string; text: string; source?: string; status?: string }
interface Fact { relation: string; target: string; note?: string; source?: string }
interface Note { id: string; type: string; name: string; latinName?: string; synonyms?: string[]; region?: string; meshes?: string[]; facts?: Fact[]; details?: Detail[] }
interface Pack { source?: string; repo?: string; sha?: string; notes: Note[] }
interface Eng {
  ensureLayer(id: LayerId): Promise<void>;
  courseShow(only: string[], highlight: string[], focus: string[], angle: number | null): void;
  courseClear(): void;
  setViewInsets(top: number, bottom: number): void;
}

const FIELD_NL: Record<string, string> = { course: 'Verloop', branches: 'Takken', surgical_notes: 'Chirurgische notities', anastomoses: 'Anastomosen', territory: 'Verzorgingsgebied', variants: 'Varianten', origin: 'Oorsprong', insertion: 'Aanhechting', innervation: 'Innervatie', action: 'Functie', blood_supply: 'Bloedvoorziening', relations: 'Relaties', function: 'Functie', clinical: 'Klinisch' };
const REL_NL: Record<string, string> = { continuation_of: 'Gaat verder in', drains_to: 'Draineert naar', innervated_by: 'Geïnnerveerd door', innervates: 'Innerveert', supplies: 'Voorziet', supplied_by: 'Voorzien door', branch_of: 'Tak van', branches_to: 'Geeft tak aan', arises_from: 'Ontspringt uit', passes_through: 'Loopt door', related_to: 'Gerelateerd aan' };
const TYPE_NL: Record<string, string> = { artery: 'Slagader', vein: 'Ader', lymph: 'Lymfe', nerve: 'Zenuw', muscle: 'Spier', bone: 'Bot', ligament: 'Band', joint: 'Gewricht', organ: 'Orgaan', tendon: 'Pees', fascia: 'Fascie', other: 'Overig' };
const pretty = (s: string): string => { const t = s.replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
const norm = (x: string): string => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(dexter|dextra|dextrum|sinister|sinistra|sinistrum|left|right)\b/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

export function MrcsTab({ boot, engine, onClose }: { boot: Bootstrap; engine: ViewerEngine; onClose: () => void }) {
  const ce = engine as unknown as Eng;
  const [pack, setPack] = useState<Pack | null | 'loading'>('loading');
  const [view, setView] = useState<'list' | 'info'>('list');
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [limit, setLimit] = useState(60);
  const [open, setOpen] = useState(true);
  const [changes, setChanges] = useState<string | null>(null);
  const [dock, setDock] = useCourseLayout(engine);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => { void fetch('data-mrcs/structures.json').then((r) => (r.ok ? (r.json() as Promise<Pack>) : null)).catch(() => null).then(setPack); }, []);
  useEffect(() => {
    ce.setViewInsets(70, open ? Math.round(window.innerHeight * 0.56) : 150);
    return () => { ce.setViewInsets(0, 0); ce.courseClear(); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { body.current?.scrollTo({ top: 0 }); }, [sel, view]);

  const notes = pack && pack !== 'loading' ? pack.notes : [];
  const byId = useMemo(() => new Map(notes.map((n) => [n.id, n])), [notes]);
  const structById = useMemo(() => { const m = new Map<string, Structure>(); for (const l of boot.layers) for (const s of l.structures) m.set(s.id, s); return m; }, [boot]);
  const index = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of structById.values()) for (const n of [s.latin, s.dutch, ...s.dutchSynonyms, s.meshName ?? '']) { const k = norm(n); if (k) { const a = m.get(k); if (a) a.push(s.id); else m.set(k, [s.id]); } }
    return m;
  }, [structById]);
  const idsFor = (n: Note): string[] => { const out = new Set<string>(); for (const k of [n.latinName ?? '', n.name, ...(n.meshes ?? []), ...(n.synonyms ?? [])]) for (const id of index.get(norm(k)) ?? []) out.add(id); return [...out]; };
  const types = useMemo(() => [...new Set(notes.map((n) => n.type))].sort(), [notes]);
  const list = useMemo(() => {
    const s = norm(q);
    return notes.filter((n) => (!type || n.type === type) && (!s || [n.name, n.latinName ?? '', ...(n.synonyms ?? [])].some((x) => norm(x).includes(s))));
  }, [notes, q, type]);
  const note = sel ? byId.get(sel) : undefined;

  const show = async (ids: string[], focus: string[] = ids): Promise<void> => {
    const ss = ids.map((id) => structById.get(id)).filter((s): s is Structure => !!s);
    for (const l of new Set(ss.map((s) => s.layer))) await ce.ensureLayer(l);
    if (ss.length) {
      const primary = focus.filter((id) => engine.hasEntry(id));
      ce.courseShow([], ss.map((s) => s.id), primary, null);
      scheduleFit(engine, primary); // fit and centre what is lit in the free part of the window (computer)
    }
  };
  const go = (id: string): void => { if (byId.has(id)) { setSel(id); setView('info'); } };
  const rich = (text: string): (string | JSX.Element)[] => text.split(/(\[\[[^\]]+\]\])/g).map((part, i) => {
    const m = /^\[\[([^|\]]+)\|([^\]]+)\]\]$/.exec(part);
    if (!m) return part;
    return byId.has(m[1]) ? <button key={i} className="mr-link" onClick={() => go(m[1])}>{m[2]}</button> : m[2];
  });

  const header = (title: string, back: (() => void) | null) => (
    <header className="crs-top">
      {back ? <button className="atlas-x" onClick={back} aria-label="Terug"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button> : <span className="crs-gap" />}
      <h1>{title}</h1>
      <button className="crs-fold" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Inklappen' : 'Uitklappen'}>{open ? '⌄' : '⌃'}</button>
      <button className="atlas-x" onClick={onClose} aria-label="Sluiten"><Icon name="close" size={18} /></button>
    </header>
  );

  let content: JSX.Element;
  if (pack === 'loading') content = <div className="atlas-empty"><span className="spinner" /></div>;
  else if (!pack || notes.length === 0) content = <div className="atlas-empty">De notities zijn nog niet in de app gezet. Start de workflow “MRCS import” in de private repository en bouw de app opnieuw.</div>;
  else if (view === 'info' && note) {
    const ids = idsFor(note);
    const linked = [...new Set((note.facts ?? []).flatMap((f) => (byId.get(f.target) ? idsFor(byId.get(f.target)!) : [])))];
    const draft = (note.details ?? []).some((d) => d.status === 'draft');
    content = (
      <div className="crs-scroll" ref={body}>
        <p className="crs-tags"><span>{TYPE_NL[note.type] ?? pretty(note.type)}</span>{note.region && <span>{pretty(note.region)}</span>}</p>
        {note.latinName && <p className="crs-meta" lang="la">{note.latinName}</p>}
        <div className="crs-actions">
          <button className="study-test" disabled={ids.length === 0} onClick={() => void show(ids)}>Toon in 3D</button>
          {linked.length > 0 && <button className="study-test alt" disabled={ids.length === 0} onClick={() => void show([...new Set([...ids, ...linked])], ids)}>Met verbanden</button>}
        </div>
        {ids.length === 0 && <p className="crs-note">Dit onderdeel zit niet in het model dat je nu gebruikt.</p>}
        {(note.facts ?? []).length > 0 && (
          <>
            <h3 className="crs-h">Verbanden</h3>
            {(note.facts ?? []).map((f, i) => (
              <p key={i} className="mr-fact"><strong>{REL_NL[f.relation] ?? pretty(f.relation)}</strong>{' '}{byId.has(f.target) ? <button className="mr-link" onClick={() => go(f.target)}>{byId.get(f.target)!.name}</button> : f.target}{f.note ? ` — ${f.note}` : ''}</p>
            ))}
          </>
        )}
        {(note.details ?? []).map((d, i) => (
          <section key={i} className="crs-sec-plain">
            <h3 className="crs-h">{FIELD_NL[d.field] ?? pretty(d.field)}</h3>
            <p className="mr-text">{rich(d.text)}</p>
            {d.source && <p className="crs-meta">Bron: {d.source}</p>}
          </section>
        ))}
        {draft && <p className="crs-note">Deze notities zijn Engels en door de makers nog als concept gemarkeerd (nog niet nagekeken door een docent). Gebruik ze om mee te studeren, niet als enige bron.</p>}
      </div>
    );
  } else if (view === 'info') {
    content = <div className="atlas-empty">Notitie niet gevonden.</div>;
  } else {
    content = (
      <div className="crs-scroll" ref={body}>
        <input className="mr-search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} placeholder="Zoek op naam of Latijn" autoCapitalize="none" autoCorrect="off" />
        <div className="tl-chips"><button className={'chip' + (!type ? ' on' : '')} onClick={() => setType('')}>Alles</button>{types.map((t) => <button key={t} className={'chip' + (type === t ? ' on' : '')} onClick={() => { setType(t); setLimit(60); }}>{TYPE_NL[t] ?? pretty(t)}</button>)}</div>
        <p className="crs-meta">{list.length} van {notes.length} notities</p>
        {list.slice(0, limit).map((n) => <button key={n.id} className="crs-row" onClick={() => go(n.id)}><strong>{n.name}</strong><span>{TYPE_NL[n.type] ?? pretty(n.type)}</span></button>)}
        {list.length > limit && <button className="chip" onClick={() => setLimit((v) => v + 80)}>Toon meer ({list.length - limit})</button>}
        <details className="crs-sec" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && changes === null) void fetch('data-mrcs/MODEL_CHANGES.md').then((r) => (r.ok ? r.text() : 'Niet beschikbaar.')).then(setChanges).catch(() => setChanges('Niet beschikbaar.')); }}>
          <summary>Bekende fouten in het model</summary>
          <p>Het 3D-model van deze atlas komt uit Z-Anatomy, dat voortbouwt op BodyParts3D: één man, met vereenvoudigde, te kleine of ontbrekende delen. Wat de makers noemen:</p>
          <ul className="crs-obj">
            <li>Wand van de sinus maxillaris: ongeveer 6 mm dik (tot 10 mm bij het jukbeen), terwijl gemiddelden 2,3 tot 4,6 mm zijn.</li>
            <li>Kauwspieren te klein: m. masseter 14 cm³ (gemiddeld 30), m. pterygoideus medialis 6 cm³ (9), m. pterygoideus lateralis 4 cm³ (10).</li>
            <li>Galwegen smaller dan gemiddeld, zoals andere vaten in het model.</li>
            <li>Lig. patellae onderaan iets dun; de patella ligt laag, dus het vrije deel is korter dan normaal.</li>
            <li>Alle vier de verstandskiezen zijn kleiner dan gemiddeld, omdat de kaken kort zijn.</li>
            <li>Dunne darm 1,9 m lang in het model; in het leven ongeveer 3 m.</li>
            <li>Dunne darmlussen lopen tot 7 mm in omliggende delen (dikke darm, appendix, groot net).</li>
            <li>Ontbrekend: vrouwelijke voortplantingsorganen (het model is mannelijk) en kleine delen van enkel en tenen (de vezels van het onderste retinaculum van de mm. fibulares en de pezenkokers van de tenen).</li>
            <li>Pezen zijn lichtroze bij 311 van de 483 spierdelen; de rest is helemaal rood omdat er weinig pees zichtbaar is.</li>
          </ul>
          <p className="crs-meta">Bron: KNOWN_MODEL_ISSUES.md van Live Anatomy Atlas (vertaald). Dit gaat over hun model; jouw modellen kunnen anders zijn.</p>
          <p><strong>Wijzigingen aan het model</strong> (Engels, uit MODEL_CHANGES.md):</p>
          {changes === null ? <p className="crs-meta">Tik om te laden…</p> : <pre className="mr-pre">{changes}</pre>}
        </details>
        <p className="crs-credit">Notities uit <a href="https://github.com/musi27/live-anatomy-atlas" target="_blank" rel="noreferrer">Live Anatomy Atlas</a> (zie de licentie van de makers). Alleen voor studie, niet voor klinische beslissingen.</p>
      </div>
    );
  }

  return (
    <>
      <CourseDockButton dock={dock} onToggle={() => setDock((v) => !v)} en={document.documentElement.lang === 'en'} />
      <div className={'crs-sheet' + (open ? '' : ' small')}>
        {header(view === 'info' && note ? note.name : 'MRCS-notities', view === 'info' ? () => setView('list') : null)}
        {content}
      </div>
    </>
  );
}
