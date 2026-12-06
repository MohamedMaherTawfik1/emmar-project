import { hqi } from '../bridge/hqi';

type Props = {
  /** legacy action name: the legacy click handler runs it (forms, saves, exports…) */
  act: string;
  label: string;
  icon?: string;
  className?: string;
  id?: string;
  title?: string;
  disabled?: boolean;
  /** for icon-only buttons */
  ariaLabel?: string;
  /** extra data-* values the action reads, e.g. { s: 'مكتمل' } → data-s */
  data?: Record<string, string>;
  /** label as ready HTML (e.g. with a number in <span class="num">); used instead of `label` */
  labelHtml?: string;
  /** inline CSS, as written in the original markup */
  style?: string;
};

/**
 * A button that runs a legacy action, shown only when the user's role may run it (the rule legacy
 * `applyGates()` applies to legacy pages; it runs before React renders, so it can't reach React output).
 *
 * The button itself is plain HTML that React never updates: legacy handlers change the button they were
 * clicked on (busy text, disabled), which would clash with React's own copy of it.
 */
export function Act({ act, label, icon, className = 'btn', id, title, ariaLabel, disabled, data, style, labelHtml }: Props) {
  const h = hqi();
  if (!h.canAct(act)) return null;
  const attrs = [
    `type="button"`, `class="${h.esc(className)}"`, `data-act="${h.esc(act)}"`,
    id ? `data-id="${h.esc(id)}"` : '',
    title ? `title="${h.esc(title)}"` : '',
    ariaLabel ? `aria-label="${h.esc(ariaLabel)}"` : '',
    disabled ? 'disabled' : '',
    style ? `style="${h.esc(style)}"` : '',
    ...Object.entries(data ?? {}).map(([k, v]) => `data-${k}="${h.esc(v)}"`),
  ].filter(Boolean).join(' ');
  const t = document.createElement('template');
  t.innerHTML = `<button ${attrs}>${icon ? h.icon(icon) : ''}${labelHtml ?? h.esc(label)}</button>`;
  h.glossify(t.content); // as legacy pages do with button labels
  const html = t.innerHTML;
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Hides legacy-markup buttons the role may not use, as legacy applyGates() does (for HTML that still comes from legacy helpers). */
export function gateHtml(root: ParentNode) {
  const h = hqi();
  root.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    if (!h.canAct(el.dataset.act || '')) el.hidden = true;
  });
}
