import { useState } from 'react';
import { hqi, useLegacyTick, type Review } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { Mix } from '../components/Mix';
import { Kudos, PlatformWeek, RatingGoals, Sentiment } from '../components/ReviewCards';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * التقييمات — replaces legacy V.reviews. Filters stay in legacy `F.r`, the week of the platform card in `PFW`,
 * the select-and-delete mode in `RVSEL`, and the shown rows in `RVX` (the Excel export reads them).
 * The platform week, goals/impact, sentiment and staff-kudos cards are in components/ReviewCards.tsx.
 */
export function ReviewsView() {
  useLegacyTick();
  const h = hqi();
  const f = h.F.r;
  const set = (k: 'hotel' | 'pf' | 'rep' | 'wk', v: string) => {
    h.F.r = { ...h.F.r, [k]: v };
    if (h.F.r.wk) h.setPFW(h.F.r.wk);
    h.updateView();
  };
  return gloss(
    <>
      <PageHeader title="التقييمات" sub="رصد تقييمات المنصات ومتابعة الرد عليها">
        <Act className="btn" act="rd-open" icon="today" label="التقرير اليومي" />
        <Act className="btn pri" act="ai-rev" icon="focus" label="إدخال بالذكاء الاصطناعي" />
        <Act className="btn" act="add-r" icon="plus" label="تقييم يدوي" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={f.hotel} onChange={(e) => set('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">المنصة
            <select value={f.pf} onChange={(e) => set('pf', e.target.value)}>
              <option value="">كل المنصات</option>
              {h.PLATFORMS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="fld">التواصل
            <select value={f.rep} onChange={(e) => set('rep', e.target.value)}>
              {[['', 'الكل'], ['no', 'سيئة بلا تواصل'], ['yes', 'تم التواصل']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="fld">الأسبوع
            <select value={f.wk} onChange={(e) => set('wk', e.target.value)}>
              <option value="">كل الفترات</option>
              {h.rvWeeks().map((w, i) => <option key={w} value={w}>{h.wkLabel(w, i)}</option>)}
            </select>
          </label>
          {h.can('reports') || h.can('reviews') ? <Act className="btn gold" act="rw-open" icon="report" label="تقرير الأسبوع" style="align-self:end" /> : null}
        </div>
      </section>
      {h.loaded ? <Body /> : <div id="body"><div className="card empty">جارٍ تحميل البيانات…</div></div>}
    </>,
  );
}

function Body() {
  const h = hqi();
  const F = h.F;
  // clicking a platform in the goals filters the reviews log to that platform (and hotel)
  const onGoals = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.rg-pf');
    if (!b) return;
    const pf = b.dataset.rgpf || '', same = F.r.pf === pf;
    F.r = { ...F.r, pf: same ? '' : pf, hotel: same ? F.r.hotel : b.dataset.rgh || '' };
    h.updateView();
    if (!same) document.querySelector('#body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return gloss(
    <>
      <div id="alerts"><Alerts /></div>
      <section className="card" id="pfw"><PlatformWeek /></section>
      {h.ROLE === 'quality' ? <section className="card" id="rgoals" onClick={onGoals}><RatingGoals /></section> : null}
      <div className="grid2">
        <section className="card" id="sent"><Sentiment /></section>
        <section className="card" id="kudos"><Kudos /></section>
      </div>
      <div id="body"><Log /></div>
    </>,
  );
}

/* ---------- this week's bad reviews and items repeated in bad reviews this month ---------- */
function Alerts() {
  const h = hqi();
  const F = h.F;
  const curM = h.today().slice(0, 7);
  const bi = h.badImpactAlerts();
  const biN = bi.reduce((a, x) => a + x.n, 0);
  const biTop: Record<string, number> = {};
  bi.forEach((x) => { biTop[x.S] = (biTop[x.S] || 0) + x.top; });
  const multi = h.hotels().length > 1 && !F.r.hotel;
  const cm = h.repeatAlerts().filter((a) => a.month === curM).sort((a, b) => b.list.length - a.list.length);
  return gloss(
    <>
      {bi.length ? (
        <div className="alert warn">
          <Icon name="alert" />
          <div style={{ flex: 1 }}>
            <b>
              <Mix parts={[
                <span className="num">{biN}</span>,
                ` ${biN === 1 ? 'تقييم سيئ' : 'تقييمات سيئة'} خلال 7 أيام، ${biN === 1 ? 'تعويضه' : 'تعويضها'}: `,
                ...Object.entries(biTop).flatMap(([S, t], i) => [i ? ' و' : '', <span className="num">{t}</span>, ` تقييم ${S}/${S}`]),
              ]} />
            </b>
            <details className="bi-det">
              <summary>عرض التفاصيل</summary>
              <div className="tbl-wrap">
                <table className="sla-t">
                  <thead><tr><th>اليوم</th><th>المنصة</th><th>التقييم</th><th>لتعويضه</th></tr></thead>
                  <tbody>
                    {bi.map((x, i) => (
                      <tr key={i}>
                        <td className="num">{h.fDate(x.d)}</td>
                        <td>{x.pf + (multi ? ` · ${h.hName(x.hotel)}` : '')}</td>
                        <td className="num"><span className="bad-t">{`${x.v}/${x.S}`}</span>{x.n > 1 ? ` ×${x.n}` : null}</td>
                        <td><Mix parts={[<span className="num">{x.top}</span>, ` تقييم ${x.S}/${x.S}`, x.typ ? ' أو ' : '', x.typ ? <span className="num">{x.typ}</span> : null, x.typ ? ` بدرجة ${x.typS}` : '']} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </div>
      ) : null}
      {cm.length ? (
        <div className="alert bad">
          <Icon name="alert" />
          <div style={{ flex: 1 }}>
            <details className="rep-det">
              <summary>
                <b>
                  <Mix parts={[
                    `بنود تكررت في التقييمات السلبية ${h.monthName(curM)}${F.r.hotel ? ' · ' + h.hName(F.r.hotel) : ''}: `,
                    ...cm.slice(0, 3).flatMap((a, i) => [i ? '، ' : '', `«${a.item}» `, <span className="num">{a.list.length}</span>, ' مرات']),
                  ]} />
                </b>
                <span className="rep-hint">اضغط لعرض التقييمات</span>
              </summary>
              {cm.map((a) => (
                <div className="rep-item" key={a.item}>
                  <b><Mix parts={[`«${a.item}» · `, <span className="num">{a.list.length}</span>, ' مرات']} /></b>
                  <div className="tbl-wrap">
                    <table className="sla-t">
                      <thead><tr><th>التاريخ</th><th>المنصة</th><th>الفندق</th><th>التقييم</th><th>الملاحظة</th></tr></thead>
                      <tbody>
                        {a.list.slice().sort((x, y) => (y.date || '').localeCompare(x.date || '')).map((r) => (
                          <tr key={r.id}>
                            <td className="num">{h.fDate(r.date || '')}</td>
                            <td>{r.platform || ''}</td>
                            <td>{h.hName(r.hotel)}</td>
                            <td className="num">{h.scoreTxt(r as never)}</td>
                            <td>{(r.note || '').slice(0, 140)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </details>
            يُنصح بفتح إجراء تصحيحي ومراجعة التزام الفريق بإجراء التشغيل المعني.
          </div>
        </div>
      ) : null}
    </>,
  );
}

/* ---------- the reviews log ---------- */
function Log() {
  const h = hqi();
  const f = h.F.r;
  const [, bump] = useState(0);
  const wr = f.wk ? h.wkRange(f.wk) : null;
  const done = (r: Review) => !!(r.replied || r.contacted);
  const rows = h.S.reviews.filter((r) => (!f.hotel || r.hotel === f.hotel) && (!f.pf || r.platform === f.pf)
    && (!wr || ((r.date || '') >= wr.from && (r.date || '') <= wr.to))
    && (!f.rep || (f.rep === 'yes' ? done(r) : h.isNeg(r) && !r.replied && !r.contacted)))
    .sort((a, b) => (Number(!!a.replied) - Number(!!b.replied)) || String(b.date).localeCompare(String(a.date)));
  h.RVX.rows = rows;
  const mgr = h.ROLE === 'admin' || h.ROLE === 'quality';
  const SEL = h.RVSEL;
  [...SEL.ids].forEach((id) => { if (!rows.some((r) => r.id === id)) SEL.ids.delete(id); });

  const head = (
    <h2>
      <Icon name="reviews" />سجل التقييمات<span className="meta num">{`${rows.length} تقييم`}</span>
      <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 6 }}>
        {mgr && rows.length ? <Act className={`btn sm${SEL.on ? ' pri' : ''}`} act="rv-selmode" icon={SEL.on ? 'x' : 'check'} label={SEL.on ? 'إنهاء التحديد' : 'تحديد وحذف'} /> : null}
        {rows.length ? <Act className="btn sm" act="rv-xlsx" icon="download" label="تنزيل Excel" /> : null}
      </span>
    </h2>
  );

  // select-and-delete: a plain table of the filtered reviews with a tick per row
  if (SEL.on && mgr) {
    const n = SEL.ids.size;
    const tick = (ids: string[], on: boolean) => { ids.forEach((id) => (on ? SEL.ids.add(id) : SEL.ids.delete(id))); bump((x) => x + 1); };
    return gloss(
      <section className="card">
        {head}
        <div className="rv-selbar">
          <label className="pchk">
            <input type="checkbox" id="rvAll" checked={!!n && n === rows.length} onChange={(e) => tick(rows.map((r) => r.id), e.target.checked)} />
            <span>تحديد الكل (<span className="num">{rows.length}</span>)</span>
          </label>
          <Act className="btn sm danger" act="rv-delsel" icon="trash" label="" labelHtml={`حذف المحدد (<span class="num">${n}</span>)`} disabled={!n} />
          <span className="note">استخدمي الفلاتر فوق (الفندق، المنصة، الأسبوع) لتضييق القائمة.</span>
        </div>
        <div className="tbl-wrap rv-selw">
          <table className="sla-t">
            <thead><tr><th /><th>التاريخ</th><th>المنصة</th><th>الفندق</th><th>التقييم</th><th>الملاحظة</th><th>المصدر</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={SEL.ids.has(r.id) ? 'rv-on' : ''}>
                  <td><input type="checkbox" data-rvsel={r.id} checked={SEL.ids.has(r.id)} onChange={(e) => tick([r.id], e.target.checked)} /></td>
                  <td className="num">{h.fDate(r.date || '')}</td>
                  <td>{r.platform || ''}</td>
                  <td>{h.hName(r.hotel)}</td>
                  <td className="num"><b className={h.isNeg(r) ? 'bad-t' : ''}>{h.scoreTxt(r as never)}</b></td>
                  <td>{(r.note || '').slice(0, 90)}</td>
                  <td><small>{r.source === 'auto' ? 'تلقائي' : r.source === 'ai' ? 'ذكاء اصطناعي' : 'يدوي'}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>,
    );
  }

  const items: LdItem[] = rows.map((r) => {
    const neg = h.isNeg(r), ok = done(r), n = Number(r.stars);
    return {
      id: r.id,
      late: neg && !ok,
      lead: <span className={`ld-stars num ${neg ? 'bad' : 'ok'}`}>{`${n}★`}</span>,
      title: (r.note || '').slice(0, 90),
      sub: `${r.platform} · ${h.hName(r.hotel)} · ${h.fDate(r.date || '')}`,
      badge: neg ? (ok ? ['ok', 'تم التواصل'] : ['bad', 'بلا تواصل']) : undefined,
      search: `${r.note} ${r.platform} ${r.item} ${h.hName(r.hotel)} ${r.bookingNo || ''} ${r.guest || ''} ${r.room || ''}`,
      detail: () => (
        <>
          <div className="ld-head">
            <span className="ld-big"><bdi>{r.platform}</bdi></span>
            <span className="stars" aria-label={`${r.stars} من 5`}>{'★'.repeat(n)}<span>{'★'.repeat(5 - n)}</span></span>
            <b className="num">{h.scoreTxt(r as never)}</b>
          </div>
          <p className="ld-text">{`«${r.note || ''}»`}</p>
          {(r as { enteredByName?: string }).enteredByName
            ? <small className="note" style={{ display: 'block', marginTop: 4 }}>{`أدخلها: ${(r as { enteredByName?: string }).enteredByName}`}</small> : null}
          <div className="ud-rows">
            <KvRow k="الفندق">{h.hName(r.hotel)}</KvRow>
            <KvRow k="التاريخ">{h.fDateY(r.date || '')}</KvRow>
            <KvRow k="الموضوع">{r.item || ''}</KvRow>
            {r.bookingNo ? <KvRow k="رقم الحجز"><span className="num" dir="ltr">{r.bookingNo}</span>{' '}<Act className="btn sm ghost" act="bk-file" icon="list" label="ملف الحجز" data={{ no: r.bookingNo }} /></KvRow> : null}
            {r.guest ? <KvRow k="صاحب الحجز">{r.guest}</KvRow> : null}
            {r.room ? <KvRow k="الغرفة"><span className="num">{r.room}</span></KvRow> : null}
            {neg ? <>
              <KvRow k="تم التواصل">{ok ? <span className="pill ok">نعم</span> : <span className="pill bad">لا</span>}</KvRow>
              <KvRow k="المسؤول عن التواصل">{r.responder || '—'}</KvRow>
              <KvRow k="نتيجة المتابعة">{h.fuTxt(r)}</KvRow>
              {r.fuNote ? <KvRow k="ملاحظة المتابعة">{r.fuNote}</KvRow> : null}
              {(r.fuPhotos || []).length ? (
                <KvRow k="صورة رد النزيل">
                  <span className="thumbs">
                    {(r.fuPhotos || []).map((id) => (
                      <button type="button" className="thumb" data-act="ph-view" data-pid={id} key={id}><img src={h.photoSrc(id)} alt="رد النزيل" /></button>
                    ))}
                  </span>
                </KvRow>
              ) : null}
            </> : null}
          </div>
          <div className="mfoot ld-acts">
            {neg && !ok ? <Act className="btn sm pri" act="reply-r" id={r.id} icon="reply" label="تم التواصل" /> : null}
            <Act className="btn sm" act="edit-r" id={r.id} icon="edit" label="تعديل" />
            {mgr ? <Act className="btn sm danger" act="rec-del" id={r.id} icon="trash" label="حذف" data={{ col: 'reviews' }} style="margin-inline-start:auto" /> : null}
          </div>
        </>
      ),
    };
  });
  return gloss(
    <section className="card">
      {head}
      <ListDetail listKey="rev" items={items} empty="لا توجد تقييمات مطابقة." limit={5} />
    </section>,
  );
}
