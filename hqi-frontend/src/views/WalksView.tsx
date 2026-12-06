import { hqi, useLegacyTick, type Walk, type WalkItem } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * جولات الملاحظات — replaces legacy V.walks (paintWalkList, paintWalk, paintWalkAn).
 * Page state stays in legacy `W` (other pages open a walk by setting W.id). Forms, closing, sending, PDF and
 * PowerPoint run through the legacy actions.
 */
export function WalksView() {
  useLegacyTick();
  const h = hqi();
  const W = h.W;
  const walk = W.id ? h.walkOf(W.id) : undefined;
  if (W.id && !walk && h.loaded) W.id = null;
  if (W.id) return gloss(<WalkDetail walk={walk} />);
  return gloss(<WalkHome />);
}

const go = (change: () => void) => {
  change();
  hqi().fullRender();
};

/* ---------- list + analysis tabs ---------- */
function WalkHome() {
  const h = hqi();
  const W = h.W;
  const tab = (t: 'list' | 'an', icon: string, label: string) => (
    <button type="button" aria-pressed={W.tab === t} onClick={() => W.tab !== t && go(() => { W.tab = t; })}>
      <Icon name={icon} />{label}
    </button>
  );
  return gloss(
    <>
      <PageHeader title="جولات الملاحظات">
        {h.canWalk() ? <Act className="btn pri" act="walk-new" icon="plus" label="جولة جديدة" /> : null}
      </PageHeader>
      <div className="seg wk-tabs" role="tablist">
        {tab('list', 'list', 'الجولات')}
        {tab('an', 'chart', 'التحليل والتكرار')}
      </div>
      {!h.loaded ? <div className="card empty">جارٍ تحميل البيانات…</div> : W.tab === 'an' ? <WalkAnalysis /> : <WalkList />}
    </>
  );
}

function WalkList() {
  const h = hqi();
  const canWalk = h.canWalk();
  const walks = (h.S.walks || [])
    .filter((w) => !h.ownRounds() || w.by === h.ME.id)
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

  if (!walks.length) {
    return gloss(
      <section className="card">
        <div className="empty">
          لا توجد جولات بعد.{canWalk ? ' اضغط «جولة جديدة»، ثم سجّل كل ملاحظة بصورتها ومكانها والقسم المسؤول.' : ''}
        </div>
      </section>
    );
  }
  return gloss(
    <div className="wk-cards">
      {walks.map((w) => {
        const st = h.walkStats(h.walkItems(w.id));
        const complete = st.total > 0 && st.closed === st.total;
        return gloss(
          // opening a walk is the legacy «walk-open» action: it also clears the walk's filters
          <div className="card wk-card" role="button" tabIndex={0} data-act="walk-open" data-id={w.id} key={w.id}>
            <div className="wk-card-h">
              <b>{w.title || 'جولة'}</b>
              <span className="wk-card-r">
                <span className={`pill ${complete ? 'ok' : 'warn'}`}>{complete ? 'مكتملة' : 'جارية'}</span>
                {canWalk ? <Act className="wk-del" act="walk-del" id={w.id} icon="trash" label="" title="حذف الجولة" ariaLabel="حذف الجولة" /> : null}
              </span>
            </div>
            {/* one text run, as in the original: the English translator works per text run */}
            <small>{`${h.hName(w.hotel)} · ${w.date ? h.fDateY(w.date) : ''}${w.byName ? ' · ' + w.byName : ''}`}</small>
            <div className="wk-nums">
              <span><b className="num">{st.total}</b> ملاحظة</span>
              <span className="ok"><b className="num">{st.closed}</b> مغلقة</span>
              {st.review ? <span className="warn"><b className="num">{st.review}</b> بانتظار التحقق</span> : null}
              {st.progress ? <span><b className="num">{st.progress}</b> جاري</span> : null}
              {st.late ? <span className="bad"><b className="num">{st.late}</b> متأخرة</span> : null}
            </div>
            <div className="rg-bar"><i style={{ width: `${st.pct}%` }} /></div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- one walk ---------- */
function WalkDetail({ walk: w }: { walk?: Walk }) {
  const h = hqi();
  const W = h.W;
  const canWalk = h.canWalk();
  const sub = `${h.hName(w?.hotel)} · ${w?.date ? h.fDateY(w.date) : ''}${w?.byName ? ' · ' + w.byName : ''}`;

  const header = (
    <>
      <div className="wk-back">
        <button type="button" className="btn sm ghost" onClick={() => go(() => { W.id = null; })}>
          <Icon name="back" />كل الجولات
        </button>
      </div>
      <PageHeader title={w?.title || 'جولة'} sub={sub}>
        {canWalk ? (
          <>
            <Act className="btn pri" act="wf-new" icon="camera" label="ملاحظة جديدة" />
            {h.ROLE === 'quality' ? (
              <Act className="btn gold" act="walk-ai" icon="edit" label="صياغة احترافية" title="إعادة صياغة الملاحظات بأسلوب احترافي عبر Claude" />
            ) : null}
            <Act act="walk-send" icon="mail" label="إرسال للأقسام" />
          </>
        ) : null}
        <Act act="walk-pdf" icon="download" label="PDF" />
        <Act act="walk-pptx" icon="download" label="PowerPoint" />
      </PageHeader>
    </>
  );
  if (!w) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const items = h.walkItems(w.id);
  const st = h.walkStats(items);
  const depts = h.countBy(items, (c) => c.dept);
  const filters: [string, string, number][] = [
    ['', 'الكل', st.total], ['review', 'بانتظار التحقق', st.review], ['progress', 'جاري', st.progress],
    ['open', 'لم يرد', st.open], ['closed', 'مغلقة', st.closed],
  ];
  const setF = (k: 'ff' | 'fd', v: string) => { W[k] = v; h.updateView(); };
  const list = items.filter((c) => {
    if (W.fd && c.dept !== W.fd) return false;
    if (!W.ff) return true;
    const k = h.fState(c).k;
    return W.ff === 'open' ? k === 'open' || k === 'late' : k === W.ff;
  });

  return gloss(
    <>
      {header}
      <div className="kpis wk-kpis">
        <div className="card kpi"><span className="ic"><Icon name="camera" /></span><span className="v num">{st.total}</span><span className="l">ملاحظة</span></div>
        <div className="card kpi ok"><span className="ic"><Icon name="check" /></span><span className="v num">{st.closed}</span><span className="l">مغلقة · {st.pct}%</span></div>
        <div className={`card kpi ${st.review ? 'warn' : ''}`}><span className="ic"><Icon name="flag" /></span><span className="v num">{st.review}</span><span className="l">بانتظار تحققك</span></div>
        <div className={`card kpi ${st.late ? 'bad' : ''}`}>
          <span className="ic"><Icon name="late" /></span><span className="v num">{st.open + st.progress}</span>
          <span className="l">جاري أو لم يرد{st.late ? ` · ${st.late} متأخرة` : ''}</span>
        </div>
      </div>
      {depts.length ? (
        <section className="card">
          <h2><Icon name="user" />الأقسام</h2>
          <div className="wk-depts">
            {depts.map(([d]) => {
              const ds = h.walkStats(items.filter((c) => c.dept === d));
              const sent = w.sent?.[d];
              const done = ds.closed + ds.review;
              return gloss(
                <div className="wk-dept" key={d}>
                  <div><b>{d}</b><small>{sent ? `أُرسل ${h.fDate(sent.at.slice(0, 10))}` : 'لم يُرسل بعد'}</small></div>
                  <span className="num">{done}/{ds.total}</span>
                  <div className="rg-bar"><i style={{ width: `${ds.total ? Math.round((done / ds.total) * 100) : 0}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
      <section className="card">
        <div className="wk-filters">
          <div className="mt-tabs">
            {filters.map(([k, t, n]) => (
              <button type="button" key={k} aria-selected={W.ff === k} onClick={() => setF('ff', k)}>
                {t} <span className="cnt num">{n}</span>
              </button>
            ))}
          </div>
          {depts.length > 1 ? (
            <select aria-label="القسم" value={W.fd} onChange={(e) => setF('fd', e.target.value)}>
              <option value="">كل الأقسام</option>
              {depts.map(([d]) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : null}
        </div>
        <div>
          {list.length ? list.map((c) => <WalkItemRow c={c} canWalk={canWalk} key={c.id} />) : (
            <div className="empty">{items.length ? 'لا توجد ملاحظات بهذا التصنيف.' : 'لا توجد ملاحظات بعد. اضغط «ملاحظة جديدة» وصوّر أول ملاحظة.'}</div>
          )}
        </div>
      </section>
    </>
  );
}

function WalkItemRow({ c, canWalk }: { c: WalkItem; canWalk: boolean }) {
  const h = hqi();
  const s = h.fState(c);
  const photo = (c.photos || [])[0];
  const after = (c.afterPhotos || []).slice(-1)[0];
  return gloss(
    <div className="wk-item">
      {/* photo buttons are legacy actions: «ph-view» opens the viewer with every photo of this row */}
      <div className="wk-ph">
        {photo ? (
          <button type="button" className="thumb" data-act="ph-view" data-pid={photo}><img src={h.photoSrc(photo)} alt="" loading="lazy" /></button>
        ) : (
          <span className="thumb wk-noph"><Icon name="camera" /></span>
        )}
        {after ? (
          <button type="button" className="thumb wk-after" data-act="ph-view" data-pid={after} title="بعد"><img src={h.photoSrc(after)} alt="" loading="lazy" /></button>
        ) : null}
        {(c.videos || []).map((v, i) => (
          <button type="button" className="thumb wk-vid" data-act="vid-play" data-id={c.id} data-i={i} title="تشغيل الفيديو" key={i}>
            <img src={h.photoSrc(v.poster)} alt="" loading="lazy" /><i>▶</i>
          </button>
        ))}
      </div>
      <div className="wk-tx">
        <b><span className="wk-n num">{c.wn || ''}</span>{c.observationPro || c.desc || c.observation || ''}</b>
        {c.observationPro ? <small title="النص الأصلي"><Icon name="edit" /> الأصل: {c.desc || c.observation || ''}</small> : null}
        <small>{c.loc ? c.loc + ' · ' : ''}{c.area || ''}{c.ftype ? ' · ' + c.ftype : ''}</small>
        <small>
          {c.dept || ''} · الموعد {c.due ? h.fDate(c.due) : '—'}
          {c.status === 'مغلقة' && c.closedAt ? ' · أُغلقت ' + h.fDate(c.closedAt.slice(0, 10)) : ''}
        </small>
        {c.deptNote ? (
          <div className="wk-note">
            <Icon name="reply" />
            <span>{c.deptNote}{c.deptAt ? <> <small>· {h.fDate(c.deptAt.slice(0, 10))}</small></> : null}</span>
          </div>
        ) : null}
      </div>
      <div className="wk-act">
        <span className={`pill ${s.cls}`}>{s.label}</span>
        {canWalk ? (
          <div className="row-btns">
            {c.status !== 'مغلقة' ? <Act className={`btn sm ${s.k === 'review' ? 'pri' : ''}`} act="wf-close" id={c.id} icon="check" label="تحقق وأغلق" /> : null}
            {c.status === 'مغلقة' || c.deptStatus === 'تم' ? <Act className="btn sm" act="wf-reopen" id={c.id} label="إعادة فتح" /> : null}
            <Act className="btn sm ghost" act="wf-edit" id={c.id} icon="edit" label="" ariaLabel="تعديل" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- analysis: most frequent findings, rooms with most problems, repeats ---------- */
function WalkAnalysis() {
  const h = hqi();
  const a = h.W.an;
  const setA = (k: 'hotel' | 'months', v: string) => { a[k] = v; h.updateView(); };
  const since = a.months === 'all' ? '' : h.ymd(h.addDays(h.NOW, -30 * Number(a.months)));
  const day = (c: WalkItem) => (c.date || c.createdAt || '').slice(0, 10);
  const all = h.S.capa.filter((c) => c.walkId && (!a.hotel || c.hotel === a.hotel) && (!since || day(c) >= since));
  const walkCount = new Set(all.map((c) => c.walkId)).size;
  const norm = (t?: string) => String(t || '').replace(/\s+/g, ' ').trim();

  type D = { n: number; rooms: Set<string>; walks: Set<string>; open: number; area?: string };
  const byDesc: Record<string, D> = {};
  all.forEach((c) => {
    const k = norm(c.desc || c.observation);
    if (!k) return;
    const x = (byDesc[k] ||= { n: 0, rooms: new Set(), walks: new Set(), open: 0, area: c.area });
    x.n++;
    if (c.room) x.rooms.add(c.room);
    x.walks.add(c.walkId!);
    if (c.status !== 'مغلقة') x.open++;
  });
  const topD = Object.entries(byDesc).sort((p, q) => q[1].n - p[1].n).slice(0, 12);

  type R = { n: number; hotel?: string; items: Record<string, number>; walks: Set<string>; last: string };
  const byRoom: Record<string, R> = {};
  all.filter((c) => c.room).forEach((c) => {
    const x = (byRoom[c.room!] ||= { n: 0, hotel: c.hotel, items: {}, walks: new Set(), last: '' });
    x.n++;
    x.walks.add(c.walkId!);
    const k = norm(c.desc);
    x.items[k] = (x.items[k] || 0) + 1;
    if (day(c) > x.last) x.last = day(c);
  });
  const topR = Object.entries(byRoom).sort((p, q) => q[1].n - p[1].n).slice(0, 12);
  const reps: { room: string; d: string; n: number; hotel?: string }[] = [];
  Object.entries(byRoom).forEach(([room, x]) => Object.entries(x.items).forEach(([d, n]) => { if (n > 1) reps.push({ room, d, n, hotel: x.hotel }); }));
  reps.sort((p, q) => q.n - p.n);

  const byArea = h.countBy(all, (c) => c.area);
  const maxArea = Math.max(1, ...byArea.map((x) => x[1]));
  const closeDays = all
    .filter((c) => c.status === 'مغلقة' && c.closedAt && c.createdAt)
    .map((c) => Math.max(0, h.dayDiff(c.closedAt!.slice(0, 10), c.createdAt!.slice(0, 10))));
  const avgClose = closeDays.length ? Math.round(closeDays.reduce((s, x) => s + x, 0) / closeDays.length) : null;
  const byDept = h.countBy(all, (c) => c.dept).map(([d, n]) => {
    const closed = all.filter((c) => c.dept === d && c.status === 'مغلقة').length;
    return [d, n, Math.round((closed / n) * 100)] as const;
  });

  return gloss(
    <>
      <section className="card acc-bar">
        <label className="fld">الفندق
          <select value={a.hotel} onChange={(e) => setA('hotel', e.target.value)}>
            <option value="">كل الفنادق</option>
            {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className="fld">الفترة
          <select value={a.months} onChange={(e) => setA('months', e.target.value)}>
            <option value="3">آخر 3 أشهر</option><option value="6">آخر 6 أشهر</option>
            <option value="12">آخر سنة</option><option value="all">الكل</option>
          </select>
        </label>
      </section>
      <div className="kpis">
        <div className="card kpi"><span className="ic"><Icon name="rounds" /></span><span className="v num">{walkCount}</span><span className="l">جولة</span></div>
        <div className="card kpi"><span className="ic"><Icon name="camera" /></span><span className="v num">{all.length}</span><span className="l">ملاحظة</span></div>
        <div className={`card kpi ${reps.length ? 'bad' : 'ok'}`}><span className="ic"><Icon name="repeat" /></span><span className="v num">{reps.length}</span><span className="l">ملاحظة تكررت في نفس الغرفة</span></div>
        <div className="card kpi"><span className="ic"><Icon name="late" /></span><span className="v num">{avgClose ?? '—'}</span><span className="l">متوسط أيام الإغلاق</span></div>
      </div>
      {!all.length ? (
        <section className="card"><div className="empty">لا توجد ملاحظات من جولات في هذه الفترة.</div></section>
      ) : (
        <>
          <div className="grid2">
            <section className="card">
              <h2><Icon name="repeat" />أكثر الملاحظات تكراراً</h2>
              <table className="wk-an">
                <thead><tr><th>الملاحظة</th><th>المرات</th><th>غرف</th><th>مفتوحة</th></tr></thead>
                <tbody>
                  {topD.map(([d, x]) => (
                    <tr key={d}>
                      <td>{d}<small>{`${x.area || ''} · في ${x.walks.size} ${x.walks.size === 1 ? 'جولة' : 'جولات'}`}</small></td>
                      <td><b className="num">{x.n}</b></td>
                      <td className="num">{x.rooms.size || '—'}</td>
                      <td className={`num ${x.open ? 'bad' : ''}`}>{x.open}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="card">
              <h2><Icon name="flag" />أكثر الغرف مشاكل</h2>
              {topR.length ? (
                <table className="wk-an">
                  <thead><tr><th>الغرفة</th><th>الملاحظات</th><th>جولات</th><th>آخرها</th></tr></thead>
                  <tbody>
                    {topR.map(([r, x]) => (
                      <tr key={r}>
                        <td>
                          <b className="num">{r}</b>
                          {!a.hotel ? <small>{h.hName(x.hotel)}</small> : null}
                          <small>{Object.entries(x.items).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([d, n]) => d + (n > 1 ? ` (×${n})` : '')).join(' · ')}</small>
                        </td>
                        <td><b className="num">{x.n}</b></td>
                        <td className="num">{x.walks.size}</td>
                        <td className="num">{x.last ? h.fDate(x.last) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty">سجّل رقم الغرفة مع الملاحظات ليظهر هذا الترتيب.</div>
              )}
            </section>
          </div>
          <section className="card">
            <h2><Icon name="alert" />ملاحظات تكررت في نفس الغرفة</h2>
            {reps.length ? (
              <div className="wk-reps">
                {reps.slice(0, 20).map((x) => (
                  <div className="arow" style={{ cursor: 'default' }} key={x.room + x.d}>
                    <span><b>غرفة <span className="num">{x.room}</span>{!a.hotel ? ' · ' + h.hName(x.hotel) : ''}</b></span>
                    <span className="pill bad num">{x.n} مرات</span>
                    <small>{x.d}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="note" style={{ margin: 0 }}>لم تتكرر أي ملاحظة في نفس الغرفة خلال هذه الفترة.</p>
            )}
          </section>
          <div className="grid2">
            <section className="card">
              <h2><Icon name="chart" />حسب المنطقة</h2>
              <div className="wk-bars">
                {byArea.map(([x, n]) => (
                  <div className="wk-br" key={x}>
                    <span>{x}</span><i><b style={{ width: `${Math.round((n / maxArea) * 100)}%` }} /></i><span className="num">{n}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="card">
              <h2><Icon name="user" />حسب القسم</h2>
              <table className="wk-an">
                <thead><tr><th>القسم</th><th>الملاحظات</th><th>نسبة الإغلاق</th></tr></thead>
                <tbody>
                  {byDept.map(([d, n, p]) => (
                    <tr key={d}>
                      <td>{d}</td><td className="num">{n}</td>
                      <td><div className="rg-bar"><i style={{ width: `${p}%` }} /></div><small className="num">{p}%</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </>
      )}
    </>
  );
}
