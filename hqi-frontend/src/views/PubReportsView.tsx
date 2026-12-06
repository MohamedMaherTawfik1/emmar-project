import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const KIND: Record<string, string> = {
  'ai-daily': 'يومي', 'ai-weekly': 'أسبوعي', 'ai-monthly': 'شهري', 'ai-rank': 'الترتيب', 'ai-findings': 'المخالفات',
  'ai-complaints': 'الشكاوى', 'ai-capa': 'الإجراءات', 'ai-depts': 'الإدارات', 'ai-guest': 'رضا النزلاء', 'ai-risk': 'المخاطر',
  'ai-kpi': 'KPI', 'ai-ci': 'التحسين', gw: 'التقييمات والمكالمات', cw: 'الشكاوى الأسبوعي', mr: 'الشهري', gv: 'صوت النزيل',
  rd: 'اليومي للتقييمات',
};

/** التقارير المعتمدة — replaces legacy V.pubrep. View, PDF and unpublish run through the legacy actions. */
export function PubReportsView() {
  useLegacyTick();
  const h = hqi();
  const header = <PageHeader title="التقارير المعتمدة" sub="التقارير بعد اعتمادها من مدير الجودة: كل مدير يرى تقارير فنادقه" />;
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const canPub = h.canPub();
  const approved = (x: { approvedByName?: string; approvedAt?: string }) =>
    `${x.approvedByName || ''} · ${h.fDateY(String(x.approvedAt || '').slice(0, 10))}`;
  const hotelOf = (id?: string) => (id ? h.hName(id) : 'كل الفنادق');
  const list = h.pubMine();

  const items: LdItem[] = list.map((x) => ({
    id: x.id,
    lead: <span className="pill ok">{KIND[x.kind || ''] || 'تقرير'}</span>,
    title: x.title || '',
    sub: `${hotelOf(x.hotel)} · ${x.period || ''} · اعتمده ${x.approvedByName || ''} ${h.fDateY(String(x.approvedAt || '').slice(0, 10))}`,
    search: `${x.title} ${x.period} ${h.hName(x.hotel)}`,
    detail: () => (
      <>
        <div className="ld-head"><b>{x.title}</b></div>
        <div className="ud-rows">
          <KvRow k="الفندق">{hotelOf(x.hotel)}</KvRow>
          <KvRow k="الفترة">{x.period || ''}</KvRow>
          <KvRow k="اعتمده">{approved(x)}</KvRow>
          <KvRow k="يظهر لـ">{(x.audience || []).map((a) => h.PUB_AUD.find((p) => p[0] === a)?.[1] || a).join('، ')}</KvRow>
          <KvRow k="ملاحظة مدير الجودة">{x.note || ''}</KvRow>
        </div>
        <div className="mfoot ld-acts">
          <Act className="btn sm pri" act="pub-view" id={x.id} icon="report" label="عرض التقرير" />
          <Act className="btn sm" act="pub-pdf" id={x.id} icon="download" label="PDF" />
          {canPub ? <Act className="btn sm danger" act="pub-del" id={x.id} icon="trash" label="إلغاء النشر" /> : null}
        </div>
      </>
    ),
  }));

  return gloss(
    <>
      {header}
      <section className="card">
        <h2><Icon name="report" />التقارير المعتمدة<span className="meta num">{list.length}</span></h2>
        <ListDetail
          listKey="pub"
          items={items}
          empty={canPub ? 'لم يُعتمد أي تقرير بعد. من «التقارير» افتحي أي تقرير واضغطي «اعتماد ونشر للمدراء».' : 'لا توجد تقارير معتمدة لكم بعد.'}
        />
      </section>
    </>
  );
}
