import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { hqi } from '../bridge/hqi';
import { gloss } from './gloss';

export interface LdItem {
  id: string;
  title: ReactNode;
  sub?: ReactNode;
  lead?: ReactNode;
  badge?: [cls: string, label: ReactNode];
  late?: boolean;
  /** extra words the search box matches */
  search?: string;
  detail: () => ReactNode;
}


/** List on one side, the chosen row's detail on the other. Same markup and classes as legacy `listDetail()`. */
export function ListDetail({ listKey, items: all, empty = 'لا توجد بيانات.', limit }: { listKey: string; items: LdItem[]; empty?: string; limit?: number }) {
  // the chosen row lives in legacy `LD`, so links from other pages that preselect a row keep working
  const picked = hqi().LD;
  const [, setSel] = useState(picked[listKey]);
  const [q, setQ] = useState('');
  const detailRef = useRef<HTMLDivElement>(null);

  if (!all.length) return <div className="empty">{gloss(empty)}</div>;
  const sel = all.find((x) => x.id === picked[listKey]) ?? all[0];
  // `limit`: the latest rows only, until «عرض الكل» (legacy LD_ALL, toggled by the legacy «ld-more» action)
  const showAll = !!hqi().LD_ALL[listKey];
  let items = all;
  if (limit && !showAll && all.length > limit) { items = all.slice(0, limit); if (!items.includes(sel)) items.push(sel); }
  const needle = q.trim().toLowerCase();

  const pick = (id: string) => {
    picked[listKey] = id;
    setSel(id);
    if (matchMedia('(max-width:760px)').matches) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="rl-wrap ld">
      <aside className="rl-side">
        {items.length > 8 ? (
          <input className="rl-q ld-q" type="search" placeholder="بحث" aria-label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
        ) : null}
        <div className="rl-list" role="listbox">
          {items.map((x) => {
            const on = x.id === sel.id;
            const hay = `${x.search ?? ''} ${typeof x.title === 'string' ? x.title : ''}`.toLowerCase();
            return (
              <button
                key={x.id}
                type="button"
                role="option"
                aria-selected={on}
                hidden={!!needle && !hay.includes(needle)}
                className={`rl-item ld-item${on ? ' on' : ''}${x.late ? ' late' : ''}`}
                onClick={() => pick(x.id)}
              >
                {x.lead ? <span className="ld-lead">{gloss(x.lead)}</span> : null}
                <span className="rl-n">
                  <span className="ld-t">{gloss(x.title)}</span>
                  {x.sub ? <small>{gloss(x.sub)}</small> : null}
                </span>
                {x.badge ? <span className={`pill ${x.badge[0]} ld-b`}>{gloss(x.badge[1])}</span> : null}
              </button>
            );
          })}
        </div>
        {limit && all.length > limit ? (
          <button type="button" className="btn sm ghost more-btn" data-act="ld-more" data-k={listKey}>
            {showAll ? gloss(`عرض آخر ${limit} فقط`) : <>{gloss('عرض الكل (')}<span className="num">{all.length}</span>{')'}</>}
          </button>
        ) : null}
      </aside>
      <div className="rl-detail ld-detail" ref={detailRef}>
        {gloss(sel.detail())}
      </div>
    </div>
  );
}

export function KvRow({ k, children }: { k: ReactNode; children: ReactNode }) {
  if (children == null || children === '') return null;
  return (
    <div className="ud-row">
      <span>{gloss(k)}</span>
      <b>{gloss(children)}</b>
    </div>
  );
}
