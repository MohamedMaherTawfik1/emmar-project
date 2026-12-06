import type { ReactNode } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { paint, ready, usePart, useVer } from './store';

/*
 * The parts of the shell that change: the menu (rail on a computer, bottom bar on a phone, the «المزيد» sheet), the
 * signed-in user, the theme and language buttons, the connection state, the clock, the version line, and the alerts
 * above the page. Each one draws what legacy renderNav / renderSync / tickClock / renderPrefs / renderNotice drew,
 * from the same legacy state, and before the legacy script is loaded each shows what the page markup showed.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const H = () => hqi() as Any;
const MOB_W = 860;

/* ---------- the menu ---------- */
type LinkFn = (k: string, v: Any) => ReactNode;

/** the pages in their groups (legacy navGrouped): the quality manager's groups fold, every other account sees them open */
export function NavGrouped({ keys, link }: { keys: string[]; link: LinkFn }) {
  const h = H();
  const ks = keys.filter((k) => !h.navHidden(k));
  const used = new Set<string>(), counts = h.navCounts(), out: ReactNode[] = [];
  (h.NAV_GROUPS as [string, string[]][]).forEach(([g, gks], gi) => {
    const it = gks.filter((k) => ks.includes(k));
    it.forEach((k) => used.add(k));
    if (!it.length) return;
    const links = it.map((k) => link(k, h.VIEWS[k]));
    if (!g) { out.push(...links); return; }
    if (h.ROLE !== 'quality') {
      out.push(<div className="nav-gh fixed" key={`gh${gi}`}><span>{g}</span></div>, <div className="nav-gi" key={`gi${gi}`}>{links}</div>);
      return;
    }
    const open = h.NAV_OPEN.has(g) || it.includes(h.cur), n = it.reduce((a, k) => a + (counts[k] || 0), 0);
    out.push(
      <button type="button" className={`nav-gh${open ? ' open' : ''}`} data-act="nav-grp" data-g={g} aria-expanded={open} key={`gh${gi}`}>
        <span>{g}</span>{!open && n ? <span className="cnt num">{n}</span> : null}<i className="nav-chev">‹</i>
      </button>,
      <div className="nav-gi" hidden={!open} key={`gi${gi}`}>{links}</div>,
    );
  });
  ks.filter((k) => !used.has(k)).forEach((k) => out.push(link(k, h.VIEWS[k])));
  return <>{out}</>;
}

const Cnt = ({ n }: { n?: number }) => (n ? <span className="cnt num">{n}</span> : null);

/** #nav: the rail's groups on a computer, the main pages and «المزيد» on a phone, the settings tabs for the admin */
export function Nav() {
  usePart('nav');
  if (!ready()) return null;
  const h = H();
  if (!h.DEMO && !h.MEM_READY) return null; // the account is still loading: show no pages yet
  const counts = h.navCounts(), mob = innerWidth <= MOB_W, cur = h.cur;
  const link: LinkFn = (k, v) => (
    <a href={`#${k}`} aria-current={k === cur ? 'page' : undefined} key={k}>
      <Icon name={v.ic} /><span>{v.short && mob ? v.short : v.title}</span><Cnt n={counts[k]} />
    </a>
  );
  if (!mob && h.railSettings()) {
    const tabs = h.accTabs() as [string, string, string, string][];
    return (
      <>{(h.ACC_GROUPS as string[]).map((g) => {
        const it = tabs.filter((t) => t[3] === g);
        return it.length ? [<div className="nav-gl" key={`l${g}`}>{g}</div>, ...it.map(([k, t, ic]) => (
          <a href="#account" data-act="acc-tab" data-t={k} aria-current={h.ACC.tab === k ? 'page' : undefined} key={k}><Icon name={ic} /><span>{t}</span></a>
        ))] : null;
      })}</>
    );
  }
  if (!mob) return <NavGrouped keys={Object.keys(h.VIEWS).filter(h.viewAllowed)} link={link} />;
  const MM: string[] = h.mobMain();
  const others = Object.keys(h.VIEWS).filter((k) => !MM.includes(k) && h.viewAllowed(k) && !h.navHidden(k));
  const oc = others.reduce((s, k) => s + (counts[k] || 0), 0), inMore = others.includes(cur);
  return (
    <>
      {MM.map((k) => link(k, h.VIEWS[k]))}
      <a role="button" tabIndex={0} data-act="more" style={{ cursor: 'pointer' }} aria-current={inMore ? 'page' : undefined}>
        <Icon name="more" /><span>{inMore ? h.VIEWS[cur].short || h.VIEWS[cur].title : 'المزيد'}</span><Cnt n={oc} />
      </a>
    </>
  );
}

/** the pages left out of the phone's bottom bar, in the «المزيد» sheet */
export function MoreNav() {
  const h = H(), counts = h.navCounts(), MM: string[] = h.mobMain();
  const keys = Object.keys(h.VIEWS).filter((k) => !MM.includes(k) && h.viewAllowed(k) && !h.navHidden(k));
  return (
    <NavGrouped keys={keys} link={(k, v) => (
      <a href={`#${k}`} data-act="x" aria-current={k === h.cur ? 'page' : undefined} key={k}><Icon name={v.ic} /><span>{v.title}</span><Cnt n={counts[k]} /></a>
    )} />
  );
}

/** a folding group of the quality manager's rail opens or closes, and the choice is remembered (legacy nav-grp) */
export function toggleNavGroup(g: string) {
  const open: Set<string> = H().NAV_OPEN;
  const box = [...document.querySelectorAll<HTMLElement>('#nav [data-act="nav-grp"]')].find((b) => b.dataset.g === g)?.nextElementSibling as HTMLElement | null;
  if (box?.hidden) open.add(g); else open.delete(g);
  try { localStorage.setItem('qa-navopen', JSON.stringify([...open])); } catch { /* private mode */ }
  paint('nav');
}

/* ---------- the user, under the menu ---------- */
const Avatar = ({ name, size }: { name: string; size: number }) => (
  <span className="av" style={{ width: size, height: size, fontSize: Math.round(size / 2.6) }}>{(name || '؟').trim().charAt(0).toUpperCase()}</span>
);
export function Who() {
  const t = usePart('nav');
  if (!t || !ready()) return <a href="#account" style={{ color: 'inherit' }} key="init">حسابي</a>;
  const h = H();
  if (!h.DEMO && !h.MEM_READY) return null;
  const me = h.ME || {}, hs: string[] = h.MYHOTELS || [];
  return (
    <>
      <a className="rf-me" href="#account" title="حسابي" key="me">
        <Avatar name={me.name || me.email} size={36} />
        <span><b>{me.name || me.email || ''}</b><small>{h.roleName(h.ROLE)}{hs.length ? ` · ${hs.map(h.hName).join('، ')}` : ''}</small></span>
      </a>
      <button className="rf-out" type="button" data-act="logout" title="تسجيل الخروج" aria-label="تسجيل الخروج"><Icon name="logout" /></button>
    </>
  );
}

/* ---------- theme and language ---------- */
export function Prefs() {
  const t = usePart('prefs');
  if (!t || !ready()) return null;
  const h = H(), d = h.isDark(), en = h.LANG === 'en', dl = d ? 'الوضع الفاتح' : 'الوضع الداكن', ll = en ? 'العربية' : 'English';
  return (
    <>
      <button className="pref" type="button" data-act="theme" title={dl} aria-label={dl}><Icon name={d ? 'sun' : 'moon'} /><span>{dl}</span></button>
      <button className="pref" type="button" data-act="lang" data-notr="" title={h.trText(ll)}><Icon name="globe" /><span>{ll}</span></button>
    </>
  );
}

/* ---------- connection state ---------- */
const SYNC: Record<string, [string, string, string]> = {
  db: ['on', 'متصل', 'متصل ومتزامن: كل التغييرات محفوظة على الخادم'],
  slow: ['local', 'اتصال بطيء', 'بعض البيانات لم تصل بعد (اتصال ضعيف أو انتهاء الحصة اليومية لقاعدة البيانات). ما تحفظينه يُرسل تلقائياً، والباقي يظهر عند وصوله'],
  offline: ['local', 'بدون إنترنت', 'غير متصل: تُحفظ التغييرات على الجهاز وتُرسل عند عودة الاتصال'],
  loading: ['', 'جارٍ الاتصال…', ''],
  demo: ['local', 'نسخة تجريبية', 'بيانات للعرض فقط ولا تُحفظ'],
};
export function Sync() {
  const t = usePart('sync');
  if (!t || !ready()) return <div className="sync" id="sync"><i /><span>جارٍ الاتصال…</span></div>;
  const h = H(), s = SYNC[h.mode] || ['', '—', ''];
  return <div className={`sync ${s[0]}`} id="sync" title={h.trText(s[2])}><i /><span>{h.trText(s[1])}</span></div>;
}

/* ---------- clock ---------- */
export function Clock() {
  const t = usePart('clock');
  if (!t || !ready()) return <div className="rf-time"><span className="clock num" id="clock">--:--</span><span id="railDate" /></div>;
  const h = H(), n: Date = h.NOW;
  return (
    <div className="rf-time">
      <span className="clock num" id="clock">{`${h.pad(n.getHours())}:${h.pad(n.getMinutes())}`}</span>
      <span id="railDate">{new Intl.DateTimeFormat(h.LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(n)}</span>
    </div>
  );
}

/* ---------- version ---------- */
/** the version under the sign-in card (a <p>) and under the menu (a <div>) */
export function Ver({ className, as: Tag = 'p' }: { className: string; as?: 'p' | 'div' }) {
  const v = useVer();
  if (!v) return <Tag className={className} data-ver="" />;
  const [num, d1] = v.split('|');
  return <Tag className={className} data-ver="">الإصدار <b dir="ltr">{num}</b>{d1 ? <>{' · '}<b dir="ltr">D1</b></> : null}</Tag>;
}

/* ---------- alerts above the page: a delegation, and today's reviews not entered yet ---------- */
function DelegBar() {
  const h = H();
  if (h.NOACCESS || !h.MEMBER) return null;
  const d = h.delegIn(), o = h.delegOut();
  if (d) {
    const act = h.actingDeleg();
    return (
      <div className="wrap" style={{ marginBottom: -6 }}><div className={`alert ${act ? 'warn' : 'ok'} deleg-bar`}><Icon name="user" />
        <div style={{ flex: 1 }}><b>{act ? `العمل الآن بتفويض من ${d.byName || ''}` : `لديك تفويض من ${d.byName || ''}`}</b>
          {`\n    ${h.roleName(d.role)}${d.dept ? ' · ' + d.dept : ''} · من ${h.fDateY(d.from)} إلى ${h.fDateY(d.until)}`}</div>
        {'\n    '}<button className={`btn sm ${act ? '' : 'pri'}`} data-act="deleg-act">{act ? 'الرجوع لحسابي' : 'العمل بالتفويض'}</button></div></div>
    );
  }
  if (o) {
    return (
      <div className="wrap" style={{ marginBottom: -6 }}><div className="alert deleg-bar"><Icon name="user" />
        <div style={{ flex: 1 }}><b>{`فوّضتِ ${o.toName || ''}`}</b>{`من ${h.fDateY(o.from)} إلى ${h.fDateY(o.until)}`}</div>
        <a className="btn sm" href="#account">التفويض</a></div></div>
    );
  }
  return null;
}
export function Notice() {
  const t = usePart('notice');
  if (!t || !ready()) return null;
  const h = H();
  const show = h.loaded && !h.NOACCESS && h.can('reviews') && h.MYHOTELS.length;
  const ph: Any[] = show ? h.pendingHotels() : [];
  return (
    <>
      <DelegBar />
      {ph.length ? (
        <div className="wrap" style={{ marginBottom: -6 }}><div className="alert warn"><Icon name="reviews" />
          <div style={{ flex: 1 }}><b>{`لم تُدخل تقييمات اليوم بعد: ${ph.map((x) => x.name).join('، ')}`}</b>أدخلي تقييمات المنصات الجديدة، أو أكّدي أنه لا توجد تقييمات جديدة اليوم.</div>
          <span className="row-btns"><button className="btn sm pri" data-act="ai-rev" data-h={ph.length === 1 ? ph[0].id : undefined}>إدخال الآن</button>
            {ph.length === 1 ? <button className="btn sm" data-act="rev-none" data-h={ph[0].id}>لا توجد تقييمات جديدة</button> : null}</span></div></div>
      ) : null}
    </>
  );
}
