import { Fragment } from 'react';
import { gloss } from './gloss';

/**
 * Text with numbers in <span class="num">, split into text runs exactly where the original HTML splits them.
 * The English UI's translator works per text run, so `['a · ', { n: 3 }, ' b · ', …]` must stay `a · ` + span +
 * ` b · …` — adjacent strings are joined into one run.
 */
export function Runs({ parts }: { parts: (string | false | null | undefined | { n: string | number })[] }) {
  const out: (string | { n: string | number })[] = [];
  for (const p of parts) {
    if (p === false || p == null || p === '') continue;
    if (typeof p === 'string' && typeof out[out.length - 1] === 'string') out[out.length - 1] += p;
    else out.push(p);
  }
  return (
    <>
      {out.map((p, i) => (typeof p === 'string' ? <Fragment key={i}>{gloss(p)}</Fragment> : <span className="num" key={i}>{p.n}</span>))}
    </>
  );
}
