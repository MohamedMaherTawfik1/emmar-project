import { hqi, useLegacyTick, type Incident, type LostItem } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const KPI3 = { gridTemplateColumns: 'repeat(3,minmax(0,1fr))' };
const HIGH = ['عالية', 'حرجة'];

/** الحوادث والمفقودات — replaces legacy V.incidents. The tab is the legacy «inc-tab» action; forms run the legacy actions. */
export function IncidentsView() {
  useLegacyTick();
  const h = hqi();
  const tab = h.INC.tab;
  const canTab = h.canAct('inc-tab');
  return gloss(
    <>
      <PageHeader title="الحوادث والمفقودات" sub="توثيق حوادث السلامة والنزلاء ومتابعتها، وسجل المفقودات حتى تسليمها">
        <Act className="btn pri" act={tab === 'inc' ? 'inc-new' : 'lf-new'} icon="plus" label={tab === 'inc' ? 'حادثة جديدة' : 'مفقود جديد'} />
      </PageHeader>
      <div className="tabs" role="tablist" style={{ marginBottom: 14 }}>
        <button role="tab" aria-selected={tab === 'inc'} data-act="inc-tab" data-t="inc" hidden={!canTab}>الحوادث</button>
        <button role="tab" aria-selected={tab === 'lf'} data-act="inc-tab" data-t="lf" hidden={!canTab}>المفقودات</button>
      </div>
      {!h.loaded ? <div className="card empty">جارٍ تحميل البيانات…</div> : tab === 'inc' ? <Incidents /> : <LostFound />}
    </>,
  );
}

function Incidents() {
  const h = hqi();
  const isOpen = (x: Incident) => x.status !== 'مغلقة';
  const list = h.S.incidents.slice().sort((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)) || (b.datetime || '').localeCompare(a.datetime || ''));
  const open = list.filter(isOpen).length;
  const high = list.filter((x) => isOpen(x) && HIGH.includes(x.severity || '')).length;
  const month = h.today().slice(0, 7);

  const items: LdItem[] = list.map((x) => ({
    id: x.id,
    late: isOpen(x) && HIGH.includes(x.severity || ''),
    title: (x.type || '') + (x.location ? ' · ' + x.location : ''),
    sub: `${h.hName(x.hotel)} · ${h.fDate((x.datetime || '').slice(0, 10))}`,
    badge: [h.sevCls(x.severity), x.severity || ''],
    search: `${x.type} ${x.location} ${x.description} ${h.hName(x.hotel)}`,
    detail: () => <IncidentDetail x={x} />,
  }));

  return gloss(
    <>
      <section className="kpis" style={KPI3}>
        <div className="card kpi"><span className="v num">{open}</span><span className="l">حوادث مفتوحة</span></div>
        <div className={`card kpi ${high ? 'bad' : 'ok'}`}><span className="v num">{high}</span><span className="l">عالية أو حرجة مفتوحة</span></div>
        <div className="card kpi"><span className="v num">{list.filter((x) => (x.datetime || '').slice(0, 7) === month).length}</span><span className="l">هذا الشهر</span></div>
      </section>
      <section className="card">
        <h2><Icon name="alert" />سجل الحوادث<span className="meta num">{list.length}</span></h2>
        <ListDetail listKey="inc" items={items} empty="لا توجد حوادث مسجّلة." />
      </section>
    </>,
  );
}

function IncidentDetail({ x }: { x: Incident }) {
  const h = hqi();
  const stc = x.status === 'مغلقة' ? 'ok' : x.status === 'قيد المعالجة' ? 'warn' : 'neu';
  const dt = x.datetime || '';
  const capaNo = x.capaId ? h.find<{ id: string; no?: number }>('capa', x.capaId)?.no ?? '' : '';
  return gloss(
    <>
      <div className="ld-head">
        <span className="ld-big">{x.type || ''}</span>
        <span className={`pill ${h.sevCls(x.severity)}`}>{x.severity || ''}</span>
        <span className={`pill ${stc}`}>{x.status || ''}</span>
      </div>
      <p className="ld-text">{x.description || ''}</p>
      <div className="ud-rows">
        <KvRow k="الفندق">{h.hName(x.hotel)}</KvRow>
        <KvRow k="التاريخ والوقت">{`${h.fDateY(dt.slice(0, 10))} · ${dt.slice(11, 16)}`}</KvRow>
        <KvRow k="المكان">{x.location || ''}</KvRow>
        <KvRow k="الأشخاص المعنيون">{x.people || ''}</KvRow>
        <KvRow k="الإجراءات المتخذة">{x.actions || ''}</KvRow>
        <KvRow k="أُبلغت الجهات المختصة">{x.authorities ? 'نعم' : ''}</KvRow>
        <KvRow k="سجّلها">{x.reportedByName || ''}</KvRow>
        {x.capaId ? <KvRow k="الإجراء التصحيحي"><a className="capa-chip" href="#capa"><Icon name="capa" /><span>{`إجراء ${capaNo}`}</span></a></KvRow> : null}
      </div>
      <div className="mfoot ld-acts">
        <Act className="btn sm" act="inc-edit" id={x.id} icon="edit" label="تعديل" />
        {!x.capaId && h.can('capa') ? <Act className="btn sm" act="inc-capa" id={x.id} icon="capa" label="إنشاء إجراء تصحيحي" /> : null}
      </div>
    </>,
  );
}

function LostFound() {
  const h = hqi();
  const keep = h.LF_KEEP;
  const today = h.today();
  const tooOld = (x: LostItem) => x.status === 'محفوظ' && h.dayDiff(today, h.ymd(h.addDays(h.parseD(x.date || today), keep))) > 0;
  const kept = (x: LostItem) => x.status === 'محفوظ';
  const list = h.S.lostfound.slice().sort((a, b) => Number(!kept(a)) - Number(!kept(b)) || (b.date || '').localeCompare(a.date || ''));
  const old = list.filter(tooOld).length;

  const items: LdItem[] = list.map((x) => {
    const cls = kept(x) ? (tooOld(x) ? 'warn' : 'neu') : x.status === 'تُصرّف فيه' ? 'neu' : 'ok';
    return {
      id: x.id,
      late: tooOld(x),
      title: x.item || '',
      sub: `${h.hName(x.hotel)}${x.place ? ' · ' + x.place : ''} · ${h.fDate(x.date || '')}`,
      badge: [cls, x.status || ''],
      search: `${x.item} ${x.description} ${x.place} ${x.owner}`,
      detail: () => gloss(
        <>
          <div className="ld-head">
            <span className="ld-big">{x.item || ''}</span>
            <span className={`pill ${cls}`}>{x.status || ''}</span>
            {tooOld(x) ? <span className="pill warn">تجاوز مدة الحفظ</span> : null}
          </div>
          {x.description ? <p className="ld-text">{x.description}</p> : null}
          <div className="ud-rows">
            <KvRow k="الفندق">{h.hName(x.hotel)}</KvRow>
            <KvRow k="تاريخ العثور">{h.fDateY(x.date || today)}</KvRow>
            <KvRow k="مكان العثور">{x.place || ''}</KvRow>
            <KvRow k="وجده">{x.foundBy || ''}</KvRow>
            <KvRow k="مكان الحفظ">{x.storedAt || ''}</KvRow>
            <KvRow k="صاحبه / المستلم">{x.owner || ''}</KvRow>
          </div>
          <div className="mfoot ld-acts"><Act className="btn sm" act="lf-edit" id={x.id} icon="edit" label="تعديل" /></div>
        </>,
      ),
    };
  });

  return gloss(
    <>
      <section className="kpis" style={KPI3}>
        <div className="card kpi"><span className="v num">{list.filter(kept).length}</span><span className="l">محفوظة حالياً</span></div>
        <div className="card kpi ok"><span className="v num">{list.filter((x) => x.status === 'سُلِّم للنزيل' || x.status === 'أُرسل للنزيل').length}</span><span className="l">سُلّمت لأصحابها</span></div>
        <div className={`card kpi ${old ? 'warn' : ''}`}><span className="v num">{old}</span><span className="l">{`تجاوزت ${keep} يوماً`}</span></div>
      </section>
      <section className="card">
        <h2><Icon name="list" />سجل المفقودات<span className="meta num">{list.length}</span></h2>
        <ListDetail listKey="lf" items={items} empty="لا توجد مفقودات مسجّلة." />
      </section>
    </>,
  );
}
