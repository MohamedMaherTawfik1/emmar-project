import { Fragment, type ReactNode } from 'react';
import { H, PaperHead, html, type Any } from './parts';
import { wklPaginate } from './weekly';

/**
 * The other report documents: the activity report of a field account (legacy mineHtml), an AI/analytic report
 * page (legacy airPaper; also published to managers) and the training and SOP report (legacy trrPaper).
 */

/* ---------- تقرير النشاط: what one field account recorded in a period ---------- */
export function mineHtml(a: string, b: string, range: string): string {
  const h = H();
  const inR = (d?: string) => (d || '').slice(0, 10) >= a && (d || '').slice(0, 10) <= b, me = (x: Any) => x.enteredBy === h.ME.id;
  const C: Any[] = h.S.complaints.filter((c: Any) => me(c) && inR(c.datetime)).sort((x: Any, y: Any) => x.datetime.localeCompare(y.datetime));
  const Rv: Any[] = h.S.reviews.filter((r: Any) => me(r) && inR(r.enteredOn || r.date)).sort((x: Any, y: Any) => x.date.localeCompare(y.date));
  const A: Any[] = h.S.audits.filter((x: Any) => x.by === h.ME.id && x.kind !== 'sop' && inR(x.date)).sort((x: Any, y: Any) => x.date.localeCompare(y.date));
  const sla = h.slaStats(C), closed = C.filter((c) => c.status === 'مغلقة').length;
  const avgS = Rv.length ? Math.round(Rv.reduce((s, r) => s + Number(r.stars || 0), 0) / Rv.length * 100) / 100 : null;
  const done = A.filter((x) => x.status === 'مكتملة' && x.pct != null), avgA = done.length ? done.reduce((s, x) => s + x.pct, 0) / done.length : null;
  const hs = [...new Set([...C, ...Rv, ...A].map((x) => x.hotel))].map(h.hName).join('، ') || h.hotels().map((x: Any) => x.name).join('، ');
  return html(
    <div className="paper">
      <PaperHead title="تقرير النشاط" sub={`${h.ME.name || ''} · ${h.roleName(h.ROLE)} · ${hs} · ${range}`} />
      <h2>الملخص</h2>
      <div className="pstats">
        <div><b className="num">{C.length}</b>{`شكوى مسجّلة · ${closed} مغلقة`}</div>
        <div><b className={`num ${sla.v == null ? '' : sla.v >= 90 ? 'ok' : 'bad'}`}>{sla.v == null ? '—' : sla.v + '%'}</b>الحل ضمن SLA</div>
        <div><b className="num">{Rv.length}</b>{`تقييم مُدخل · متوسط ${avgS ?? '—'}`}</div>
        <div><b className="num">{A.length}</b>{`جولة · امتثال ${avgA == null ? '—' : h.fPct(avgA)}`}</div>
      </div>
      <h2>الشكاوى</h2>
      {C.length ? (
        <table>
          <thead><tr><th>التاريخ</th><th>الفندق</th><th className="n">الغرفة</th><th>التصنيف</th><th>الوصف</th><th>الحالة</th></tr></thead>
          <tbody>{C.map((c) => <tr key={c.id}><td className="num">{`${h.fDate(c.datetime)} ${h.fTime(c.datetime)}`}</td><td>{h.hName(c.hotel)}</td><td className="n">{c.room || ''}</td><td>{c.category}</td><td>{(c.description || '').slice(0, 120)}</td><td>{h.cState(c).label}</td></tr>)}</tbody>
        </table>
      ) : <p className="mut">لم تُسجَّل شكاوى في هذه الفترة.</p>}
      <h2>التقييمات</h2>
      {Rv.length ? (
        <table>
          <thead><tr><th>التاريخ</th><th>المنصة</th><th>الفندق</th><th className="n">الدرجة</th><th className="n">النجوم</th><th>الملاحظة</th></tr></thead>
          <tbody>{Rv.map((r) => <tr key={r.id}><td className="num">{h.fDate(r.date)}</td><td>{r.platform}</td><td>{h.hName(r.hotel)}</td><td className="n">{h.scoreTxt(r)}</td><td className="n">{String(r.stars ?? '')}</td><td>{(r.note || '').slice(0, 120)}</td></tr>)}</tbody>
        </table>
      ) : <p className="mut">لم تُدخل تقييمات في هذه الفترة.</p>}
      <h2>الجولات الميدانية</h2>
      {A.length ? <>
        <table>
          <thead><tr><th>التاريخ</th><th>الفندق</th><th>الجولة</th><th className="n">الامتثال</th><th className="n">غير مطابق</th><th>الحالة</th></tr></thead>
          <tbody>{A.map((x) => <tr key={x.id}><td className="num">{h.fDate(x.date)}</td><td>{h.hName(x.hotel)}</td><td>{x.title + (x.room ? ' · غرفة ' + x.room : '')}</td><td className="n">{h.fPct(x.pct)}</td><td className="n">{x.fail || 0}</td><td>{x.status === 'مكتملة' ? 'مكتملة' : 'جارية'}</td></tr>)}</tbody>
        </table>
        <p className="mut" style={{ fontSize: 12 }}>تقرير كل جولة بالصور يُنزَّل من صفحة الجولات الميدانية.</p>
      </> : <p className="mut">لا توجد جولات في هذه الفترة.</p>}
      <div className="pfoot"><span>{`أُعدّ بواسطة ${h.ME.name || ''} · ${h.fDateY(h.today())}`}</span><span className="num">صفحة 1 من 1</span></div>
    </div>,
  );
}

/* ---------- an analytic report (AI reports builder; published reports) ---------- */
export function airPaper(M: Any): string {
  const h = H();
  const num = (c: Any) => typeof c === 'number' || /^[\d.%▲▼=—-]+$/.test(String(c));
  return html(
    <div className="paper air-p">
      <PaperHead title={M.title} sub={`${M.scope} · من ${h.fDateY(M.from)} إلى ${h.fDateY(M.to)}`} />
      {M.kpis.length ? <div className="pstats">{M.kpis.map(([v, l]: [Any, string], i: number) => <div key={i}><b>{String(v)}</b>{l}</div>)}</div> : null}
      {M.ai ? <>
        <h2>الملخص التنفيذي</h2><p>{M.ai.summary}</p>
        {M.ai.findings.length ? <ul>{M.ai.findings.map((x: string, i: number) => <li key={i}>{`• ${x}`}</li>)}</ul> : null}
        {M.ai.recommendations.length ? <>
          <h3>التوصيات</h3>
          <table><tbody>
            <tr><th>التوصية</th><th>الفندق</th><th>الإدارة</th><th>الأولوية</th><th>المدة</th></tr>
            {M.ai.recommendations.map((r: Any, i: number) => <tr key={i}><td>{r.title}</td><td>{r.hotel}</td><td>{r.dept}</td><td>{r.priority}</td><td className="n">{`${r.days} يوم`}</td></tr>)}
          </tbody></table>
        </> : null}
      </> : null}
      {M.sec.length ? M.sec.map((s: Any, i: number) => (
        <Fragment key={i}>
          <h2>{s.h}</h2>
          <table><tbody>
            <tr>{s.head.map((x: string, j: number) => <th key={j}>{x}</th>)}</tr>
            {s.rows.map((r: Any[], j: number) => <tr key={j}>{r.map((c, k) => <td key={k} className={num(c) ? 'n' : undefined}>{String(c ?? '')}</td>)}</tr>)}
          </tbody></table>
        </Fragment>
      )) : <p className="mut">لا توجد بيانات في هذه الفترة.</p>}
      <p className="mut" style={{ fontSize: 11, marginTop: 14 }}>
        {`مصدر البيانات: ${M.src}. الفترة ${M.from} → ${M.to}. أُصدر ${h.fDateY(M.at.slice(0, 10))} ${M.at.slice(11, 16)}. الأرقام محسوبة من السجلات مباشرة${M.ai ? '، والملخص والتوصيات من الذكاء الاصطناعي للاسترشاد' : ''}.`}
      </p>
    </div>,
  );
}

/* ---------- تقرير التدريب وإجراءات التشغيل (one month) ---------- */
export function trrPaper(): string {
  const h = H();
  const TRR = h.TRR, m = TRR.m, hOk = (x: Any) => !TRR.hotel || x.hotel === TRR.hotel, pm = h.shiftMonth(m, -1);
  const T: Any[] = h.S.trainings.filter((t: Any) => h.inM(t.date, m) && hOk(t)), Tp: Any[] = h.S.trainings.filter((t: Any) => h.inM(t.date, pm) && hOk(t));
  const P: Any[] = (h.S.trplan || []).filter((x: Any) => h.inM(x.date, m) && hOk(x)), A: Any[] = h.sopAudits().filter((a: Any) => h.inM(a.date, m) && hOk(a));
  const att = (l: Any[]) => l.reduce((a, t) => a + ((t.people || []).length || Number(t.attendees) || 0), 0), hrs = (l: Any[]) => Math.round(l.reduce((a, t) => a + (Number(t.duration) || 0), 0) / 6) / 10;
  const engOf = (l: Any[]) => { const e = l.flatMap((t) => (t.people || []).map((p: Any) => Number(p.e)).filter((v: number) => v > 0)); return e.length ? Math.round(e.reduce((a: number, b: number) => a + b, 0) / e.length / 5 * 100) : null; };
  const pDone = P.filter(h.tpIsDone).length, pDue = P.filter((x) => x.status !== 'ملغاة').length, sop = h.sopPct(A);
  const fmtP = (v: number | null) => (v == null ? '—' : v + '%');
  const col = (v: number | null) => (v == null ? '#6B7686' : v >= h.SOP_TARGET ? '#1E8150' : v >= h.SOP_REDO ? '#B8650F' : '#B53A31');
  const multiH = h.hotels().length > 1 && !TRR.hotel;
  const tile = (v: ReactNode, l: string, sub: ReactNode, c?: string) => <div className="mr-tile" key={l}><b className="num" style={c ? { color: c } : undefined}>{v}</b><span>{l}</span>{sub ? <small>{sub}</small> : null}</div>;
  const depts: string[] = [...new Set([...T.map((t) => t.dept), ...P.map((x) => x.dept), ...A.map((a) => a.dept)].filter(Boolean))] as string[];
  const roles = [...new Set(A.map((a) => a.role || a.title).filter(Boolean))].map((rl) => { const l = A.filter((a) => (a.role || a.title) === rl); return { rl, n: l.length, v: h.sopPct(l) }; }).sort((a, b) => (a.v ?? 101) - (b.v ?? 101));
  const ppl: Any[] = h.trnPeople().filter((x: Any) => !TRR.hotel || x.hotel === TRR.hotel);
  const newDone = ppl.filter((x) => x.path.length && x.pathDone === x.path.length).length, newIn = ppl.filter((x) => x.pathDone && x.pathDone < x.path.length).length;
  const dps = h.trnDPaths().map((dp: Any) => {
    const g = Object.entries((h.trnCfg().prog || {})[dp.id] || {}).filter(([, v]: Any) => !TRR.hotel || v.hotel === TRR.hotel);
    const pr = g.map(([k]) => { const st = h.trnStages(dp.id, k, ppl.find((x) => x.key === k)?.rec); return st.length ? st.filter((s: Any) => s.done).length / st.length : 0; });
    return { dp, n: g.length, avg: pr.length ? Math.round(pr.reduce((a: number, b: number) => a + b, 0) / pr.length * 100) : null, done: pr.filter((v: number) => v >= 1).length };
  });
  const top = ppl.map((x) => ({ x, pts: x.rec.filter((r: Any) => h.inM(r.t.date, m)).reduce((a: number, r: Any) => a + h.trnPts(r.p), 0) })).filter((y) => y.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 5);
  const dv = (a: number, b: number) => (a === b ? '' : <small style={{ color: a > b ? '#1E8150' : '#B53A31' }}>{`${a > b ? '▲' : '▼'} ${Math.abs(a - b)} عن ${h.monthName(pm)}`}</small>);
  const sub = `${h.monthName(m)}${TRR.hotel ? ' · ' + h.hName(TRR.hotel) : ' · كل الفنادق'}`;
  const pages: ReactNode[] = [];
  const page = (body: ReactNode, cls = '') => {
    const pg = pages.length + 1;
    pages.push(<div className={`paper wkl ${cls}`} key={pg}>{body}<div className="wkl-foot"><span className="wkl-pg num">{pg}</span><span className="mr-ft">{`${h.appName()} · ${h.brandName()} · ${sub}`}</span></div></div>);
  };
  const head = (t: string) => <div className="wkl-head"><h2>{t}</h2><span className="wkl-pill">{sub}</span></div>;
  const Tb = ({ mini, head: hd, children }: { mini?: boolean; head: ReactNode; children: ReactNode }) => <table className={`wkl-tbl mr-tbl${mini ? ' mr-mini' : ''}`}><thead><tr>{hd}</tr></thead><tbody>{children}</tbody></table>;

  page(<>
    <img className="wkl-logo" src={h.repLogo()} alt="" />
    <div className="wkl-cover">
      <div className="wkl-bldg" dangerouslySetInnerHTML={{ __html: h.BLDG_SVG }} />
      <h1>تقرير التدريب وإجراءات التشغيل</h1><p className="mr-month">{sub}</p>
      <p className="wkl-by">{`أعدّه: ${h.ME.name || ''}`}</p><p className="wkl-by">{h.fDateY(h.today())}</p>
    </div>
  </>, 'cover');

  const e0 = engOf(T);
  page(<>{head('ملخص الشهر')}
    <div className="mr-tiles">
      {tile(T.length, 'جلسة تدريب', dv(T.length, Tp.length))}
      {tile(att(T), 'حضور', `${hrs(T)} ساعة تدريب`)}
      {tile(fmtP(e0), 'متوسط التفاعل', '', e0 == null ? '' : e0 >= 70 ? '#1E8150' : '#B8650F')}
      {tile(pDue ? `${pDone}/${pDue}` : '—', 'تنفيذ جدول التدريب', pDue ? `${Math.round(pDone / pDue * 100)}% من المجدول` : 'لا يوجد جدول', pDue && pDone < pDue && m < h.today().slice(0, 7) ? '#B53A31' : '')}
      {tile(fmtP(sop), 'الالتزام بالـSOP', `الهدف ${h.SOP_TARGET}% · ${A.length} تدقيق`, sop == null ? '' : sop >= h.SOP_TARGET ? '#1E8150' : '#B53A31')}
    </div>
  </>);
  page(<>{head('حسب القسم')}
    {depts.length ? (
      <Tb head={<><th>القسم</th><th>الجلسات</th><th>الحضور</th><th>الساعات</th><th>التفاعل</th><th>الجدول (منفذ/مجدول)</th><th>الالتزام بالـSOP</th></>}>
        {depts.map((d) => {
          const t = T.filter((x) => x.dept === d), p = P.filter((x) => x.dept === d && x.status !== 'ملغاة'), a = A.filter((x) => x.dept === d);
          return <tr key={d}><td className="tx"><b>{d}</b></td><td className="num">{t.length}</td><td className="num">{att(t)}</td><td className="num">{hrs(t)}</td><td className="num">{fmtP(engOf(t))}</td><td className="num">{p.length ? `${p.filter(h.tpIsDone).length}/${p.length}` : '—'}</td><td className="num">{fmtP(h.sopPct(a))}</td></tr>;
        })}
      </Tb>
    ) : <p className="note">لا توجد بيانات تدريب أو تدقيق في هذا الشهر.</p>}
  </>);
  const tcol = (c: string) => (c === 'ok' ? '#1E8150' : c === 'bad' ? '#B53A31' : c === 'warn' ? '#B8650F' : '#6B7686');
  page(<>{head('جدول التدريب الشهري')}
    {P.length ? (
      <Tb head={<><th>التاريخ</th><th>الموضوع</th><th>القسم</th><th>المدرب</th><th>الحالة</th></>}>
        {P.slice().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).map((x) => { const [c, l] = h.tpState(x); return (
          <tr key={x.id}><td className="num">{h.fDate(x.date) + (x.time ? ' · ' + x.time : '')}</td><td className="tx">{x.topic || ''}</td><td>{x.dept || ''}</td><td>{x.trainer || ''}</td><td><b style={{ color: tcol(c) }}>{l}</b></td></tr>
        ); })}
      </Tb>
    ) : <p className="note">لم يُجدول تدريب في هذا الشهر.</p>}
  </>);
  page(<>{head('الالتزام بإجراءات التشغيل لكل وظيفة')}
    {roles.length ? (
      <Tb head={<><th>الإجراء · الوظيفة</th><th>التدقيقات</th><th>الالتزام</th></>}>
        {roles.map((r) => <tr key={r.rl}><td className="tx">{r.rl}</td><td className="num">{r.n}</td><td className="num"><b style={{ color: col(r.v) }}>{fmtP(r.v)}</b></td></tr>)}
      </Tb>
    ) : <p className="note">لا توجد تدقيقات SOP مكتملة في هذا الشهر.</p>}
  </>);
  page(<>{head('مسارات الموظفين والأكثر تفاعلاً')}
    <Tb head={<><th>المسار</th><th>الموظفون</th><th>أكملوا المسار</th><th>متوسط التقدم</th></>}>
      <tr><td className="tx"><b>مسار الموظف الجديد</b></td><td className="num">{newDone + newIn}</td><td className="num">{newDone}</td><td className="num">—</td></tr>
      {dps.map((x: Any) => <tr key={x.dp.id}><td className="tx">{x.dp.t}{x.dp.dept ? <><br /><small>{x.dp.dept}</small></> : null}</td><td className="num">{x.n}</td><td className="num">{x.done}</td><td className="num">{fmtP(x.avg)}</td></tr>)}
    </Tb>
    {top.length ? <>
      <h3 className="wkl-h3">الأكثر تفاعلاً هذا الشهر</h3>
      <Tb head={<><th>الموظف</th><th>القسم</th><th>النقاط</th></>}>
        {top.map((y) => <tr key={y.x.key}><td className="tx">{y.x.name}</td><td>{`${y.x.dept || ''} · ${h.hName(y.x.hotel)}`}</td><td className="num">{Math.round(y.pts)}</td></tr>)}
      </Tb>
    </> : null}
  </>);

  // detail: every session, SOP application per procedure and job with retraining, department SOP reports, the new employee path per employee
  page(<>{head('سجل جلسات التدريب')}
    {T.length ? (
      <Tb mini head={<><th>التاريخ</th><th>الدورة / SOP</th><th>القسم</th>{multiH ? <th>الفندق</th> : null}<th>المدرب</th><th>الطريقة</th><th>المدة</th><th>الحضور</th><th>التفاعل</th><th>اتفاقية التدريب</th></>}>
        {T.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map((t) => (
          <tr key={t.id}>
            <td className="num">{h.fDate(t.date)}</td><td className="tx">{t.sop || ''}</td><td>{t.dept || ''}</td>{multiH ? <td>{h.hName(t.hotel)}</td> : null}
            <td>{t.trainer || ''}</td><td>{t.method || ''}</td><td className="num">{String(t.duration || '')}</td><td className="num">{att([t])}</td><td className="num">{fmtP(engOf([t]))}</td>
            <td>{Object.keys(t.agreement || {}).length ? '✓' : '—'}</td>
          </tr>
        ))}
      </Tb>
    ) : <p className="note">لا توجد جلسات في هذا الشهر.</p>}
  </>);
  const G: Record<string, Any[]> = {};
  A.forEach((a) => { const key = `${a.checklistId}|${a.role || ''}|${a.hotel}`; (G[key] = G[key] || []).push(a); });
  const groups = Object.values(G);
  page(<>{head('تطبيق الـSOP لكل إجراء ووظيفة')}
    {groups.length ? <>
      <Tb mini head={<><th>الإجراء (SOP)</th><th>الوظيفة</th>{multiH ? <th>الفندق</th> : null}<th>التدقيقات</th><th>آخر نتيجة</th><th>بنود غير مطبّقة</th><th>إعادة التدريب</th></>}>
        {groups.map((l, i) => {
          l.sort((a, b) => String(b.date).localeCompare(String(a.date)));
          const a = l[0], rt = (h.S.trplan || []).find((x: Any) => l.some((y) => y.id === x.auditId));
          return (
            <tr key={i}>
              <td className="tx">{String(a.title || '').split(' · ')[0]}</td><td>{a.role || '—'}</td>{multiH ? <td>{h.hName(a.hotel)}</td> : null}
              <td className="num">{l.length}</td><td className="num"><b style={{ color: col(a.pct) }}>{fmtP(a.pct)}</b></td><td className="num">{Number(a.fail) || 0}</td>
              <td>{rt ? `${rt.status} · ${h.fDate(rt.date)}` : a.pct != null && a.pct < h.SOP_TARGET ? <b style={{ color: '#B53A31' }}>لم تُجدول</b> : '—'}</td>
            </tr>
          );
        })}
      </Tb>
      <p className="mr-qr">{`الهدف ${h.SOP_TARGET}%، وأقل من ${h.SOP_REDO}% يُعاد تدقيقه بعد 7 أيام.`}</p>
    </> : <p className="note">لا توجد تدقيقات SOP في هذا الشهر.</p>}
  </>);
  const RP: Any[] = (h.S.trreports || []).filter((r: Any) => h.inM(r.date, m) && hOk(r));
  const miss = h.DEPTS.filter((d: string) => !RP.some((r) => r.dept === d));
  page(<>{head('تقارير تدريب SOP من الأقسام')}
    {RP.length ? (
      <Tb mini head={<><th>التاريخ</th><th>القسم</th>{multiH ? <th>الفندق</th> : null}<th>التدريبات</th><th>المدرب</th><th>أعدّه</th></>}>
        {RP.map((r) => <tr key={r.id}><td className="num">{h.fDate(r.date)}</td><td>{r.dept}</td>{multiH ? <td>{h.hName(r.hotel)}</td> : null}<td className="tx">{(r.items || []).map((x: Any) => x.title).join(' · ')}</td><td>{r.items?.[0]?.trainer || ''}</td><td>{r.byName || ''}</td></tr>)}
      </Tb>
    ) : <p className="note">لم تصل تقارير من الأقسام هذا الشهر.</p>}
    {miss.length ? <p className="mr-qr"><b>أقسام لم ترفع تقريرها:</b>{` ${miss.join('، ')}`}</p> : null}
  </>);
  const NP = h.trnPath();
  const np = ppl.filter((x) => x.pathDone || h.trnProg('new', x.key).st).sort((a, b) => a.pathDone - b.pathDone);
  page(<>{head('مسار الموظف الجديد لكل موظف')}
    {np.length ? (
      <Tb mini head={<><th>الموظف</th><th>القسم</th>{NP.map((p: Any, i: number) => <th key={i}>{`${h.pad(i + 1)} ${p.t}`}</th>)}<th>التقدم</th></>}>
        {np.map((x) => (
          <tr key={x.key}>
            <td className="tx">{x.name}</td><td>{x.dept || ''}</td>
            {x.path.map((st: Any, i: number) => <td key={i}>{st.done ? <><b style={{ color: '#1E8150' }}>✓</b> <small>{h.fDate(st.date)}</small></> : '—'}{st.note ? <><br /><small>{st.note.slice(0, 50)}</small></> : null}</td>)}
            <td className="num">{`${x.pathDone}/${x.path.length}`}</td>
          </tr>
        ))}
      </Tb>
    ) : <p className="note">لا يوجد موظفون في المسار.</p>}
  </>);
  return wklPaginate(html(<>{pages}</>));
}
