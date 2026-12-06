/**
 * Puts React screens in place of legacy ones.
 *
 * Every legacy screen is `V[key] = { shell(), update() }`: shell() builds the page into #view, update() refreshes it.
 * A React screen is registered under the same key: its shell() asks the page host in #view (src/shell/Pages.tsx) to
 * draw it, and its update() re-renders the page. A screen still left to legacy (only the unreachable #sopf) clears
 * the page host first, so legacy code never writes over a live React page.
 */
import type { ComponentType } from 'react';
import { flushSync } from 'react-dom';
import type { HQIBridge } from './hqi';
import { notifyLegacyChange } from './hqi';
import { showPage } from '../shell/Pages';

/**
 * A screen that is partly moved: the React page is shown unless `legacy()` says the legacy page is needed.
 * `before()` runs first on every shell, as legacy did.
 */
export interface SplitView { before?: () => void; legacy: () => boolean }

export function installReactViews(h: HQIBridge, views: Record<string, ComponentType>, split: Record<string, SplitView> = {}) {
  const V = h.V;

  for (const key of Object.keys(V)) {
    if (views[key]) continue;
    const orig = V[key].shell;
    V[key].shell = function (this: unknown) {
      showPage(null);
      return orig.apply(this);
    };
  }

  for (const key of Object.keys(views)) {
    const update = () => flushSync(notifyLegacyChange);
    const sp = split[key];
    if (!sp) {
      V[key] = { shell: () => showPage(key), update };
      continue;
    }
    const legacy = V[key] ?? { shell() {}, update() {} };
    let mode: 'react' | 'legacy' = 'react';
    const shell = () => {
      sp.before?.();
      if (sp.legacy()) {
        showPage(null);
        mode = 'legacy';
        legacy.shell();
      } else {
        mode = 'react';
        showPage(key);
      }
    };
    V[key] = {
      shell,
      update() {
        // a round opened or closed without a new shell: switch pages first
        if ((sp.legacy() ? 'legacy' : 'react') !== mode) shell();
        if (mode === 'legacy') legacy.update();
        else update();
      },
    };
  }
}
