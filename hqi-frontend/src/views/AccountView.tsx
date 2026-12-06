import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { AccHotels, AccLog, AccMe, AccRoles, AccTiles, AccUsers } from '../components/AccountSections';
import { AiSettings } from '../components/AiParts';
import { ListsForm, NotifyForm, StaticForms, SvcPart } from '../components/SettingsForms';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * الحساب والإعدادات — legacy V.account, all React now. Page state stays in legacy `ACC`.
 * The lists are in components/AccountSections.tsx and the forms in components/SettingsForms.tsx. Every save, test,
 * import, purge, password change and user/role/permission change still runs its single legacy handler (`data-act`
 * buttons, the document-level submit listeners, and accStaticBind for the password and logo inputs).
 */
export function AccountView() {
  useLegacyTick();
  const h = hqi();
  const ACC = h.ACC;
  const tabs = h.accTabs();
  if (!tabs.find((t) => t[0] === ACC.tab)) ACC.tab = 'me';
  const sec = h.ACC_SECTIONS[ACC.tab];
  const nav = tabs.length > 1 && !h.railSettings();
  return gloss(
    <>
      <PageHeader title="الحساب والإعدادات" />
      <div id="body">{h.loaded ? null : <div className="card empty">جارٍ تحميل البيانات…</div>}</div>
      <div className={`settings tab-${ACC.tab}${nav ? '' : ' solo'}`}>
        {nav ? <SettingsNav tabs={tabs} /> : null}
        <section className="set-main" aria-live="polite">
          <header className="set-head"><span className="set-ic"><Icon name={sec[1]} /></span><div><h2>{sec[0]}</h2></div></header>
          {ACC.tab === 'users' && h.can('users') && !h.NOACCESS ? <AccTiles /> : <div id="accTiles" />}
          {ACC.tab === 'users' ? <div id="accStatic"><UsersBar /></div> : <StaticForms key={ACC.tab} tab={ACC.tab} />}
          {!h.loaded ? <div id="accMain" /> : ACC.tab === 'aiset' ? (
            <div id="accMain">
              {h.viewAllowed('aic') ? <div className="mfoot" style={{ justifyContent: 'flex-start', margin: '0 0 10px' }}><a className="btn" href="#aic"><Icon name="focus" />المساعدون الذكيون والتجربة</a></div> : null}
              <div className="aiset"><AiSettings /></div>
            </div>
          ) : <div id="accMain">{REACT_MAIN[ACC.tab]?.() ?? null}</div>}
        </section>
      </div>
    </>,
  );
}

/* the refreshed part of each section (brand, data and sign-in messages have none) */
const REACT_MAIN: Record<string, () => JSX.Element> = {
  me: () => <AccMe />, users: () => <AccUsers />, roles: () => <AccRoles />, hotels: () => <AccHotels />, log: () => <AccLog />,
  lists: () => <ListsForm />, notify: () => <NotifyForm />, svc: () => <SvcPart />,
};

function SettingsNav({ tabs }: { tabs: ReturnType<ReturnType<typeof hqi>['accTabs']> }) {
  const h = hqi();
  const badge = (k: string) => {
    if (k === 'users') {
      const n = (h.RAW.resetRequests || []).length;
      return n
        ? <span className="set-badge warn num" title="طلبات استعادة كلمة المرور">{n}</span>
        : <span className="set-count num">{h.RAW.members.filter((m) => !m.removed).length}</span>;
    }
    if (k === 'svc' && h.USAGE.totals) {
      const u = h.usageEst();
      return u.pct >= 70 ? <span className={`set-badge ${u.pct >= 90 ? 'bad' : 'warn'} num`}>{`${Math.round(u.pct)}%`}</span> : null;
    }
    return null;
  };
  const gated = h.ROLE !== 'admin' && !h.canAct('acc-tab');
  return gloss(
    <aside className="set-nav" aria-label="أقسام الإعدادات">
      <div className="set-me">
        <span className="set-av">{(h.ME.name || h.ME.email || '؟').trim().charAt(0)}</span>
        <div><b>{h.ME.name || ''}</b><small>{h.roleName(h.ROLE) || ''}</small></div>
      </div>
      {h.ACC_GROUPS.map((g) => {
        const items = tabs.filter((t) => t[3] === g);
        return items.length ? (
          <div className="set-grp" role="tablist" aria-label={g} key={g}>
            <span className="set-gl">{g}</span>
            {items.map(([k, t, ic]) => (
              <button className="set-item" role="tab" aria-selected={h.ACC.tab === k} data-act="acc-tab" data-t={k} key={k} hidden={gated}>
                <Icon name={ic} /><span>{t}</span>{badge(k)}
              </button>
            ))}
          </div>
        ) : null;
      })}
    </aside>,
  );
}

/* the users section: one hotel at a time («الإدارة العامة» holds the accounts that cover every hotel), search and role */
function UsersBar() {
  const h = hqi();
  const ACC = h.ACC;
  const h0 = h.accHotelOf();
  const all = h.RAW.members.filter((m) => !m.removed);
  const gated = h.ROLE !== 'admin' && !h.canAct('acc-h');
  const chip = (id: string, name: string) => (
    <button type="button" className={`ah-chip${id === h0 ? ' on' : ''}`} data-act="acc-h" data-h={id} aria-pressed={id === h0} key={id} hidden={gated}>
      <Icon name={id === '*' ? 'lock' : 'rounds'} /><span>{name}</span><b className="num">{all.filter((m) => h.inHotel(m, id)).length}</b>
    </button>
  );
  const set = (k: 'q' | 'role', v: string) => { ACC[k] = v; h.updateView(); };
  return gloss(
    <>
      <nav className="ah-bar" aria-label="الفنادق">
        {h.hotels().map((x) => chip(x.id, x.name))}
        {chip('*', 'الإدارة العامة · كل الفنادق')}
      </nav>
      <section className="card acc-bar">
        <label className="fld" style={{ flex: 1, minWidth: 200 }}>{`بحث في ${h.accHotelName(h0)}`}
          <input id="uQ" value={ACC.q} placeholder="الاسم أو البريد أو الجوال" onChange={(e) => set('q', e.target.value)} />
        </label>
        <label className="fld">الدور
          <select id="uR" value={ACC.role} onChange={(e) => set('role', e.target.value)}>
            <option value="">كل الأدوار</option>
            {Object.entries(h.roleDefs()).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </label>
        <Act className="btn pri" act="mem-new" icon="plus" label="إضافة مستخدم" />
      </section>
    </>,
  );
}
