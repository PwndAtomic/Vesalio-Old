// Twenty-fifth set of patches: a short click on empty space clears the selection (the same as Esc) and goes back to the whole body, for the camera rig of patch 18.
// A click counts when the primary button goes down and up within 6 px and 450 ms, with no Shift, Ctrl or Cmd. It does nothing in a quiz or when nothing is selected.
// After clearing, everything that was hidden or dimmed comes back and the camera returns to the whole body (a part alone is only shown on the second click).
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const METHOD = L(
  '  /** A short click on empty space clears the selection, like Esc, and shows the whole body again. */',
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
  "        if (this.disposed || this.quizMode || (this.selectionId === null && this.focus.kind !== 'structure')) return;",
  '        const hit = this.pick(x, y) as unknown as Record<string, unknown> | null;',
  '        if (hit && Object.values(hit).some((v) => v !== null && v !== undefined && v !== false)) return;',
  '        const self = this as unknown as Record<string, unknown>;',
  '        let cleared = false;',
  "        for (const name of ['clearSelection', 'deselect']) { const f = self[name]; if (typeof f === 'function') { (f as () => void).call(this); cleared = true; break; } }",
  "        if (!cleared) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));",
  '        if (this.isolatedIds) this.showAll();',
  "        if (this.focus.kind !== 'body') this.backToBody();",
  '      }, 30);',
  '    });',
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
