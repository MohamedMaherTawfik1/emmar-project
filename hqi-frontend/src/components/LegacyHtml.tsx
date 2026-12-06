import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { hqi } from '../bridge/hqi';
import { gateHtml } from './Act';

/**
 * HTML still built by a legacy helper that other legacy pages share (e.g. the in-house guests card). React never
 * edits inside it. Before it is shown it gets what legacy updateView() gives every page: buttons the role may not
 * use are removed (applyGates) and glossary terms are marked (glossify). `after` runs the helper's own event
 * binding each time the HTML actually changes.
 */
export function LegacyHtml({ html, as: Tag = 'div', className, id, style, after, hidden, data }: {
  html: string; as?: 'div' | 'section'; className?: string; id?: string; style?: CSSProperties; after?: (el: HTMLElement) => void;
  hidden?: boolean; data?: Record<string, string>;
}) {
  const ref = useRef<HTMLElement>(null);
  const shown = useMemo(() => {
    const t = document.createElement('template');
    t.innerHTML = html;
    if (hqi().ROLE !== 'admin') gateHtml(t.content);
    hqi().glossify(t.content);
    return t.innerHTML;
  }, [html]);
  useLayoutEffect(() => { if (ref.current && after) after(ref.current); }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Tag ref={ref as never} className={className} id={id} style={style} hidden={hidden} {...Object.fromEntries(Object.entries(data ?? {}).map(([k, v]) => [`data-${k}`, v]))} data-legacy-island="" dangerouslySetInnerHTML={{ __html: shown }} />;
}
