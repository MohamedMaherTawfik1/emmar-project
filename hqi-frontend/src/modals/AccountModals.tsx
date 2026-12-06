import { useLayoutEffect, useState } from 'react';
import { hqi, type Member } from '../bridge/hqi';
import { Icon } from '../components/Icon';

/*
 * Dialogs of «الإعدادات» (legacy memberForm, passForm, showCreds, roleForm, roleRenameForm, hotelForm, delegForm), with
 * the same markup and ids. The legacy function that opens each one still wires its submit handler right after, so
 * creating users, passwords, roles and hotels keeps one implementation.
 */

const Opts = ({ list }: { list: [string, string][] }) => <>{list.map(([v, t]) => <option value={v} key={v}>{t}</option>)}</>;

/* ---------- users ---------- */
export function MemberForm({ m, pass }: { m: Member | null; pass: string }) {
  const h = hqi();
  const isNew = !m, self = !!m && m.id === h.ME.id;
  const lists = (h.RAW.settings || []).find((x) => x.id === 'lists') as { depts?: string[] } | undefined;
  const depts = [...new Set([...h.DEPTS, ...(lists?.depts || [])])];
  return (
    <>
      <h3>{isNew ? 'إضافة مستخدم' : 'تعديل المستخدم'}</h3>
      <form id="mF" className="fgrid">
        <label className="fld">الاسم<input id="mN" required maxLength={60} defaultValue={m?.name || ''} placeholder="مثال: أحمد سالم" /></label>
        <label className="fld">البريد الإلكتروني<input id="mE" type="email" required dir="ltr" defaultValue={m?.email || ''} placeholder="name@hotel.com" /></label>
        <label className="fld">رقم الجوال (للدخول برمز واتساب/SMS)<input id="mPh" type="tel" dir="ltr" defaultValue={m?.phone || ''} placeholder="05xxxxxxxx" /></label>
        <label className="fld">الدور<select id="mR" disabled={self} defaultValue={m?.role || 'manager'}><Opts list={Object.entries(h.roleDefs()).map(([k, v]) => [k, v.name])} /></select></label>
        <label className="fld" id="mDw">القسم (تظهر بياناته في «لوحتي»)<select id="mD" defaultValue={m?.dept || ''}><Opts list={[['', '—'], ...depts.map((d) => [d, d] as [string, string])]} /></select></label>
        {isNew
          ? <label className="fld">كلمة مرور مؤقتة<span style={{ display: 'flex', gap: 6 }}><input id="mP" required minLength={8} dir="ltr" autoComplete="off" defaultValue={pass} style={{ flex: 1 }} /><button type="button" className="btn sm" data-act="mf-gen">توليد</button></span></label>
          : <label className="fld">الحالة<select id="mA" disabled={self} defaultValue={m!.active === false ? '0' : '1'}><Opts list={[['1', 'نشط'], ['0', 'موقوف']]} /></select></label>}
        <div className="fld full">الفنادق<HotelChips /></div>
        {isNew ? <label className="chk full"><input type="checkbox" id="mM" />إرسال رابط تعيين كلمة المرور إلى بريده أيضاً</label> : null}
        <div className="mfoot full"><button className="btn pri" type="submit">{isNew ? 'إنشاء الحساب' : 'حفظ'}</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
      {isNew ? null : (
        <div className="danger-zone"><h4><Icon name="lock" />إدارة الحساب</h4><div className="row-acts">
          <button className="btn sm" data-act="mem-pass" data-id={m!.id}><Icon name="lock" />تعيين كلمة مرور مؤقتة جديدة</button>{' '}
          <button className="btn sm" data-act="mem-reset" data-id={m!.id}><Icon name="mail" />إرسال رابط تعيين كلمة المرور</button>{' '}
          {self ? null : <button className="btn sm danger" data-act="mem-del2" data-id={m!.id}><Icon name="trash" />حذف الحساب نهائياً</button>}
        </div></div>
      )}
    </>
  );
}

/* the user's hotels (legacy paintH): «كل الفنادق» or some of them, kept in legacy ACC.fh; the legacy actions
   mf-all / mf-h change ACC.fh and call ACC.paintFH(), which redraws these chips */
function HotelChips() {
  const h = hqi();
  const [, paint] = useState(0);
  useLayoutEffect(() => {
    h.ACC.paintFH = () => paint((x) => x + 1);
    return () => { h.ACC.paintFH = undefined; };
  }, [h]);
  const fh = h.ACC.fh || [];
  return (
    <div className="hchips" id="mH">
      <button type="button" className={`hchip ${!fh.length ? 'on' : ''}`} data-act="mf-all">كل الفنادق</button>
      {h.hotels().map((x) => <button type="button" className={`hchip ${fh.includes(x.id) ? 'on' : ''}`} data-act="mf-h" data-h={x.id} key={x.id}>{x.name}</button>)}
    </div>
  );
}

export function MemberReactivated() {
  return (
    <>
      <h3>أُعيد تفعيل الحساب</h3><p>هذا البريد كان له حساب سابق، فأعدنا تفعيله بالدور والفنادق الجديدة.</p>
      <div className="alert warn"><Icon name="lock" /><div><b>كلمة المرور لم تتغير</b>يدخل الموظف بكلمة مروره القديمة. إن نسيها: فعّلي «أدوات المسؤول» ثم اضغطي «كلمة المرور» بجانب اسمه.</div></div>
      <div className="mfoot"><button className="btn pri" data-act="x">تم</button></div>
    </>
  );
}

export function MemberExists({ email }: { email: string }) {
  return (
    <>
      <h3>هذا البريد له حساب قديم</h3><p>البريد <b dir="ltr">{email}</b> مسجّل في Firebase من قبل (غالباً حُذف من القائمة فقط).</p>
      <p><b>الحل الأسهل:</b> فعّلي «أدوات المسؤول» مرة واحدة، وبعدها تعيد الإضافة الحساب تلقائياً بكلمة مرور جديدة.</p>
      <p><b>أو يدوياً الآن:</b> افتحي console.firebase.google.com ← مشروع emaar-quality ← Authentication ← Users ← ابحثي عن البريد ← احذفيه، ثم أضيفي الموظف من جديد.</p>
      <div className="mfoot"><button className="btn pri" data-act="x">فهمت</button></div>
    </>
  );
}

export function PassForm({ m, pass }: { m: Member; pass: string }) {
  return (
    <>
      <h3>{`تعيين كلمة مرور مؤقتة: ${m.name || m.email}`}</h3>
      <p className="note" style={{ marginTop: 0 }}>تُستبدل كلمة المرور الحالية فوراً، ويُطلب من الموظف تغييرها عند الدخول.</p>
      <label className="fld">كلمة المرور المؤقتة<span style={{ display: 'flex', gap: 6 }}><input id="npP" minLength={8} dir="ltr" defaultValue={pass} style={{ flex: 1 }} /><button type="button" className="btn sm" data-act="np-gen">توليد</button></span></label>
      <div className="mfoot"><button className="btn pri" data-act="np-save" data-id={m.id}><Icon name="lock" />تعيين كلمة المرور</button><button className="btn" data-act="x">إلغاء</button></div>
      <p className="note" id="npS" style={{ margin: '8px 0 0' }} />
    </>
  );
}

/** the sign-in details to hand to a new user (legacy showCreds) */
export function Creds({ name, email, pass, title }: { name: string; email: string; pass: string; title?: string }) {
  const h = hqi();
  const reset = title === 'reset';
  const text = `مرحباً ${name}،\n${reset ? 'أُعيد تعيين كلمة المرور لحسابك' : 'أُنشئ لك حساب'} في «${h.appName()}».\nالرابط: ${location.origin}\nالبريد: ${email}\nكلمة المرور المؤقتة: ${pass}\nسيُطلب منك تغيير كلمة المرور عند أول دخول.`;
  return (
    <>
      <h3>{reset ? 'أُعيد تعيين كلمة المرور' : 'أُنشئ الحساب'}</h3><p className="note" style={{ marginTop: 0 }}>أرسلي هذه البيانات للموظف. لن تظهر كلمة المرور مرة أخرى.</p>
      <textarea className="mail" id="m_mail" style={{ minHeight: 170 }} defaultValue={text} />
      <div className="mfoot">
        {h.OTPCFG.mail ? <button className="btn gold" data-act="cred-email" data-to={email}><Icon name="mail" />إرسال بالإيميل</button> : null}
        <button className="btn pri" data-act="copy-mail"><Icon name="copy" />نسخ البيانات</button><button className="btn" data-act="x">تم</button>
      </div>
    </>
  );
}

/* ---------- roles ---------- */
export function RoleRenameForm({ r }: { r: string }) {
  const h = hqi();
  const d = h.roleDefs()[r], base = h.ROLE_DEF[r];
  return (
    <>
      <h3><Icon name="edit" />تعديل مسمى الدور</h3>
      <form id="rnF" className="fgrid">
        <label className="fld full">المسمى<input id="rnN" required maxLength={40} defaultValue={d.name} /></label>
        <label className="fld full">الوصف<textarea id="rnD" maxLength={240} rows={3} defaultValue={d.desc || ''} /></label>
        <p className="note full" style={{ margin: 0 }}>{`المسمى الأصلي: ${base.name}. يتغير الاسم في كل الموقع والتقارير، وتبقى الصلاحيات كما هي.`}</p>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><button className="btn" type="button" id="rnR">استعادة المسمى الأصلي</button></div>
      </form>
    </>
  );
}

export function RoleForm({ r }: { r?: string }) {
  const h = hqi();
  const d = r ? h.roleDefs()[r] : null, cur0 = r ? h.permsOf(r) : ['complaints', 'reviews'];
  return (
    <>
      <h3>{r ? `تعديل الدور: ${d!.name}` : 'إضافة دور جديد'}</h3>
      <form id="rlF" className="fgrid">
        <label className="fld">اسم الدور<input id="rlN" required maxLength={40} defaultValue={d?.name || ''} placeholder="مثال: رئيس قسم الصيانة" /></label>
        <label className="fld">وصف مختصر<input id="rlD" maxLength={120} defaultValue={d?.desc === 'دور مخصص' ? '' : d?.desc || ''} placeholder="ماذا يعمل هذا الدور؟" /></label>
        <div className="fld full"><span>الصلاحيات (تظهر له الصفحات المرتبطة بها فقط)</span>
          <div className="perm-pick">{h.PERMS.map(([k, t]) => <label className="pchk" key={k}><input type="checkbox" value={k} defaultChecked={cur0.includes(k)} /><span>{t}</span></label>)}</div></div>
        <label className="fld full" id="rlDw">القسم الذي يرد على ملاحظاته<select id="rlDp" defaultValue={(d as { dept?: string } | null)?.dept || ''}><Opts list={[['', '—'], ...h.DEPTS.map((x) => [x, x] as [string, string])]} /></select></label>
        <p className="note full" style={{ margin: 0 }}>بعد الحفظ اختاري هذا الدور للموظف من «المستخدمون ← تعديل»، وحدّدي فندقه.</p>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ الدور</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {r ? <button className="btn danger" type="button" data-act="role-del" data-r={r}><Icon name="trash" />حذف الدور</button> : null}</div>
      </form>
    </>
  );
}

/* ---------- hotels ---------- */
type Hotel = { id?: string; name: string; email?: string; aliases?: string; waFrom?: string; callFrom?: string; roundDay?: number | null; roundNote?: string };
export function HotelForm({ h: x, isNew }: { h: Hotel; isNew: boolean }) {
  const h = hqi();
  const d = isNew ? null : h.roundDayOf(x as never);
  const hint = (t: string, s: string) => <span>{`${t} `}<small>{s}</small></span>;
  return (
    <>
      <h3>{isNew ? 'إضافة فندق جديد' : 'تعديل الفندق'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld full">اسم الفندق<input id="h_n" required maxLength={60} defaultValue={x.name} placeholder="مثال: فندق البحر" /></label>
        <label className="fld">يوم الجولة الأسبوعية<select id="h_d" defaultValue={d == null ? '' : String(d)}><Opts list={[['', 'بدون جولة ثابتة'], ...[0, 1, 2, 3, 4].map((i) => [String(i), h.WEEKDAYS[i]] as [string, string])]} /></select></label>
        <label className="fld">ملاحظة الجولة (اختياري)<input id="h_t" maxLength={80} defaultValue={isNew ? '' : h.roundNoteOf(x as never)} placeholder="مثال: التركيز على المسبح" /></label>
        <label className="fld full">{hint('إيميل الفندق', '(تُحوَّل إليه شكاوى وزارة السياحة وتنبيهات المهلة. يمكن أكثر من إيميل بفاصلة)')}<input id="h_em" dir="ltr" maxLength={300} defaultValue={x.email || ''} placeholder="gm@hotel.com, quality@hotel.com" /></label>
        <label className="fld full">{hint('أسماء أخرى للفندق', '(كما قد تكتبها الوزارة، ليعرفه الذكاء الاصطناعي. افصلي بفاصلة)')}<input id="h_al" maxLength={300} defaultValue={x.aliases || ''} placeholder="مثال: Grand Hotel Makkah، جراند مكة" /></label>
        <label className="fld full">{hint('رقم واتساب الفندق', '(تُرسل منه رسائل نزلاء هذا الفندق، ويجب أن يكون مربوطاً في YCloud. اتركيه فارغاً لاستخدام الرقم العام)')}<input id="h_wa" dir="ltr" maxLength={20} defaultValue={x.waFrom || ''} placeholder="0535337793" /></label>
        <label className="fld full">{hint('رقم مكالمات المجاملة', '(الرقم اللي يتصل منه موظفو الفندق بالنزلاء. يظهر لهم في نموذج المكالمة مع زر اتصال)')}<input id="h_cc" dir="ltr" inputMode="tel" maxLength={20} defaultValue={x.callFrom || ''} placeholder="0125xxxxxx" /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- delegation ---------- */
type Person = { uid: string; name: string; role: string; dept?: string; busy?: string };
export function DelegForm({ people }: { people: Person[] }) {
  const h = hqi();
  const o = (h.delegOut() || {}) as { to?: string; from?: string; until?: string };
  const M = h.MEMBER!;
  return (
    <>
      <h3><Icon name="user" />تفويض صلاحياتي</h3>
      <form id="frm" className="fgrid">
        <label className="fld full">المفوَّض إليه<select id="dg_to" required defaultValue={people.some((x) => x.uid === o.to) ? o.to : ''}><option value="">— اختاري —</option>
          {people.map((x) => <option value={x.uid} disabled={!!x.busy} key={x.uid}>{`${x.name} · ${h.roleName(x.role)}${x.dept ? ` · ${x.dept}` : ''}${x.busy ? ` (مفوَّض من ${x.busy})` : ''}`}</option>)}</select></label>
        <label className="fld">من تاريخ<input type="date" id="dg_f" required defaultValue={o.from || h.today()} /></label>
        <label className="fld">إلى تاريخ<input type="date" id="dg_u" required defaultValue={o.until || h.ymd(h.addDays(h.NOW, 7))} /></label>
        <p className="note full" style={{ margin: 0 }}>{`ينتقل للزميل: ${h.roleName(M.role)}${M.dept ? ` · قسم ${M.dept}` : ''} · ${M.hotels?.length ? M.hotels.map(h.hName).join('، ') : 'كل الفنادق'}. أقصى مدة 90 يوماً. حسابك يبقى يعمل كالمعتاد.`}</p>
        <p className="auth-err full" id="dg_e" />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ التفويض</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}
