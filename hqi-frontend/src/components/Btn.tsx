import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { hqi } from '../bridge/hqi';

/**
 * A React button that runs a legacy action (`data-act`), hidden when the role may not use it (as legacy applyGates).
 * Use `<Act>` instead when the legacy handler changes the button itself while it works (withBusy).
 */
export function Btn({ act, data, children, ...rest }: { act: string; data?: Record<string, string>; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const h = hqi();
  const extra = Object.fromEntries(Object.entries(data ?? {}).map(([k, v]) => [`data-${k}`, v]));
  return <button type="button" data-act={act} {...extra} hidden={h.ROLE !== 'admin' && !h.canAct(act)} {...rest}>{children}</button>;
}
