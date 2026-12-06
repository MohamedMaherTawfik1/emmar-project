import { useLayoutEffect, useRef } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { gateHtml } from './Act';

/**
 * A block a legacy painter draws straight into an element (e.g. aicRender(tab, el)), redrawn on every legacy
 * update like the original page. React renders only the empty container; afterwards the block gets what legacy
 * updateView() gives a page: hidden buttons for the role (applyGates) and marked glossary terms (glossify).
 */
export function LegacyPaint({ paint, className, id }: { paint: (el: HTMLElement) => void; className?: string; id?: string }) {
  const tick = useLegacyTick();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    paint(el);
    if (hqi().ROLE !== 'admin') gateHtml(el);
    hqi().glossify(el);
  });
  return <div ref={ref} className={className} id={id} data-tick={tick} data-legacy-island="" style={{ display: 'contents' }} />;
}
