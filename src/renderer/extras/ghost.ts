// What happens when you select a structure (for example a muscle):
// the engine shows the structure itself at full strength and every other structure of the same region as context at 62 % opacity.
// In a crowded region (head and neck) dozens of half-transparent parts then lie on top of each other, with depth writing on above 55 %:
// the picture turns into a washed-out pile with flickering dark lines where surfaces overlap, and the glow of the selected part (teal added to dark red) bleaches it to pale blue-white.
// This hooks methods of the running engine (no change to the engine file):
//  - context parts are drawn as a light ghost (20 %, no depth writing, no shadow), but stay clickable;
//  - the glow of the selected part is a little over a third as strong, so the muscle keeps its own colour;
//  - PC browser: the browser version switches ambient occlusion and shadows off to be fast, the phone build keeps them on, and they are what gives the muscles their grainy, shaded depth.
//    While a muscle is selected they are on here as well (not in Eco or Low quality); when the selection ends the quality settings are applied again.
/* eslint-disable @typescript-eslint/no-explicit-any */
const GHOST = 0.2;
const GLOW = 0.4;

function hook(e: any): void {
  if (e.__ghostHook) return;
  e.__ghostHook = true;
  const target = e.targetFor.bind(e) as (en: any) => number;
  e.targetFor = (en: any): number => { const v = target(en); return Math.abs(v - 0.62) < 1e-6 ? GHOST : v; };
  const apply = e.applyEntry.bind(e) as (en: any) => void;
  e.applyEntry = (en: any): void => {
    apply(en);
    const eff: number = en.effective;
    en.pickable = eff > 0.12;
    const ghost = eff > 0.01 && eff < 0.5;
    for (const m of en.meshes) if (m.castShadow === ghost) m.castShadow = !ghost;
    if (en.id === e.selectionId && !(e.feedback && e.feedback.id === en.id)) for (const m of en.materials) m.emissiveIntensity = en.glow.value * GLOW;
  };
  let boosted = false;
  if (typeof e.setFocus === 'function') {
    const setFocus = e.setFocus.bind(e) as (t: any, o?: any) => void;
    e.setFocus = (t: any, o?: any): void => {
      setFocus(t, o);
      const en = t && t.kind === 'structure' ? e.entries.get(t.id) : null;
      const want = !!en && en.layer === 'muscles' && (e.quality === 'high' || e.quality === 'balanced');
      if (want) { e.useComposer = true; e.keyLight.castShadow = true; e.shadowDirty = true; e.invalidate(); boosted = true; }
      else if (boosted) { boosted = false; e.applyQuality(); }
    };
  }
  e.recompute?.();
}

export function startGhost(): void {
  const timer = window.setInterval(() => {
    const e = (window as any).__vesalioEngine;
    if (e && typeof e.targetFor === 'function' && typeof e.applyEntry === 'function') { window.clearInterval(timer); hook(e); }
  }, 400);
}
