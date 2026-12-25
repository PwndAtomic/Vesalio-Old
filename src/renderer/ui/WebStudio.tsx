// Browser version: the tooltips of all controls (a layer of its own, so no panel can clip them) and the first-time hint card.
// The compass sits in the right dock (WebExtras, under the view cube); the section, opacity and spread tools live there too.
import { useEffect, useState } from 'react';
import type { ViewerEngine } from '../viewer/engine';
import type { ViewerState } from '../viewer/state';
import type { Lang } from '../i18n';
import '../web3.css';
import '../web4.css';
import '../web5.css';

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

export function WebStudio({ lang }: { lang: Lang; engine: ViewerEngine; vs: ViewerState | null }) {
  const nl = lang === 'nl';
  const [hint, setHint] = useState<boolean>(() => { try { return localStorage.getItem('osteo.webHint') !== '3'; } catch { return false; } });
  const dismiss = (): void => { setHint(false); try { localStorage.setItem('osteo.webHint', '3'); } catch { /* no storage */ } };
  return (
    <>
      <Tips />
      {hint && (
        <div className="web-hint" role="note">
          <h4>{nl ? 'Besturing' : 'Controls'}</h4>
          <p><b>{nl ? 'Slepen' : 'Drag'}</b> {nl ? 'draait het model op zijn plek' : 'turns the model in its place'} · <b>{nl ? 'Scrollen' : 'Scroll'}</b> {nl ? 'zoomt' : 'zooms'} · <b>{nl ? 'Rechts slepen' : 'Right-drag'}</b> {nl ? 'verschuift' : 'pans'} · <b>{nl ? 'Klik' : 'Click'}</b> {nl ? 'selecteert' : 'selects'}</p>
          <p><b>{nl ? 'Pijltjes' : 'Arrows'}</b> {nl ? 'draaien' : 'turn'} · <b>Z Q S D</b> {nl ? 'verschuiven' : 'move'} · <b>A / E</b> {nl ? 'zoomen' : 'zoom'} · <b>Home</b> {nl ? 'hele lichaam' : 'whole body'}</p>
          <p>{nl ? 'Links: panelen, zoeken, leren, quiz, instellingen en Over. Rechts: kijkrichting met kompas, verschuiven, draaien en weergave.' : 'Left: panels, search, learn, quiz, settings and About. Right: view direction with compass, move, turn and display.'}</p>
          <button className="primary" onClick={dismiss}>{nl ? 'Begrepen' : 'Got it'}</button>
        </div>
      )}
    </>
  );
}
