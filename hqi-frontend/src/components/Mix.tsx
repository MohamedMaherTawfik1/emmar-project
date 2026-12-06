import { Fragment, type ReactNode } from 'react';
import { gloss } from './gloss';

/**
 * Text and elements in the order the original HTML has them. Adjacent strings become one text run, as in the
 * original markup (the English UI translates each text run on its own). Like `Runs`, but any element can sit
 * between the strings.
 */
export function Mix({ parts }: { parts: (ReactNode | false | null | undefined)[] }) {
  const out: ReactNode[] = [];
  for (const p of parts) {
    if (p === false || p == null || p === '') continue;
    if (typeof p === 'string' && typeof out[out.length - 1] === 'string') out[out.length - 1] += p;
    else out.push(typeof p === 'number' ? String(p) : p);
  }
  return <>{out.map((p, i) => <Fragment key={i}>{typeof p === 'string' ? gloss(p) : p}</Fragment>)}</>;
}
