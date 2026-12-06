import { useLayoutEffect, useState, type ReactNode } from 'react';
import { hqi, type Doc, type LogRow, type Member } from '../bridge/hqi';
import { Act } from './Act';
import { Btn } from './Btn';
import { Details } from './Details';
import { Icon } from './Icon';
import { Mix } from './Mix';
import { gloss } from './gloss';

/*
 * The listed parts of «الإعدادات» (legacy accMe, accUsers, accRoles, accHotels, accLog, accTilesHtml), with the
 * same markup. Every button still runs its legacy action (`data-act`): adding or editing users, passwords, roles and
 * permissions, hotels and delegation keep a single implementation in src/core, which also checks them.
 */

const members = () => hqi().RAW.members as unknown as Member[];

/** legacy avatar(): the first letter in a round badge */
export function Av({ name, size = 44 }: { name?: string | null; size?: number }) {
  return <span className="av" style={{ width: size, height: size, fontSize: Math.round(size / 2.6) }}>{(name || '؟').trim().charAt(0).toUpperCase()}</span>;
}

/** legacy kvRow(): a label and its value, left out when there is no value */
const Kv = ({ k, v }: { k: string; v: ReactNode }) => (v == null || v === '' ? null : <div className="ud-row"><span>{k}</span><b>{v}</b></div>);

/* ---------- users: the counts above the toolbar ---------- */
export function AccTiles() {
  const h = hqi();
  const h0 = h.accHotelOf();
  const mem = members().filter((m) => !m.removed && h.inHotel(m, h0));
  const act = mem.filter((x) => x.active !== false).length, off = mem.length - act, pend = mem.filter((x) => x.mustChange).length;
  const depts = new Set(mem.map((m) => m.dept).filter(Boolean)).size, roles = new Set(mem.map((m) => m.role)).size;
  const t = (ic: string, v: ReactNode, l: string, cls = '') => (
    <div className={`card kpi ${cls}`}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{l}</span></div>
  );
  return gloss(
    <div id="accTiles">
      <section className="kpis">
        {t('user', mem.length, `مستخدمو ${h.accHotelName(h0)}`)}{t('check', act, 'حساب نشط', 'ok')}{t('alert', off, 'حساب موقوف', off ? 'warn' : '')}{t('lock', `${roles} · ${depts}`, 'أدوار · أقسام')}
      </section>
      {pend ? <div className="alert info" style={{ marginTop: 14 }}><Icon name="lock" /><div><b>{`${pend} مستخدم لم يغيّر كلمة المرور المؤقتة بعد`}</b>يظهر بجانبه «بانتظار أول دخول» في تبويب المستخدمين.</div></div> : null}
    </div>,
  );
}

/* ---------- my account ---------- */
export function AccMe() {
  const h = hqi();
  const ME = h.ME, MEMBER = h.MEMBER, ROLE = h.ROLE;
  const out = <Btn act="logout" className="btn danger"><Icon name="logout" />تسجيل الخروج</Btn>;
  if (h.NOACCESS) {
    const err = h.MEMBER_ERR === 'missing' ? 'no member record' : h.MEMBER_ERR === 'cache' ? 'offline' : h.MEMBER_ERR;
    return gloss(
      <section className="card">
        <div className="prof"><Av name={ME.name || ME.email} size={64} /><div><b style={{ fontSize: 18 }}>{ME.name || 'مستخدم'}</b><div className="note" dir="ltr" style={{ textAlign: 'start' }}>{ME.email || ''}</div></div></div>
        <div className="alert warn" style={{ marginTop: 16 }}><Icon name="lock" /><div>
          <b>{MEMBER && MEMBER.active === false ? 'حسابك موقوف' : `حسابك غير مفعّل في ${h.appName()}`}</b>تواصلي مع مسؤول النظام لتفعيل حسابك وتحديد صلاحياتك.
          <small style={{ display: 'block', marginTop: 6, opacity: 0.7 }} dir="ltr">{`${err} · ${(ME.id || '').slice(0, 8)}`}</small>
        </div></div>
        <div className="mfoot">{out}</div>
      </section>,
    );
  }
  const perms = h.permsOf(ROLE);
  const granted = h.PERMS.filter(([k]) => perms.includes(k)), all = granted.length === h.PERMS.length;
  const since = MEMBER?.createdAt ? h.fDateY(String(MEMBER.createdAt).slice(0, 10)) : '';
  return gloss(
    <>
      {MEMBER?.mustChange ? <div className="alert warn"><Icon name="lock" /><div><b>غيّر كلمة المرور المؤقتة أولاً</b>اكتب كلمة المرور المؤقتة التي وصلتك في خانة «كلمة المرور الحالية»، ثم اختر كلمة مرور جديدة. بعدها تظهر لك بقية الصفحات.</div></div> : null}
      <section className="card me-hero"><div className="me-band" aria-hidden="true" />
        <div className="me-body"><Av name={ME.name || ME.email} size={84} />
          <div className="me-id"><h3>{ME.name || 'مستخدم'}</h3>
            <div className="me-meta"><span dir="ltr">{ME.email || ''}</span>{MEMBER?.phone ? <span dir="ltr">{MEMBER.phone}</span> : null}{since ? <span>{`عضو منذ ${since}`}</span> : null}</div>
            <div className="me-tags"><span className={`pill ${h.ROLE_PILL[ROLE] || 'neu'}`}>{h.roleName(ROLE)}</span><span className="chip"><Icon name="rounds" />{h.MYHOTELS.length ? h.MYHOTELS.map(h.hName).join('، ') : 'كل الفنادق'}</span></div></div>
          <div className="me-out">{out}</div></div>
      </section>
      <DelegCard />
      <section className="card"><h2><Icon name="check" />ما يمكنك فعله<span className="meta num">{all ? 'كل الصلاحيات' : `${granted.length} صلاحية`}</span></h2>
        <div className="me-groups">{h.PERM_GROUPS.map(([t, ic, keys]) => {
          const have = keys.filter((k) => all || granted.some((g) => g[0] === k));
          if (!have.length) return null;
          return (
            <Details className="me-g ok" open={false} key={t}><summary><span className="me-gi"><Icon name={ic} /></span><b>{t}</b><span className="me-gn num">{have.length}</span></summary>
              <div className="me-gl">{have.map((k) => <span className="y" key={k}>{`✓ ${(h.PERMS.find((p) => p[0] === k) || [])[1] || k}`}</span>)}</div></Details>
          );
        })}</div>
      </section>
    </>,
  );
}

/* delegation while on leave (legacy delegCard) */
function DelegCard() {
  const h = hqi();
  if (h.NOACCESS || !h.MEMBER || h.MEMBER.role === 'admin') return null;
  const d = h.delegIn(), o = h.delegOut();
  return gloss(
    <section className="card"><h2><Icon name="user" />التفويض أثناء الإجازة أو الغياب</h2>
      <p className="note" style={{ marginTop: 0 }}>تفوّضين مهامك وصلاحياتك وفنادقك لموظف آخر لفترة محددة. تعمل الصلاحيات من تاريخ البداية وتنتهي تلقائياً بعد تاريخ النهاية، ويصله إيميل بالتفويض.</p>
      {o ? (
        <div className="alert ok"><Icon name="check" /><div style={{ flex: 1 }}><b>{`مفوَّض إلى ${o.toName || ''}`}</b>{`من ${h.fDateY(o.from)} إلى ${h.fDateY(o.until)}`}</div>
          <Btn act="deleg-new" className="btn sm">تعديل</Btn><Btn act="deleg-cancel" className="btn sm danger">إلغاء التفويض</Btn></div>
      ) : <Btn act="deleg-new" className="btn pri"><Icon name="plus" />تفويض صلاحياتي</Btn>}
      {d ? (
        <div className="alert warn" style={{ marginTop: 10 }}><Icon name="user" /><div style={{ flex: 1 }}><b>{`مفوَّض من ${d.byName || ''}`}</b>{`${h.roleName(d.role || '')} · من ${h.fDateY(d.from)} إلى ${h.fDateY(d.until)}`}</div>
          <Btn act="deleg-act" className="btn sm">{h.actingDeleg() ? 'الرجوع لحسابي' : 'العمل بالتفويض'}</Btn><Btn act="deleg-cancel" className="btn sm ghost">إنهاء</Btn></div>
      ) : null}
    </section>,
  );
}

/* ---------- users ---------- */
const noHotelWarn = (m: Member) => hqi().HOTEL_ROLES.includes(m.role) && !(m.hotels || []).length;

/** admin tools status and password-reset requests (legacy toolsCard) */
function ToolsCard() {
  const h = hqi();
  const ACC = h.ACC;
  useLayoutEffect(() => {
    if (ACC.tools !== undefined) return;
    ACC.tools = 'checking';
    h.adminCall('adminPing', {}).then(() => { ACC.tools = true; }).catch(() => { ACC.tools = false; }).finally(() => { if (h.cur === 'account') h.updateView(); });
  });
  const rr = ((h.RAW.resetRequests || []) as (Doc & { email?: string; at?: string })[]).slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  return gloss(
    <>
      {ACC.tools === false ? <div className="alert warn"><Icon name="lock" /><div><b>أدوات المسؤول غير متصلة</b>لتعيين كلمة مرور لموظف نسيها أو حذف حساب نهائياً، تأكّدي أن خدمة الرسائل تعمل من «الحساب ← الدخول والرسائل ← اختبار الاتصال».</div></div> : null}
      {rr.length ? (
        <section className="card"><h2><Icon name="lock" />طلبات استعادة كلمة المرور<span className="meta num">{rr.length}</span></h2>{rr.map((r) => {
          const mm = members().find((m) => !m.removed && (m.email || '').toLowerCase() === (r.email || '').toLowerCase());
          return (
            <div className="arow" style={{ cursor: 'default' }} key={r.id}>
              <span><Mix parts={[<b dir="ltr" key="e">{r.email}</b>, mm ? ` · ${mm.name || ''}` : ' · ', mm ? null : <span className="note" key="n">غير مسجّل في القائمة</span>]} /></span>
              <span className="row-btns">{mm ? <Btn act="mem-pass" data={{ id: mm.id }} className="btn sm pri">تعيين كلمة مرور</Btn> : null}<Btn act="rr-del" data={{ id: r.id }} className="btn sm">تم</Btn></span>
              <small className="num">{`${h.fDate(r.at || '')} ${h.fTime(r.at || '')}`}</small>
            </div>
          );
        })}</section>
      ) : null}
    </>,
  );
}

export function AccUsers() {
  const h = hqi();
  const ACC = h.ACC, ME = h.ME;
  const q = ACC.q.trim().toLowerCase(), h0 = h.accHotelOf(), rk = Object.keys(h.roleDefs());
  const all = members().filter((m) => !m.removed && h.inHotel(m, h0));
  const rows = all.filter((m) => (!ACC.role || m.role === ACC.role) && (!q || (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q) || (m.phone || '').includes(q)))
    .sort((a, b) => (rk.indexOf(a.role) + 1 || 99) - (rk.indexOf(b.role) + 1 || 99) || (a.name || '').localeCompare(b.name || '', 'ar'));
  const sel = rows.find((m) => m.id === ACC.usel) || rows[0];
  const st = (m: Member) => (m.active === false ? ['bad', 'موقوف'] : m.mustChange ? ['warn', 'بانتظار أول دخول'] : ['ok', 'نشط']);
  const pickGated = h.ROLE !== 'admin' && !h.canAct('user-pick');
  const hotelsCell = (m: Member) => ((m.hotels || []).length ? m.hotels!.map(h.hName).join('، ')
    : noHotelWarn(m) ? <span className="pill warn">كل الفنادق — اربطيه بفندقه من «تعديل»</span> : 'كل الفنادق');
  return gloss(
    <>
      <ToolsCard />
      <section className="card"><h2><Icon name="user" />{`مستخدمو ${h.accHotelName(h0)}`}<span className="meta num">{`${rows.length} من ${all.length}`}</span></h2>
        {rows.length ? (
          <div className="rl-wrap">
            <aside className="rl-side"><div className="rl-list" role="listbox" aria-label="المستخدمون">{rows.map((m, i) => {
              const [c, stl] = st(m);
              const many = (m.hotels || []).length > 1;
              return [
                i === 0 || rows[i - 1].role !== m.role
                  ? <div className="rl-gh" key={`g-${m.role}`}>{h.roleName(m.role)}<span className="num">{rows.filter((x) => x.role === m.role).length}</span></div> : null,
                <button type="button" className={`rl-item u-item${m.id === sel.id ? ' on' : ''}`} role="option" aria-selected={m.id === sel.id} data-act="user-pick" data-id={m.id} hidden={pickGated} key={m.id}>
                  <Av name={m.name || m.email} size={30} />
                  <span className="rl-n">
                    <span>{m.id === ME.id ? `${m.name || m.email || 'مستخدم'} ` : m.name || m.email || 'مستخدم'}{m.id === ME.id ? <em className="u-me">(أنتِ)</em> : null}</span>
                    <small><Mix parts={[m.dept || h.roleName(m.role), many && ' · ', many && <span className="num" key="n">{m.hotels!.length}</span>, many && ' فنادق', noHotelWarn(m) && ' · ', noHotelWarn(m) && <b style={{ color: '#B26A00' }} key="w">بدون فندق</b>]} /></small>
                  </span>
                  <i className={`rl-dot ${c}`} title={stl} />
                </button>,
              ];
            })}</div></aside>
            <div className="rl-detail">
              <div className="ud-head"><Av name={sel.name || sel.email} size={56} /><div>
                <h3>{sel.id === ME.id ? `${sel.name || 'مستخدم'} ` : sel.name || 'مستخدم'}{sel.id === ME.id ? <span className="chip">أنتِ</span> : null}</h3>
                <span className={`pill ${h.ROLE_PILL[sel.role] || 'neu'}`}>{h.roleName(sel.role)}</span>{' '}<span className={`pill ${st(sel)[0]}`}>{st(sel)[1]}</span>
              </div></div>
              <div className="ud-rows">
                <Kv k="البريد" v={<span dir="ltr">{sel.email || '—'}</span>} />
                <Kv k="الجوال" v={sel.phone ? <span dir="ltr">{sel.phone}</span> : '—'} />
                <Kv k="الفنادق" v={hotelsCell(sel)} />
                {sel.createdAt ? <Kv k="تاريخ الإضافة" v={h.fDateY(String(sel.createdAt).slice(0, 10))} /> : null}
              </div>
              <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
                <Btn act="mem-edit" data={{ id: sel.id }} className="btn sm pri"><Icon name="edit" />تعديل</Btn>
                <Btn act="mem-pass" data={{ id: sel.id }} className="btn sm"><Icon name="lock" />كلمة المرور</Btn>
              </div>
            </div>
          </div>
        ) : <div className="empty">{all.length ? 'لا يوجد مستخدمون مطابقون.' : `لا يوجد مستخدمون في ${h.accHotelName(h0)} بعد. اضغطي «إضافة مستخدم».`}</div>}
      </section>
    </>,
  );
}

/* ---------- roles and permissions ---------- */
function AccHotelBar() {
  const h = hqi();
  const h0 = h.accHotelOf(), all = members().filter((m) => !m.removed);
  const gated = h.ROLE !== 'admin' && !h.canAct('acc-h');
  const chip = (id: string, name: string, n: number) => (
    <button type="button" className={`ah-chip${id === h0 ? ' on' : ''}`} data-act="acc-h" data-h={id} aria-pressed={id === h0} hidden={gated} key={id}>
      <Icon name={id === '*' ? 'lock' : 'rounds'} /><span>{name}</span><b className="num">{n}</b>
    </button>
  );
  return gloss(
    <nav className="ah-bar" aria-label="الفنادق">
      {h.hotels().map((x) => chip(x.id, x.name, all.filter((m) => h.inHotel(m, x.id)).length))}
      {chip('*', 'الإدارة العامة · كل الفنادق', all.filter((m) => h.inHotel(m, '*')).length)}
    </nav>,
  );
}

export function AccRoles() {
  const h = hqi();
  const [rq, setRq] = useState('');
  const D = h.roleDefs(), roles = Object.keys(D), sel = h.ACC.rsel && D[h.ACC.rsel] ? h.ACC.rsel : roles[0], d = D[sel], mine = h.permsOf(sel), lock = sel === 'admin';
  const h0 = h.accHotelOf();
  const users = (r: string) => members().filter((m) => m.role === r && !m.removed && h.inHotel(m, h0));
  const us = users(sel);
  const pickGated = h.ROLE !== 'admin' && !h.canAct('role-pick');
  const hidden = h.rolesDoc().hidden || [];
  return gloss(
    <>
      <AccHotelBar />
      <p className="note" style={{ margin: '0 0 10px' }}>الأرقام والأسماء لـ<b>{h.accHotelName(h0)}</b>. صلاحيات كل دور موحّدة في كل الفنادق، وكل موظف يرى فندقه فقط.</p>
      <section className="card"><h2><Icon name="lock" />الصلاحيات حسب الدور<span className="meta num">{`${roles.length} دور`}</span><Btn act="role-new" className="btn sm pri" style={{ marginInlineStart: 'auto' }}><Icon name="plus" />إضافة دور</Btn></h2>
        <div className="rl-wrap"><aside className="rl-side">
          {roles.length > 6 ? <input id="rlQ" className="rl-q" type="search" placeholder="بحث عن دور" aria-label="بحث عن دور" value={rq} onChange={(e) => setRq(e.target.value)} /> : null}
          <div className="rl-list" role="listbox" aria-label="الأدوار">{roles.map((r) => (
            <button type="button" className={`rl-item${r === sel ? ' on' : ''}`} role="option" aria-selected={r === sel} data-act="role-pick" data-r={r} data-name={D[r].name} key={r}
              hidden={pickGated || (!!rq.trim() && !D[r].name.includes(rq.trim()))}>
              <i className={`rl-dot ${h.ROLE_PILL[r] || 'neu'}`} /><span className="rl-n">{D[r].name}{D[r].custom ? <small>مخصص</small> : null}</span><span className="rl-c num" title="المستخدمون">{users(r).length}</span>
            </button>
          ))}</div></aside>
          <div className="rl-detail">
            <div className="rl-head"><span className={`pill ${h.ROLE_PILL[sel] || 'neu'}`}>{d.name}</span><span className="note num">{`${us.length} مستخدم · ${lock ? 'كل الصلاحيات' : `${mine.length} من ${h.PERMS.length} صلاحية`}`}</span>
              <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Btn act={d.custom ? 'role-edit' : 'role-rename'} data={{ r: sel }} className="btn sm"><Icon name="edit" />تعديل الاسم والوصف</Btn>
                {['admin', 'quality'].includes(sel) ? null : <Act key={sel} act="role-del" data={{ r: sel }} className="btn sm danger" icon="trash" label="حذف الدور" />}
              </span>
            </div>
            {d.desc ? <p className="note" style={{ margin: '8px 0 12px' }}>{d.desc}</p> : null}
            {us.length ? <p className="rl-users">{us.slice(0, 8).map((m) => <span className="chip" key={m.id}>{m.name || m.email || ''}</span>)}{us.length > 8 ? <span className="note">{`و${us.length - 8} غيرهم`}</span> : null}</p> : null}
            <div className="rl-perms">{h.PERMS.map(([k, t]) => {
              const lv = lock || mine.includes(k) ? 'use' : h.viewOf(sel).includes(k) ? 'view' : '';
              return (
                <div className={`rl-p rl-lv${lock ? ' lock' : ''}${lv ? ' on' : ''}`} key={k}><span>{t}</span>
                  <span className="rl-seg" role="group" aria-label={t}>{([['', 'لا'], ['view', 'عرض'], ['use', 'استخدام']] as const).map(([v, l]) => (
                    <Btn act="perm-lvl" data={{ r: sel, p: k, v }} className={lv === v ? 'on' : ''} disabled={lock} aria-pressed={lv === v} key={v}>{l}</Btn>
                  ))}</span>
                </div>
              );
            })}</div>
            {lock ? <p className="note" style={{ margin: '10px 0 0' }}>صلاحيات مسؤول النظام ثابتة ولا تُعدّل.</p> : null}
            {!lock && h.rolePages(sel).length ? (
              <>
                <h3 style={{ margin: '16px 0 4px', fontSize: 15 }}>الصفحات الظاهرة لهذا الدور</h3>
                <p className="note" style={{ margin: '0 0 8px' }}>اضغطي الصفحة لإخفائها من قائمة موظفي هذا الدور أو إظهارها. الصلاحيات نفسها لا تتغير.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{h.rolePages(sel).map((k) => {
                  const off = h.roleHides(sel).includes(k);
                  return <Btn act="page-hide" data={{ r: sel, k }} className={`btn sm ${off ? '' : 'pri'}`} aria-pressed={!off} title={off ? 'مخفية — اضغطي لإظهارها' : 'ظاهرة — اضغطي لإخفائها'} key={k}>{`${off ? '✕ ' : '✓ '}${h.VIEWS[k].title}`}</Btn>;
                })}</div>
              </>
            ) : null}
          </div>
        </div>
        <div className="mfoot">
          <Btn act="perm-reset" className="btn sm">استعادة الصلاحيات الافتراضية</Btn>
          {hidden.length ? <Btn act="role-unhide" className="btn sm">استعادة الأدوار المحذوفة (<span className="num">{hidden.length}</span>)</Btn> : null}
        </div>
        <p className="note">لكل صلاحية ثلاث درجات: <b>لا</b> (لا تظهر صفحاتها)، <b>عرض</b> (يرى الصفحات والتقارير بدون إضافة أو تعديل أو إغلاق)، <b>استخدام</b> (يرى ويعمل). يتغير ذلك لموظفي هذا الدور مباشرة.</p>
        <p className="note">الصلاحيات مطبّقة على الخادم وليس على الشاشة فقط: مدير الفندق لا يستطيع قراءة بيانات فندق آخر أو تعديلها حتى لو حاول من خارج التطبيق.</p>
      </section>
    </>,
  );
}

/* ---------- hotels ---------- */
export function AccHotels() {
  const h = hqi();
  const all = [...(h.S.hotels as (Doc & { name: string; order?: number; archived?: boolean; waFrom?: string; callFrom?: string })[])].sort((a, b) => (a.order || 0) - (b.order || 0));
  return gloss(
    <section className="card"><h2><Icon name="rounds" />الفنادق<span className="meta"><Btn act="hotel-new" className="btn sm pri"><Icon name="plus" />إضافة فندق</Btn></span></h2>
      <div className="gvh">{all.map((x) => {
        const d = h.roundDayOf(x), n = h.RAW.complaints.filter((c) => c.hotel === x.id).length + h.RAW.audits.filter((a) => a.hotel === x.id).length;
        return (
          <div className={`gvh-c${x.archived ? ' off' : ''}`} key={x.id}>
            <div className="gvh-t"><b>{x.name}</b>{x.archived ? <span className="pill neu">متوقف</span> : <span className="pill ok">نشط</span>}</div>
            <div className="ud-rows">
              <Kv k="يوم الجولة الأسبوعية" v={d == null ? 'بدون جولة ثابتة' : h.WEEKDAYS[d]} />
              <Kv k="ملاحظة الجولة" v={h.roundNoteOf(x) || '—'} />
              <Kv k="رقم واتساب الفندق (الرسائل)" v={x.waFrom ? <span dir="ltr" className="num">{x.waFrom}</span> : 'الرقم العام'} />
              <Kv k="رقم مكالمات المجاملة" v={x.callFrom ? <span dir="ltr" className="num">{x.callFrom}</span> : '—'} />
              <Kv k="السجلات" v={<span className="num">{n}</span>} />
            </div>
            <div className="mfoot ld-acts"><Btn act="hotel-edit" data={{ id: x.id }} className="btn sm"><Icon name="edit" />تعديل</Btn><Btn act="hotel-toggle" data={{ id: x.id }} className="btn sm">{x.archived ? 'تفعيل' : 'إيقاف'}</Btn></div>
          </div>
        );
      })}</div>
      <p className="note" style={{ margin: '12px 0 0' }}>الفندق الموقوف يختفي من القوائم والمؤشرات والتقارير، وتبقى سجلاته محفوظة. الفندق الجديد يظهر تلقائياً في المؤشرات والتقارير، وتظهر جولته في «يومي» في اليوم المحدد.</p>
    </section>,
  );
}

/* ---------- change log (read-only) ---------- */
export function AccLog() {
  const h = hqi();
  const LOGV = h.LOGV;
  useLayoutEffect(() => { if (LOGV.rows === null && !LOGV.busy) void h.loadLogs(); });
  const q = LOGV.q.trim().toLowerCase();
  const rows = (LOGV.rows || []).filter((r: LogRow) => (!LOGV.col || r.col === LOGV.col) && (!q || (r.byName || '').toLowerCase().includes(q) || (r.summary || '').toLowerCase().includes(q)));
  const act: Record<string, [string, string]> = { create: ['أضاف', 'ok'], update: ['عدّل', 'neu'], delete: ['حذف', 'bad'] };
  const set = (k: 'col' | 'q', v: string) => { LOGV[k] = v; h.updateView(); };
  return gloss(
    <section className="card"><h2><Icon name="list" />سجل التعديلات<span className="meta num">{rows.length}</span><Btn act="log-reload" className="btn sm" style={{ marginInlineStart: 'auto' }}><Icon name="repeat" />تحديث</Btn></h2>
      <div className="filters" style={{ marginBottom: 10 }}>
        <label className="fld">النوع<select id="lgC" value={LOGV.col} onChange={(e) => set('col', e.target.value)}><option value="">الكل</option>{Object.entries(h.LOG_COLS).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select></label>
        <label className="fld">بحث (اسم أو نص)<input id="lgQ" value={LOGV.q} onChange={(e) => set('q', e.target.value)} /></label>
      </div>
      {LOGV.rows === null ? <div className="empty">جارٍ التحميل…</div> : rows.length ? (
        <div className="feed">{rows.map((r) => {
          const a = act[r.action] || [r.action, 'neu'];
          return (
            <div className="feed-i" key={r.id}><Av name={r.byName || '?'} size={32} /><div className="feed-b">
              <div className="feed-h"><b>{r.byName || ''}</b>{' '}<span className={`pill ${a[1]}`}>{a[0]}</span>{' '}<span className="chip">{h.LOG_COLS[r.col] || r.col}</span>{r.hotel ? <>{' '}<span className="note">{h.hName(r.hotel)}</span></> : null}<span className="feed-t num">{`${h.fDate(r.at)} · ${h.fTime(r.at)}`}</span></div>
              {r.summary ? <div className="feed-s">{r.summary}</div> : null}
            </div></div>
          );
        })}</div>
      ) : <div className="empty">لا توجد سجلات بعد. تُسجَّل كل إضافة وتعديل وحذف من الآن.</div>}
      <p className="note">السجل للقراءة فقط ولا يمكن تعديله أو حذفه، ويُظهر آخر 300 عملية.</p>
    </section>,
  );
}
