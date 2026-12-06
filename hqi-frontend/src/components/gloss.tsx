import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { hqi, type Gloss } from '../bridge/hqi';

/*
 * Dotted glossary terms (SLA, SOP, KPI…) with their explanation on hover or tap.
 *
 * Legacy `glossify()` does this by rewriting the page's text nodes after each render; React can't allow that on
 * its own nodes, so React screens produce the same markup themselves: <span class="gl-w">…<abbr class="term"
 * data-tip="…">SOP</abbr>…</span>. The legacy tooltip handler listens on the document, so it serves both.
 */

let cache: { re: RegExp; list: Gloss[] } | null = null;
function terms() {
  if (!cache) {
    const list = hqi().GLOSS;
    cache = { re: new RegExp(list.map((g) => g.src).join('|'), 'g'), list };
  }
  return cache;
}
const glossOf = (t: string) => terms().list.find((g) => new RegExp(`^(${g.src})$`).test(t));

/** Same skip rules as legacy GLOSS_SKIP */
const SKIP_TAGS = new Set(['textarea', 'input', 'select', 'option', 'script', 'style', 'svg']);
const SKIP_CLASSES = ['term', 'tip', 'seg', 'paper', 'toast', 'gl-card', 'mail', 'hchip', 'clc'];

function glossText(raw: string): ReactNode {
  // translate first, then mark terms: the order legacy pages end up with in the English UI
  // (the page translator would translate this text run anyway; it leaves already-English text alone)
  const text = hqi().trText(raw);
  const { re } = terms();
  re.lastIndex = 0;
  if (!re.test(text)) return text === raw ? raw : text;
  re.lastIndex = 0;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    const g = glossOf(m[0]);
    if (i > last) out.push(text.slice(last, i));
    out.push(
      <abbr className="term" tabIndex={0} key={i} data-tip={g ? `${g.k} · ${g.full}\n${g.def}\nمثال: ${g.ex}` : undefined}>
        {m[0]}
      </abbr>,
    );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  // one wrapper keeps the sentence in one piece inside flex/grid labels
  return <span className="gl-w">{out}</span>;
}

function skipped(el: ReactElement): boolean {
  if (typeof el.type !== 'string') return false;
  const p = el.props as { className?: string; contentEditable?: unknown; dangerouslySetInnerHTML?: unknown };
  if (SKIP_TAGS.has(el.type) || p.contentEditable || p.dangerouslySetInnerHTML) return true;
  const cls = ` ${p.className ?? ''} `;
  return SKIP_CLASSES.some((c) => cls.includes(` ${c} `));
}

/**
 * Marks glossary terms in a React tree: every text child of plain elements and of components that render their
 * `children`. Components' other props (title, sub, detail…) are handled inside those components.
 */
export function gloss(node: ReactNode): ReactNode {
  if (typeof node === 'string') return glossText(node);
  if (Array.isArray(node)) return Children.map(node, gloss);
  if (!isValidElement(node)) return node;
  if (skipped(node)) return node;
  const children = (node.props as { children?: ReactNode }).children;
  if (children == null) return node;
  if (node.type === Fragment || typeof node.type === 'string' || typeof node.type === 'function') {
    return cloneElement(node, undefined, gloss(children));
  }
  return node;
}
