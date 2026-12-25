// Browser version: the tooltips of all controls (a layer of its own, so no panel can clip them) and the first-time controls card.
// The compass sits in the right dock (WebExtras, under the view cube); the section, opacity and spread tools live there too.
import { useEffect, useState } from 'react';
import type { ViewerEngine } from '../viewer/engine';
import type { ViewerState } from '../viewer/state';
import type { Lang } from '../i18n';
import '../web3.css';
import '../web4.css';
import '../web5.css';
import '../webhint.css';

/** One tooltip for every element with a data-tip: shown next to it, on the side with room, above all panels. */
function Tips() {
  useEffect(() => {
    const tip = document.createElement('div');
    tip.className = 'web-tip';
    document.body.appendChild(tip);
    let cur: HTMLElement | null = null;
    const hide = (): void => { tip.classList.remove('on'); cur = null; };
    const show = (el: HTMLElement): void => {
      const text = el.getAttribute('data-tip');
      if (!text) { hide(); return; }
      cur = el;
      tip.textContent = text;
      tip.classList.add('on');
      const r = el.getBoundingClientRect();
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const toLeft = r.left > window.innerWidth / 2;
      let x = toLeft ? r.left - 10 - w : r.right + 10;
      let y = r.top + r.height / 2 - h / 2;
      x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
      y = Math.max(8, Math.min(window.innerHeight - h - 8, y));
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    };
    const target = (e: Event): HTMLElement | null => ((e.target as HTMLElement | null)?.closest?.('[data-tip]') as HTMLElement | null) ?? null;
    const over = (e: Event): void => { const el = target(e); if (el && !(el as HTMLButtonElement).disabled) show(el); else if (cur) hide(); };
    const focus = (e: Event): void => { const el = target(e); if (el && el.matches(':focus-visible')) show(el); };
    const out = (e: Event): void => { const el = target(e); if (el && el === cur) hide(); };
    document.addEventListener('mouseover', over);
    document.addEventListener('mouseout', out);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('mouseover', over);
      document.removeEventListener('mouseout', out);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('blur', hide);
      tip.remove();
    };
  }, []);
  return null;
}

const HINT_KEY = 'osteo.webHint';
const HINT_VERSION = '4';

export function WebStudio({ lang }: { lang: Lang; engine: ViewerEngine; vs: ViewerState | null }) {
  const nl = lang === 'nl';
  const [wanted, setWanted] = useState<boolean>(() => { try { return localStorage.getItem(HINT_KEY) !== HINT_VERSION; } catch { return false; } });
  const [calm, setCalm] = useState(false);
  // the card waits until the welcome dialog (language, theme, colour) is gone, so two things never sit on top of each other
  useEffect(() => {
    if (!wanted) return;
    const id = window.setInterval(() => { if (!document.querySelector('.modal-backdrop')) { setCalm(true); window.clearInterval(id); } }, 600);
    return () => window.clearInterval(id);
  }, [wanted]);
  const dismiss = (): void => { setWanted(false); try { localStorage.setItem(HINT_KEY, HINT_VERSION); } catch { /* no storage */ } };
  useEffect(() => {
    if (!wanted || !calm) return;
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape' || e.key === 'Enter') dismiss(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wanted, calm]);
  const row = (k: string, text: string) => <li><kbd>{k}</kbd><span>{text}</span></li>;
  return (
    <>
      <Tips />
      {wanted && calm && (
        <div className="web-hint glass" role="dialog" aria-label={nl ? 'Besturing' : 'Controls'}>
          <div className="wh-head">
            <h3 className="wh-title">{nl ? 'Zo bestuur je het model' : 'How to move around'}</h3>
            <button className="wh-x" onClick={dismiss} aria-label={nl ? 'Sluiten' : 'Close'}>{'\u00d7'}</button>
          </div>
          <p className="wh-sub">{nl ? 'Het model draait op zijn plek. Je ziet dit venster maar \u00e9\u00e9n keer.' : 'The model turns in its place. You only see this once.'}</p>
          <div className="wh-grid">
            <section className="wh-col">
              <h5>{nl ? 'Muis' : 'Mouse'}</h5>
              <ul>
                {row(nl ? 'Slepen' : 'Drag', nl ? 'draaien' : 'turn')}
                {row(nl ? 'Scrollen' : 'Scroll', nl ? 'zoomen' : 'zoom')}
                {row(nl ? 'Rechts slepen' : 'Right-drag', nl ? 'verschuiven' : 'move')}
                {row(nl ? 'Klik' : 'Click', nl ? 'selecteren' : 'select')}
                {row(nl ? 'Klik ernaast' : 'Click away', nl ? 'deselecteren' : 'deselect')}
              </ul>
            </section>
            <section className="wh-col">
              <h5>{nl ? 'Toetsenbord' : 'Keyboard'}</h5>
              <ul>
                {row(nl ? 'Pijltjes' : 'Arrows', nl ? 'draaien' : 'turn')}
                {row('Z Q S D', nl ? 'verschuiven' : 'move')}
                {row('A / E', nl ? 'zoomen' : 'zoom')}
                {row('Home', nl ? 'hele lichaam' : 'whole body')}
                {row('Ctrl + K', nl ? 'zoeken' : 'search')}
              </ul>
            </section>
            <section className="wh-col">
              <h5>{nl ? 'Knoppen' : 'Buttons'}</h5>
              <ul>
                {row(nl ? 'Links' : 'Left', nl ? 'lagen, zoeken, leren, quiz, instellingen' : 'layers, search, learn, quiz, settings')}
                {row(nl ? 'Rechts' : 'Right', nl ? 'kijkrichting, verschuiven, draaien, weergave' : 'view direction, move, turn, display')}
              </ul>
            </section>
          </div>
          <div className="wh-foot"><button className="primary" onClick={dismiss}>{nl ? 'Begrepen' : 'Got it'}</button></div>
        </div>
      )}
    </>
  );
}
