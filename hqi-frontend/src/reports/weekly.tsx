import { Ed, GrBody, CcBody, H, OpsBody, PaperFoot, PaperHead, PfPeriodTable, PfStats, RgTable, html, type Any } from './parts';

/**
 * التقرير الأسبوعي للجودة (legacy weeklyHtml / weeklyHtml0). The content sections are laid on A4 pages by measuring
 * them (consecutive short sections share a page), then long tables continue on a next page (`wklPaginate`).
 */

/* the weekly content as two «paper» pages: summary and complaints, then status, reviews and corrective actions */
export function WeeklyContent({ d }: { d: Any }) {
  const h = H();
  const range = `الأسبوع من ${h.fDateY(d.a)} إلى ${h.fDateY(d.b)}`;
  const maxCat = Math.max(1, ...d.byCat.map((x: Any) => x.total));
  const closed = d.status.reduce((s: number, x: Any) => s + x.closed, 0);
  return (
    <>
      <div className="paper">
        <PaperHead title="التقرير الأسبوعي" sub={range} />
        <h2>الملخص</h2><p><Ed k={'w-sum-' + d.a} text={d.summary} /></p>
        <div className="pstats">
          <div><b className="num">{d.C.length}</b>إجمالي الشكاوى</div>
          <div><b className={`num ${d.sla.v == null ? '' : d.sla.v >= 90 ? 'ok' : 'bad'}`}>{d.sla.v == null ? '—' : d.sla.v + '%'}</b>الحل ضمن SLA (الهدف 90%)</div>
          <div><b className="num">{`${closed} / ${d.C.length}`}</b>مغلقة / الإجمالي</div>
        </div>
        <div className="pstats"><PfStats R={d.R || h.S.reviews.filter((r: Any) => h.inM(r.date, d.m))} /></div>
        <h2>توزيع الشكاوى حسب التصنيف والفندق</h2>
        {d.byCat.length ? (
          <table>
            <thead><tr><th>التصنيف</th>{d.hs.map((x: Any) => <th className="n" key={x.id}>{x.name}</th>)}<th>الإجمالي</th></tr></thead>
            <tbody>
              {d.byCat.map((x: Any) => (
                <tr key={x.cat}>
                  <td>{x.cat}</td>
                  {x.by.map((v: number, i: number) => <td className="n" key={i}>{v || <span className="mut">0</span>}</td>)}
                  <td className="mbar-td"><span className="num">{x.total}</span><span className="mbar" style={{ width: `${Math.max(4, Math.round(x.total / maxCat * 62))}%` }} /></td>
                </tr>
              ))}
              <tr><th>الإجمالي</th>{d.hs.map((x: Any, i: number) => <th className="n" key={x.id}>{d.byCat.reduce((s: number, y: Any) => s + y.by[i], 0)}</th>)}<th className="num">{d.C.length}</th></tr>
            </tbody>
          </table>
        ) : <p className="mut">لا توجد شكاوى.</p>}
        <h2>أبرز 3 شكاوى متكررة</h2>
        {d.top3.length ? (
          <ol>
            {d.top3.map((x: Any, xi: number) => (
              <li key={xi}>
                <span className="ln">{`${xi + 1}.`}</span>
                <span><b>{x.cat}</b>: <span className="num">{x.total}</span>{` ${x.total === 1 ? 'شكوى' : 'شكاوى'} (${x.split})`}{x.sample ? <><br /><span className="mut">{`مثال: ${x.sample}`}</span></> : null}</span>
              </li>
            ))}
          </ol>
        ) : <p className="mut">لا توجد شكاوى.</p>}
        <PaperFoot i={1} n={2} />
      </div>
      <div className="paper">
        <PaperHead title="التقرير الأسبوعي" sub={range} />
        <h2>حالة الشكاوى حسب الفندق</h2>
        <table>
          <thead><tr><th>الفندق</th><th className="n">الإجمالي</th><th className="n">مغلقة</th><th className="n">مفتوحة</th><th className="n">متأخرة</th><th className="n">ضمن SLA</th></tr></thead>
          <tbody>
            {d.status.map((s: Any) => (
              <tr key={s.h.id}>
                <td>{s.h.name}</td><td className="n">{s.total}</td><td className="n">{s.closed}</td><td className="n">{s.open}</td>
                <td className={`n ${s.overdue ? 'bad' : ''}`}>{s.overdue}</td>
                <td className={`n ${s.sla == null ? '' : s.sla >= 90 ? 'okc' : 'badc'}`}>{s.sla == null ? '—' : s.sla + '%'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>ملخص التقييمات</h2>
        <div className="pstats">
          <div><b className="num">{d.rev.n}</b>تقييم جديد</div>
          <div><b className={`num ${d.rev.neg ? 'bad' : ''}`}>{d.rev.neg}</b>تقييم سلبي (3 نجوم أو أقل)</div>
          <div><b className={`num ${d.rev.unrep ? 'bad' : 'ok'}`}>{d.rev.unrep}</b>بلا رد</div>
        </div>
        <table>
          <thead><tr><th>الفندق</th><th className="n">التقييمات</th>{h.PLATFORMS.map((p: string) => <th className="n" key={p}>{`${p} (من ${h.defScale(p)})`}</th>)}<th className="n">السلبية</th><th className="n">بلا رد</th></tr></thead>
          <tbody>
            {d.rev.perHotel.map((x: Any) => {
              const v = h.pfEach(d.R.filter((r: Any) => r.hotel === x.h.id));
              return (
                <tr key={x.h.id}>
                  <td>{x.h.name}</td><td className="n">{x.n}</td>{v.map((y: Any, i: number) => <td className="n" key={i}>{y.avg ?? '—'}</td>)}
                  <td className="n">{x.neg}</td><td className={`n ${x.unrep ? 'bad' : ''}`}>{x.unrep}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3>حسب المنصة</h3>
        <table>
          <thead><tr>{d.rev.perPf.map((x: Any) => <th className="n" key={x.p}>{x.p}</th>)}</tr></thead>
          <tbody><tr>{d.rev.perPf.map((x: Any) => <td className="n" key={x.p}>{x.n ? `${x.n} تقييم · ${x.avg ?? '—'} من ${x.sc}` : <span className="mut">لا تقييمات</span>}</td>)}</tr></tbody>
        </table>
        {d.rev.negItems.length ? <>
          <h3>أبرز البنود في التقييمات السلبية</h3>
          <ul>{d.rev.negItems.map(([i, n]: [string, number]) => <li key={i}><span className="ln">•</span><span>{`${i}: `}<span className="num">{n}</span></span></li>)}</ul>
        </> : null}
        <h2>الإجراءات التصحيحية</h2>
        <p>أُغلق خلال الأسبوع <b className="num">{d.capaClosed.length}</b> إجراء، والمتأخر حالياً <b className={`num ${d.capaLate.length ? 'bad' : 'ok'}`}>{d.capaLate.length}</b>.</p>
        {d.capaLate.length ? (
          <table>
            <thead><tr><th className="n">رقم</th><th>الفندق</th><th>الملاحظة</th><th>المسؤول</th><th className="n">التأخير</th></tr></thead>
            <tbody>
              {d.capaLate.slice(0, 6).map(({ x, d: dd }: Any) => (
                <tr key={x.id}><td className="n">{x.no}</td><td>{h.hName(x.hotel)}</td><td>{(x.observation || '').slice(0, 90)}</td><td>{x.owner}</td><td className="n bad">{`${dd} يوم`}</td></tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <h2>نقاط للمتابعة</h2>
        <ol>{d.follow.map((f: string, i: number) => <li key={i}><span className="ln">{`${i + 1}.`}</span><Ed k={`w-f${i}-${d.a}`} text={f} /></li>)}</ol>
        <PaperFoot i={2} n={2} />
      </div>
    </>
  );
}

export const weeklyHtml0 = (d: Any) => html(<WeeklyContent d={d} />);

/** a page of the laid-out report: its content, then the footer with the page number and the report's name */
const Foot = ({ pg, range }: { pg: number | ''; range: string }) => {
  const h = H();
  return <div className="wkl-foot"><span className="wkl-pg num">{pg}</span><span className="mr-ft">{`${h.appName()} · ${h.brandName()} · ${range}`}</span></div>;
};

export function weeklyHtml(d: Any): string {
  const h = H();
  const range = `${h.fDateY(d.a)} – ${h.fDateY(d.b)}`;
  const pages: string[] = [];
  pages.push(html(
    <div className="paper wkl wkr cover">
      <img className="wkl-logo" src={h.repLogo()} alt="" />
      <div className="wkl-cover">
        <div className="wkl-bldg" dangerouslySetInnerHTML={{ __html: h.BLDG_SVG }} />
        <h1>التقرير الأسبوعي للجودة</h1>
        <p className="mr-month">{`الأسبوع من ${h.fDateY(d.a)} إلى ${h.fDateY(d.b)}`}</p>
        <p className="wkl-by">{`أعدّه: ${h.ME.name || ''}${h.signTitle() ? ' · ' + h.signTitle() : ''}`}</p>
        <p className="wkl-by">{h.fDateY(h.today())}</p>
      </div>
      <Foot pg={1} range={range} />
    </div>,
  ));
  // the sections of the weekly content (a heading and what follows it); consecutive sections share a page while they fit
  const secs: [string, string][] = [];
  const box = document.createElement('div');
  box.innerHTML = weeklyHtml0(d);
  box.querySelectorAll('.paper').forEach((pp) => {
    let t: string | null = null, buf: string[] = [];
    const flush = () => { if (t != null && buf.length) secs.push([t, buf.join('')]); buf = []; };
    [...pp.children].forEach((el) => {
      if (el.classList.contains('ph') || el.classList.contains('pfoot') || el.tagName === 'FOOTER') return;
      if (el.tagName === 'H2') { flush(); t = (el.textContent || '').trim(); } else if (t != null) buf.push(el.outerHTML);
    });
    flush();
  });
  secs.push(['تقييم المواقع خلال الأسبوع', html(<><p className="note">قراءة كل منصة على مقياسها (Booking وAgoda من 10، وGoogle وTripadvisor من 5) من «المؤشرات اليومية للمنصات».</p><PfPeriodTable from={d.a} to={d.b} label="الأسبوع" /></>)]);
  { const RG = h.rgRows(''); if (RG.length) secs.push(['أهداف التقييم على المنصات', html(<RgTable RG={RG} multi={h.hotels().length > 1} />)]); }
  secs.push(['علاقات الضيوف', html(<GrBody g={d.gr} />)]);
  secs.push(['مكالمات المجاملة', html(<CcBody g={h.ccData(d.a, d.b)} />)]);
  const od = h.opsData(d.a, d.b), fl = html(<OpsBody d={od} prevTxt="الأسبوع السابق" part="follow" />);
  secs.push(['التشغيل والتدريب والامتثال', html(<OpsBody d={od} prevTxt="الأسبوع السابق" part="main" />)]);
  if (fl) secs.push(['يحتاج متابعة', html(<OpsBody d={od} prevTxt="الأسبوع السابق" part="follow-list" />)]);

  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-30000px;top:0;width:1200px;visibility:hidden';
  document.body.appendChild(host);
  try {
    const fits = (pp: Element) => {
      const top = pp.getBoundingClientRect().top;
      const bottom = Math.max(0, ...[...pp.children].filter((c) => !c.classList.contains('wkl-foot')).map((c) => c.getBoundingClientRect().bottom - top));
      return bottom <= ((pp.querySelector('.wkl-foot') as HTMLElement | null)?.offsetTop || 736) - 8;
    };
    let cur: Element | null = null;
    const footHtml = html(<Foot pg="" range={range} />);
    secs.forEach(([t, body]) => {
      if (cur) {
        const add = document.createElement('div');
        add.innerHTML = html(<h3 className="wkl-h3 wkr-sub">{t}</h3>) + body;
        const nodes = [...add.childNodes], foot = cur.querySelector('.wkl-foot');
        nodes.forEach((n) => cur!.insertBefore(n, foot));
        if (fits(cur)) return;
        nodes.forEach((n) => (n as ChildNode).remove());
      }
      host.insertAdjacentHTML('beforeend', `<div class="paper wkl wkr">${html(<div className="wkl-head"><h2>{t}</h2><span className="wkl-pill">{range}</span></div>)}${body}${footHtml}</div>`);
      cur = host.lastElementChild;
    });
    host.querySelectorAll('.paper').forEach((x) => pages.push(x.outerHTML));
  } finally { host.remove(); }
  let n = 0;
  return wklPaginate(pages.join('')).replace(/<span class="wkl-pg num">\d*<\/span>/g, () => `<span class="wkl-pg num">${++n}</span>`);
}

/**
 * Splits pages whose content runs past the footer: the last long table (or list) continues on a new page with
 * its header row and the page heading marked «(تابع)». Pages are then numbered.
 */
export function wklPaginate(src: string): string {
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-30000px;top:0;width:1200px;visibility:hidden';
  host.innerHTML = src;
  document.body.appendChild(host);
  try {
    const bottomOf = (p: Element) => { const top = p.getBoundingClientRect().top; return Math.max(0, ...[...p.children].filter((c) => !c.classList.contains('wkl-foot')).map((c) => c.getBoundingClientRect().bottom - top)); };
    const limit = (p: Element) => ((p.querySelector('.wkl-foot') as HTMLElement | null)?.offsetTop || 736) - 8;
    for (let i = 0; i < host.children.length && i < 200; i++) {
      const p = host.children[i];
      if (!p.classList?.contains('wkl') || p.classList.contains('cover') || bottomOf(p) <= limit(p)) continue;
      const tb = [...p.querySelectorAll('table')].reverse().find((t) => (t.tBodies[0]?.rows.length || 0) > 1);
      const ul = !tb && [...p.querySelectorAll('ul.mr-list, ol.mr-recs')].reverse().find((u) => u.children.length > 1);
      const box = tb || ul;
      if (!box) continue;
      const np = p.cloneNode(false) as Element, hd = p.querySelector('.wkl-head')?.cloneNode(true) as Element | undefined, foot = p.querySelector('.wkl-foot')?.cloneNode(true);
      if (hd) { const h2 = hd.querySelector('h2'); if (h2 && !/\(تابع\)$/.test(h2.textContent || '')) h2.textContent += ' (تابع)'; np.appendChild(hd); }
      const top = box.closest('.paper > *') || box, nb = (tb ? tb.cloneNode(false) : (ul as Element).cloneNode(false)) as Element;
      if (tb) { if (tb.tHead) nb.appendChild(tb.tHead.cloneNode(true)); nb.appendChild(document.createElement('tbody')); }
      np.appendChild(nb);
      // what follows the table moves on with it
      let nx = top.nextElementSibling;
      while (nx && !nx.classList.contains('wkl-foot')) { const n2 = nx.nextElementSibling; np.appendChild(nx); nx = n2; }
      if (foot) np.appendChild(foot);
      p.after(np);
      const rows = tb ? tb.tBodies[0] : (ul as Element), dst = tb ? (nb as HTMLTableElement).tBodies[0] : nb;
      while (bottomOf(p) > limit(p) && rows.children.length > 1) dst.insertBefore(rows.lastElementChild!, dst.firstChild);
    }
    let n = 0;
    host.querySelectorAll('.paper.wkl').forEach((p) => { const g = p.querySelector('.wkl-pg'); n++; if (g) g.textContent = String(n); });
    return host.innerHTML;
  } finally { host.remove(); }
}
