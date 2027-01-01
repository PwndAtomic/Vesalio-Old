// Accessible dialog behaviour: focus moves into the dialog, Tab stays inside, Escape closes, focus returns afterwards.
import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const available=(el:HTMLElement)=>[...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(node=>node.getClientRects().length>0&&!node.closest('[hidden],[inert],[aria-hidden="true"]')&&getComputedStyle(node).visibility!=='hidden'&&node.tabIndex>=0);

export function useDialog(ref: RefObject<HTMLElement>, onClose: () => void): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = available(el)[0];
    if(!first&&!el.hasAttribute('tabindex'))el.tabIndex=-1;
    (first ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const items = available(el);
      if (items.length === 0) {e.preventDefault();el.focus();return;}
      const firstItem = items[0], lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) { e.preventDefault(); lastItem.focus(); }
      else if (!e.shiftKey && document.activeElement === lastItem) { e.preventDefault(); firstItem.focus(); }
    };
    el.addEventListener('keydown', onKey);
    return () => { el.removeEventListener('keydown', onKey); if(previous?.isConnected)previous.focus(); };
    // Runs once when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
