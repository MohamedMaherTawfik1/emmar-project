import { hqi, useLegacyTick, type DeptItem } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * ملاحظات قسمي — replaces legacy V.deptf: a department head answers their department's findings and corrective
 * actions, and sees its complaints, reviews and root-cause analyses. Sections, tabs and folders are the legacy
 * «df-sec» / «df-tab» / «df-fold» actions; replies run the legacy forms.
 */
export function DeptView() {
  useLegacyTick();
  const h = hqi();
  const d = h.myDept();
  return gloss(
    <>
      <PageHeader
        title="ملاحظات قسمي"
        sub={`كل ما يخص قسم «${d || '—'}»: ملاحظات الجولات والإجراءات التصحيحية (ترد عليها بما تم أو موعد الإنجاز وصورة بعد الإصلاح، ويتحقق فريق الجودة ويغلق)، وشكاوى النزلاء وتقييماتهم الخاصة بالقسم.`}
      />
      {!h.loaded ? <div className="card empty">جارٍ تحميل البيانات…</div>
        : !d ? <section className="card"><div className="empty">لم يُحدَّد قسمك بعد. اطلب من مسؤول النظام تحديد القسم في حسابك.</div></section>
        : <DeptBody d={d} />}
    </>,
  );
}

function DeptBody({ d }: { d: string }) {
  const h = hqi();
  const DF = h.DF;
  const closed = (c: { status?: string }) => c.status === 'مغلقة';
  const all = h.myDeptItems().sort((a, b) => Number(closed(a)) - Number(closed(b)) || String(a.due || '').localeCompare(String(b.due || '')));
  const complaints = h.myDeptComplaints().sort((a, b) => String(b.datetime || '').localeCompare(String(a.datetime || '')));
  const reviews = h.myDeptReviews().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const canAct = (a: string) => h.canAct(a);

  const sections: [typeof DF.sec, string, number][] = [
    ['f', 'الملاحظات والإجراءات', all.filter((c) => !closed(c) && c.deptStatus !== 'تم').length],
    ['c', 'الشكاوى', complaints.filter((c) => c.status !== 'مغلقة').length],
    ['r', 'التقييمات', reviews.filter(h.isNeg).length],
    ['a', 'تحليل السبب الجذري', h.myDeptRca().filter((r) => r.status !== 'مغلق' && !r.deptInput).length],
  ];
  const secs = (
    <div className="seg" style={{ marginBottom: 12 }}>
      {sections.map(([k, t, n]) => (
        <button type="button" key={k} className={DF.sec === k ? 'on' : ''} data-act="df-sec" data-s={k} hidden={!canAct('df-sec')}>
          {n ? `${t} ` : t}{n ? <span className="num">{`(${n})`}</span> : null}
        </button>
      ))}
    </div>
  );

  if (DF.sec === 'a') {
    const L = h.myDeptRca().sort((a, b) => Number(a.status === 'مغلق') - Number(b.status === 'مغلق') || Number(!!a.deptInput) - Number(!!b.deptInput) || String(b.date || '').localeCompare(String(a.date || '')));
    return gloss(
      <section className="card">
        {secs}
        <p className="note" style={{ marginTop: 0 }}>{`تحليلات السبب الجذري لمشاكل تخص قسم «${d}». اكتب مشاركة القسم: ما حدث فعلياً، والأسباب من واقع العمل، والحل المقترح. تكمل الجودة التحليل وتعتمد الحل.`}</p>
        {L.length ? (
          <div className="wk-list">
            {L.map((r) => (
              <div className="wk-item" key={r.id}>
                <div className="wk-tx">
                  <b>{r.problem || ''}</b>
                  <small>{`${h.hName(r.hotel)} · ${h.fDate(r.date || '')}${r.auto ? ' · فُتح تلقائياً' : ''}`}</small>
                  {r.deptInput ? <div className="wk-note"><Icon name="reply" /><span><b>أرسلت مشاركتك</b>{` ${String(r.deptInput.causes || r.deptInput.what || '').slice(0, 140)}`}</span></div> : null}
                  {r.root ? <small><b>السبب الحقيقي (الجودة):</b>{` ${r.root}`}</small> : null}
                </div>
                <div className="wk-act">
                  {r.status === 'مغلق' ? <span className="pill ok">اكتمل التحليل</span>
                    : <Act className={`btn sm ${r.deptInput ? '' : 'pri'}`} act="rca-dept" id={r.id} icon="reply" label={r.deptInput ? 'تعديل المشاركة' : 'كتابة مشاركة القسم'} />}
                </div>
              </div>
            ))}
          </div>
        ) : <div className="empty">لا توجد تحليلات لقسمك حالياً.</div>}
      </section>,
    );
  }

  if (DF.sec === 'c') {
    return gloss(
      <section className="card">
        {secs}
        <p className="note" style={{ marginTop: 0 }}>{`شكاوى النزلاء الخاصة بقسم «${d}» في فندقك (للاطلاع والمتابعة).`}</p>
        {complaints.length ? (
          <div className="tbl-wrap">
            <table className="sla-t">
              <thead><tr><th>التاريخ</th><th>الفندق</th><th>الغرفة</th><th>التصنيف</th><th>الشكوى</th><th>الإجراء المتخذ</th><th>الحالة</th></tr></thead>
              <tbody>
                {complaints.slice(0, 100).map((c) => {
                  const st = h.cState(c);
                  const dt = String(c.datetime || '');
                  return (
                    <tr key={c.id}>
                      <td className="num">{`${h.fDate(dt.slice(0, 10))} ${dt.slice(11, 16)}`}</td>
                      <td>{h.hName(c.hotel)}</td>
                      <td className="num">{c.room || '—'}</td>
                      <td>{c.category || '—'}</td>
                      <td>{String(c.description || '').slice(0, 160)}</td>
                      <td>{String(c.action || '—').slice(0, 120)}</td>
                      <td><span className={`pill ${st.cls}`}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">لا توجد شكاوى لقسمك.</div>}
      </section>,
    );
  }

  if (DF.sec === 'r') {
    const its = h.deptRevItems(d);
    return gloss(
      <section className="card">
        {secs}
        <p className="note" style={{ marginTop: 0 }}>{`تقييمات النزلاء على المنصات التي بندها يخص قسم «${d}»${its.length ? ' (' + its.filter((x, i, a) => a.indexOf(x) === i).slice(0, 4).join('، ') + ')' : ''}.`}</p>
        {reviews.length ? (
          <div className="tbl-wrap">
            <table className="sla-t">
              <thead><tr><th>التاريخ</th><th>الفندق</th><th>المنصة</th><th>التقييم</th><th>البند</th><th>الملاحظة</th></tr></thead>
              <tbody>
                {reviews.slice(0, 100).map((r) => (
                  <tr key={r.id}>
                    <td className="num">{h.fDate(r.date || '')}</td>
                    <td>{h.hName(r.hotel)}</td>
                    <td>{r.platform || ''}</td>
                    <td className="num"><b className={h.isNeg(r) ? 'bad-t' : 'ok-t'}>{h.scoreTxt(r)}</b></td>
                    <td>{r.item || ''}</td>
                    <td>{String(r.note || '').slice(0, 160)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">لا توجد تقييمات تخص قسمك.</div>}
      </section>,
    );
  }

  // findings and corrective actions: one folder per round, then the items of the open folder
  const folders = h.dfFolders(all);
  const fold = folders.find((f) => f.k === DF.fold);
  const inFold = fold ? fold.l : all;

  if (!fold && folders.length) {
    return gloss(
      <>
        <section className="card">
          {secs}
          <p className="note" style={{ marginTop: 0 }}>{`كل جولة لها مجلد بملاحظاتها لقسم «${d}». افتح المجلد للرد على ملاحظاته.`}</p>
        </section>
        <div className="wk-cards">
          {folders.map((f) => (
            <div className="card wk-card" role="button" tabIndex={0} data-act="df-fold" data-k={f.k} hidden={!canAct('df-fold')} key={f.k}>
              <div className="wk-card-h">
                <b>{f.title}</b>
                <span className={`pill ${f.wait ? 'warn' : f.closed === f.l.length ? 'ok' : 'neu'}`}>{f.wait ? 'بانتظار ردك' : f.closed === f.l.length ? 'مكتملة' : 'بانتظار التحقق'}</span>
              </div>
              <small>{`${h.hName(f.hotel)}${f.date ? ' · ' + h.fDateY(f.date) : ''}${f.by ? ' · ' + f.by : ''}${f.kind ? ' · ' + f.kind : ''}`}</small>
              <div className="wk-nums">
                <span><b className="num">{f.l.length}</b> ملاحظة</span>
                {f.wait ? <span className="warn"><b className="num">{f.wait}</b> بانتظار ردك</span> : null}
                {f.replied ? <span><b className="num">{f.replied}</b> رددت عليها</span> : null}
                <span className="ok"><b className="num">{f.closed}</b> مغلقة</span>
                {f.late ? <span className="bad"><b className="num">{f.late}</b> متأخرة</span> : null}
              </div>
              <div className="rg-bar"><i style={{ width: `${f.pct}%` }} /></div>
            </div>
          ))}
        </div>
      </>,
    );
  }

  const tabs: [typeof DF.tab, string, DeptItem[]][] = [
    ['open', 'بانتظار ردي', inFold.filter((c) => !closed(c) && c.deptStatus !== 'تم')],
    ['done', 'رددت عليها', inFold.filter((c) => !closed(c) && c.deptStatus === 'تم')],
    ['closed', 'أغلقتها الجودة', inFold.filter(closed)],
  ];
  const list = (tabs.find((t) => t[0] === DF.tab) || tabs[0])[2];
  return gloss(
    <section className="card">
      {secs}
      {fold ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
          <Act className="btn sm" act="df-fold" data={{ k: '' }} icon="back" label="كل المجلدات" />
          <b>{fold.title}</b>
          <small className="note">{`${h.hName(fold.hotel)}${fold.date ? ' · ' + h.fDateY(fold.date) : ''}`}</small>
        </div>
      ) : null}
      <div className="seg" style={{ marginBottom: 12 }}>
        {tabs.map(([k, t, l]) => (
          <button type="button" key={k} className={DF.tab === k ? 'on' : ''} data-act="df-tab" data-t={k} hidden={!canAct('df-tab')}>
            {`${t} `}<span className="num">{`(${l.length})`}</span>
          </button>
        ))}
      </div>
      {list.length ? <div className="wk-list">{list.map((c) => <DeptItemRow c={c} key={c.id} />)}</div>
        : <div className="empty">{DF.tab === 'open' ? 'لا توجد ملاحظات بانتظار ردك 👏' : 'لا يوجد شيء هنا.'}</div>}
    </section>,
  );
}

function DeptItemRow({ c }: { c: DeptItem }) {
  const h = hqi();
  const photo = (c.photos || [])[0];
  const after = (c.afterPhotos || []).slice(-1)[0];
  const late = c.status !== 'مغلقة' && !!c.due && c.due < h.today();
  return (
    <div className="wk-item">
      <div className="wk-ph">
        {photo ? <button className="thumb" data-act="ph-view" data-pid={photo}><img src={h.photoSrc(photo)} alt="" loading="lazy" /></button>
          : <span className="thumb wk-noph"><Icon name="camera" /></span>}
        {after ? <button className="thumb wk-after" data-act="ph-view" data-pid={after} title="بعد"><img src={h.photoSrc(after)} alt="" loading="lazy" /></button> : null}
      </div>
      <div className="wk-tx">
        <b>{c.observationPro || c.desc || c.observation || ''}</b>
        <small>{`${h.hName(c.hotel)}${c.loc ? ' · ' + c.loc : ''}${c.area ? ' · ' + c.area : ''}${c.walkId ? ' · من جولة ملاحظات' : c.source ? ' · ' + c.source : ''}`}</small>
        <small className={late ? 'bad-t' : ''}>{`الموعد ${c.due ? h.fDate(c.due) : '—'}${late ? ' · متأخرة' : ''}`}</small>
        {c.deptNote || c.deptStatus ? (
          <div className="wk-note">
            <Icon name="reply" />
            <span>
              {c.deptStatus ? <b>{c.deptStatus}</b> : null}
              {/* one text run between <b> and <small>, as in the original */}
              {`${c.deptStatus ? `${c.deptEta ? ' · ' + h.fDate(c.deptEta) : ''} ` : ''}${c.deptNote || ''}${c.deptAt ? ' ' : ''}`}
              {c.deptAt ? <small>{`· ${c.deptBy || ''} ${h.fDate(c.deptAt.slice(0, 10))}`}</small> : null}
            </span>
          </div>
        ) : null}
      </div>
      <div className="wk-act">
        {c.status === 'مغلقة' ? <span className="pill ok">أُغلقت</span>
          : <Act className="btn sm pri" act="df-reply" id={c.id} icon="reply" label={c.deptStatus ? 'تعديل الرد' : 'رد'} />}
      </div>
    </div>
  );
}
