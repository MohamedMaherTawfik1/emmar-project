import { useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

/*
 * React dialogs in the legacy #modalRoot, with the legacy markup around them:
 * <div class="scrim" id="scrim"><div class="modal" role="dialog" aria-modal="true">…</div></div>.
 *
 * The original rules still apply, because the app's logic (src/core) keeps closing dialogs: a click on the scrim, Escape and every
 * `data-act="x"` button call legacy closeModal(), which closes a React dialog through window.__hqiModal.close().
 * Legacy modal() closes a React dialog before it writes its own HTML, so one dialog is open at a time, as before.
 *
 * A dialog is drawn synchronously (flushSync): the legacy function that opened it wires its submit handler to the
 * fields right after, as it did after modal(html).
 */

type Entry = { node: ReactNode; wide?: boolean; key: number };
let setEntry: ((e: Entry | null) => void) | null = null;
let current: Entry | null = null;
let n = 0;

function Host() {
  const [e, set] = useState<Entry | null>(null);
  setEntry = set;
  const root = document.getElementById('modalRoot');
  if (!e || !root) return null;
  return createPortal(
    <div className="scrim" id="scrim" key={e.key}>
      <div className={`modal${e.wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true">{e.node}</div>
    </div>,
    root,
  );
}

function start() {
  if (setEntry) return;
  const el = document.createElement('div');
  el.hidden = true;
  el.dataset.reactModals = '';
  document.body.appendChild(el);
  flushSync(() => createRoot(el).render(<Host />));
}

/** opens a React dialog in place of any open one, focusing its first field as legacy modal() did */
export function openModal(node: ReactNode, opts: { wide?: boolean } = {}) {
  start();
  const root = document.getElementById('modalRoot');
  if (!current && root) root.innerHTML = ''; // a legacy dialog that was open
  current = { node, wide: opts.wide, key: ++n };
  flushSync(() => setEntry!(current));
  root?.querySelector<HTMLElement>('input,select,textarea,button')?.focus();
}

/** closes the React dialog; false when none is open (then legacy clears its own) */
export function closeReactModal() {
  if (!current) return false;
  current = null;
  flushSync(() => setEntry!(null));
  return true;
}

export const isReactModalOpen = () => !!current;
