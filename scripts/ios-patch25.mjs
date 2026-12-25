// Twenty-fifth set of patches: leaving a selection.
// - A short click on empty space (primary button, within 6 px and 450 ms, no Shift, Ctrl or Cmd) and the Esc key both clear the selection AND go back to the whole body:
//   everything that was hidden or dimmed comes back and the camera returns to Skeleton humanum. A part alone is only shown on the second click.
// - Esc is heard first (capture phase) and looks at the selection before the engine's own Esc handling clears it; a moment later the whole body is shown again.
// - Nothing happens in a quiz, with a dialog open, while typing, or when nothing is selected or isolated.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const METHOD = L(
  '  /** Clears the selection and shows the whole body again (camera included). */',
  '  private goHome(dispatchEsc: boolean): void {',
  '    const self = this as unknown as Record<string, unknown>;',
  '    let cleared = false;',
  "    for (const name of ['clearSelection', 'deselect']) { const f = self[name]; if (typeof f === 'function') { (f as () => void).call(this); cleared = true; break; } }",
  "    if (!cleared && dispatchEsc) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));",
  '    if (this.isolatedIds) this.showAll();',
  '    this.backToBody();',
  '  }',
  '',
  '  /** A short click on empty space, or Esc, clears the selection and shows the whole body again. */',
  '  private deselectListen(el: HTMLElement): void {',
  '    let d: { x: number; y: number; t: number; id: number } | null = null;',
  "    el.addEventListener('pointerdown', (ev: PointerEvent) => {",
  '      d = ev.isPrimary && ev.button === 0 && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey ? { x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId } : null;',
  '    }, true);',
  "    el.addEventListener('pointerup', (ev: PointerEvent) => {",
  '      const s = d; d = null;',
  '      if (!s || ev.pointerId !== s.id || performance.now() - s.t > 450 || Math.hypot(ev.clientX - s.x, ev.clientY - s.y) > 6) return;',
  '      const x = ev.clientX, y = ev.clientY;',
  '      window.setTimeout(() => {',
  "        if (this.disposed || this.quizMode || (this.selectionId === null && this.focus.kind !== 'structure' && !this.isolatedIds)) return;",
  '        const hit = this.pick(x, y) as unknown as Record<string, unknown> | null;',
  '        if (hit && Object.values(hit).some((v) => v !== null && v !== undefined && v !== false)) return;',
  '        this.goHome(true);',
  '      }, 30);',
  '    });',
  "    window.addEventListener('keydown', (ev: KeyboardEvent) => {",
  "      if (ev.key !== 'Escape' || !ev.isTrusted || this.disposed || this.quizMode) return;",
  '      const tag = (ev.target as HTMLElement | null)?.tagName;',
  "      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;",
  "      if (document.querySelector('.modal-backdrop')) return;",
  "      const had = this.selectionId !== null || this.focus.kind === 'structure' || !!this.isolatedIds; // looked at now, before the engine's own Esc handling clears it",
  '      if (!had) return;',
  '      window.setTimeout(() => { if (!this.disposed) this.goHome(false); }, 20);',
  '    }, true);',
  '  }',
  '',
  '  private rigUnlisten(): void {');

const PATCHES = [
  { marker: 'private deselectListen(', find: '  private rigUnlisten(): void {', replace: METHOD },
  { marker: 'this.deselectListen(el);', find: L("    el.addEventListener('contextmenu', this.onRigMenu);", '  }'), replace: L("    el.addEventListener('contextmenu', this.onRigMenu);", '    this.deselectListen(el);', '  }') },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Patch 25::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 25::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Patch 25: ' + applied + ' applied, ' + skipped + ' already there.');
