import { useEffect, useState } from 'react';
import { hqi, useLegacyTick, type MsgJob, type MsgNumber } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { HotelNumbers } from '../components/HotelNumbers';
import { InHouseCard } from '../components/InHouseCard';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * رسائل النزلاء — replaces legacy V.msgs. The guest replies are saved from React.
 * The in-house guests card is the shared React <InHouseCard> (also on «مكالمات المجاملة»).
 * New / edit / delete / send / call run the legacy actions.
 */
export function MessagesView() {
  useLegacyTick();
  const h = hqi();
  const MV = h.MV;
  useEffect(() => { h.msgCheckWa(); }, [h]);

  const canC = h.can('complaints');
  const multi = h.hotels().length > 1;
  const setHotel = (v: string) => { MV.hotel = v; h.IH.hotel = v; h.updateView(); };
  const canTab = h.canAct('msg-tab');
  const MSG_WA = h.MSG_WA;

  const header = (
    <PageHeader title="رسائل النزلاء" sub="رسائل واتساب مجدولة للنزلاء: الأرقام ونوع الرسالة ووقت الإرسال، وتُرسل لحالها في وقتها">
      {canC ? <Act className="btn pri" act="msg-new" icon="plus" label="رسائل جديدة" /> : null}
      {h.ROLE === 'quality' ? <Act act="msg-tpl" icon="edit" label="نصوص الرسائل" /> : null}
      <Act act="msg-xlsx" icon="download" label="Excel الردود" />
    </PageHeader>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const numsHotel = MV.hotel || (h.hotels().length === 1 ? h.hotels()[0].id : '');
  const all = (h.S.msgjobs || []).filter((j) => !MV.hotel || j.hotel === MV.hotel);
  const isDone = (j: MsgJob) => h.msgState(j).k === 'done';
  const list = all
    .filter((j) => (MV.tab === 'done' ? isDone(j) : !isDone(j)))
    .sort((a, b) => MV.tab === 'done' ? (b.sendAt || '').localeCompare(a.sendAt || '') : (a.sendAt || '').localeCompare(b.sendAt || ''));

  const items: LdItem[] = list.map((j) => {
    const s = h.msgState(j);
    return {
      id: j.id,
      late: s.k === 'due' && !MSG_WA,
      lead: <span className="ld-code num">{(j.numbers || []).length}</span>,
      title: j.tplName || '',
      sub: `${h.hName(j.hotel)}${j.bookDate ? ' · حجز ' + h.fDate(j.bookDate) : ''} · ${j.byName || ''}`,
      badge: [s.cls, s.label],
      search: `${j.tplName} ${(j.numbers || []).map((x) => x.n).join(' ')}`,
      detail: () => <JobDetail j={j} />,
    };
  });

  return gloss(
    <>
      {header}
      {MSG_WA === false ? (
        <div className="alert warn"><Icon name="alert" /><div><b>الإرسال التلقائي عبر واتساب لم يُفعّل بعد</b>الرسائل محفوظة وتُرسل لحالها أول ما يُربط حساب واتساب للأعمال. وإلى ذلك الوقت: عند حلول موعدها تظهر هنا، وتُرسل كل رسالة بضغطة.</div></div>
      ) : MSG_WA ? (
        <div className="alert ok"><Icon name="check" /><div><b>الإرسال التلقائي مفعّل</b>تُرسل الرسائل لحالها في موعدها (خلال 10 دقائق منه).</div></div>
      ) : null}
      {multi ? (
        <section className="card">
          <div className="filters">
            <label className="fld">الفندق
              <select id="mvH" value={MV.hotel} onChange={(e) => setHotel(e.target.value)}>
                <option value="">كل الفنادق</option>
                {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          </div>
        </section>
      ) : null}
      <HotelNumbers id={numsHotel} />
      <section className="card" id="ihCard"><InHouseCard mode="msg" /></section>
      <div className="seg wk-tabs" role="tablist">
        {([['due', 'الحالية والمجدولة'], ['done', 'المرسلة']] as const).map(([k, t]) => (
          MV.tab === k
            ? <button type="button" key={k} aria-pressed="true">{t}</button>
            : <button type="button" key={k} data-act="msg-tab" data-t={k} aria-pressed="false" hidden={!canTab}>{t}</button>
        ))}
      </div>
      <section className="card">
        <ListDetail
          listKey="msg"
          items={items}
          empty={MV.tab === 'done' ? 'لا توجد رسائل مرسلة بعد.' : 'لا توجد رسائل مجدولة. اضغطي «رسائل جديدة» وأدخلي الأرقام ونوع الرسالة ووقت الإرسال.'}
        />
      </section>
    </>,
  );
}

function JobDetail({ j }: { j: MsgJob }) {
  const h = hqi();
  const s = h.msgState(j);
  const nums = j.numbers || [];
  const canC = h.can('complaints');
  const started = nums.some((x) => x.st === 'sent' || x.st === 'failed');
  const due = h.msgDue(j);
  const pending = h.msgPending(j);
  const resId = j.resId || (j.stayId ? (h.find('inhouse', j.stayId) as { resId?: string } | undefined)?.resId : '');
  const at = j.sendAt ? new Date(j.sendAt) : null;

  return gloss(
    <>
      <div className="ld-head">
        <span className={`pill ${s.cls}`}>{s.label}</span>
        <span className="chip">{j.tplName || ''}</span>
        <span className="chip">{h.msgLangName(j.lang || 'ar')}</span>
      </div>
      <div className="ud-rows">
        <KvRow k="الفندق">{h.hName(j.hotel)}</KvRow>
        <KvRow k="أُرسلت من رقم"><span dir="ltr" className="num">{h.hotelOf(j.hotel).waFrom || 'الرقم العام'}</span></KvRow>
        {resId ? <KvRow k="رقم الحجز (ID)"><span dir="ltr" className="num">{resId}</span></KvRow> : null}
        {j.room ? <KvRow k="الغرفة"><span className="num">{j.room}</span></KvRow> : null}
        <KvRow k="تاريخ الحجز">{j.bookDate ? h.fDateY(j.bookDate) : '—'}</KvRow>
        <KvRow k="وقت الإرسال">{at ? `${h.fDateY(h.ymd(at))} · ${pad(at.getHours())}:${pad(at.getMinutes())}` : ''}</KvRow>
        <KvRow k="عدد الأرقام"><span className="num">{nums.length}</span></KvRow>
        <KvRow k="أدخلها">{j.byName || ''}</KvRow>
      </div>
      <details className="msg-prev"><summary>نص الرسالة</summary><pre>{j.text || ''}</pre></details>
      {canC && due && pending ? (
        <div className="alert ok" style={{ margin: '10px 0' }}>
          <Icon name="phone" />
          <div style={{ flex: 1 }}>
            <b>{`إرسال الكل بالترتيب: ${pending} ${pending === 1 ? 'رقم' : 'أرقام'}`}</b>
            تنفتح محادثة واتساب لكل نزيل والرسالة جاهزة، تضغطين «إرسال» في واتساب ثم ترجعين وتضغطين «التالي».
          </div>
          <Act className="btn pri" act="msg-all" id={j.id} icon="phone" label="ابدئي الإرسال" />
        </div>
      ) : null}
      <div className="tbl-wrap">
        <table className="sla-t">
          <thead><tr><th>#</th><th>الرقم</th><th>الحالة</th><th></th><th>رد النزيل</th></tr></thead>
          <tbody>
            {nums.map((x, i) => (
              <tr key={i}>
                <td className="num">{i + 1}</td>
                <td className="num" dir="ltr">
                  <a href={`tel:+${x.n}`} title="اتصال">{h.msgFmtN(x.n)}</a>
                  {canC ? <>{' '}<Act className="btn sm" act="msg-call" id={j.id} data={{ i: String(i) }} icon="phone" label="" title="تسجيل مكالمة مجاملة لهذا النزيل" /></> : null}
                </td>
                <td>
                  {x.st === 'sent' ? <span className="pill ok">{`أُرسلت${x.manual ? ' يدوياً' : ''}`}</span>
                    : x.st === 'failed' ? (
                      <>
                        <span className="pill bad" title={x.err || ''}>لم تُرسل</span>
                        <small className="note" style={{ display: 'block', maxWidth: 240, whiteSpace: 'normal' }}>{x.err || ''}</small>
                      </>
                    ) : <span className="pill neu">بانتظار الإرسال</span>}
                </td>
                <td>
                  {x.st !== 'sent' && canC && (due || x.st === 'failed')
                    ? <Act className="btn sm pri" act="msg-wa" id={j.id} data={{ i: String(i) }} icon="phone" label="إرسال بواتساب" /> : null}
                </td>
                <td>{x.st === 'sent' ? <Reply j={j} i={i} x={x} canEdit={canC} /> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mfoot ld-acts">
        {canC && !started ? <Act className="btn sm" act="msg-edit" id={j.id} icon="edit" label="تعديل" /> : null}
        {canC && (!started || h.canDelC()) ? <Act className="btn sm danger" act="msg-del" id={j.id} icon="trash" label="حذف" /> : null}
      </div>
    </>,
  );
}

/** Did the guest reply, and what they said. Saved through legacy msgReplySet(). */
function Reply({ j, i, x, canEdit }: { j: MsgJob; i: number; x: MsgNumber; canEdit: boolean }) {
  const h = hqi();
  const [text, setText] = useState(x.replyText || '');
  useEffect(() => setText(x.replyText || ''), [x.replyText]);
  const [focusText, setFocusText] = useState(false);
  return (
    <div className="msg-rp">
      <select
        value={x.reply || ''}
        disabled={!canEdit}
        onChange={async (e) => {
          const v = e.target.value as MsgNumber['reply'];
          setFocusText(v === 'yes');
          await h.msgReplySet(j.id, i, { reply: v, ...(v === 'yes' ? {} : { replyText: '' }) });
        }}
      >
        <option value="">—</option><option value="yes">رد</option><option value="no">لم يرد</option>
      </select>
      <input
        maxLength={300}
        placeholder="رد النزيل"
        value={text}
        hidden={!(canEdit && x.reply === 'yes')}
        autoFocus={focusText}
        onChange={(e) => setText(e.target.value)}
        // saved when the field is left, like the original «change» event
        onBlur={() => { if (text.trim().slice(0, 300) !== (x.replyText || '')) h.msgReplySet(j.id, i, { replyText: text.trim().slice(0, 300) }); }}
      />
    </div>
  );
}
