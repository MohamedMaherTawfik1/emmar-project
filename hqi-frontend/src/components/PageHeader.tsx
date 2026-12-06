import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { gateHtml } from './Act';
import { gloss } from './gloss';

/**
 * Page title bar. The page's own actions are React (children); the shared buttons every page gets
 * (export, read a file with AI, glossary, booking file…) and the hub tabs still come from legacy `header()`,
 * because they depend on role and page rules that live there. They work through the legacy click handler.
 */
export function PageHeader({ title, sub, children, below }: { title: string; sub?: string; children?: ReactNode; below?: ReactNode }) {
  const tick = useLegacyTick();
  const parts = useMemo(() => {
    const t = document.createElement('template');
    t.innerHTML = hqi().header(hqi().esc(title), hqi().esc(sub ?? ''), '');
    gateHtml(t.content);
    hqi().glossify(t.content);
    const head = t.content.querySelector('header.top');
    const h1 = head?.querySelector('h1');
    // legacy glossify has run on the title too: keep its raw text, gloss it the React way below
    const shownTitle = h1?.textContent || title;
    const shared = head?.querySelector('.acts')?.innerHTML ?? '';
    head?.remove();
    const hub = t.innerHTML;
    return { shownTitle, shared, hub };
    // tick: role and page rules can change while the page is open
  }, [title, sub, tick]);

  return (
    <>
      <header className="top">
        <div>
          <h1>{gloss(parts.shownTitle)}</h1>
          {sub ? <div className="sub">{gloss(sub)}</div> : null}
        </div>
        <div className="acts">
          {children}
          <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: parts.shared }} />
        </div>
      </header>
      {below /* right under the title bar, before the hub tabs (e.g. the KPI page's own tabs) */}
      {parts.hub ? <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: parts.hub }} /> : null}
    </>
  );
}
