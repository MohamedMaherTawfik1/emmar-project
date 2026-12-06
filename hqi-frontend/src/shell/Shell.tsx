import { memo } from 'react';
import { hqi } from '../bridge/hqi';
import { PageHost } from './Pages';
import { Clock, Nav, Notice, Prefs, Sync, Ver, Who } from './Rail';
import { ready, useAuthMode, usePart, useScreen } from './store';

/*
 * The page around the screens (was legacy/markup.html): the loading screen, the sign-in screen with its forms, the
 * «setup incomplete» message, and the app (rail + page). Which one shows, and which sign-in form is open, is React
 * state (legacy showScreen / authMode call window.__hqiShell). The fields themselves are not controlled by React:
 * the legacy sign-in code reads them, clears them, and shows its own steps inside the forms (the code field after
 * «إرسال الرمز», the password step of «استعادة كلمة المرور»), exactly as before.
 */

const S = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Svg = ({ w = 1.7, children }: { w?: number; children: React.ReactNode }) => (
  <svg className="i" viewBox="0 0 24 24" {...S} strokeWidth={w}>{children}</svg>
);
const Mail = () => <Svg><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></Svg>;
const Lock = () => <Svg><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></Svg>;
const LockDot = () => <Svg><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.2" /></Svg>;
const Phone = () => <Svg><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18h2" /></Svg>;
const User = () => <Svg><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Svg>;
const Ic = ({ children }: { children: React.ReactNode }) => <span className="ic">{children}</span>;

/** the HQI word mark, in its sizes */
function Lockup({ size, tag }: { size: string; tag?: boolean }) {
  return (
    <div className={`hq-lock ${size}`} dir="ltr">
      <span className="hq-row"><b className="hq-name">HQI</b><span className="hq-emb" role="img" aria-label="HQI" /></span>
      <span className="hq-full">Hospitality Quality Intelligence</span>
      {tag ? <><span className="hq-tag">Excellence in Every Stay</span><span className="hq-pil">INSPECT • MONITOR • IMPROVE • EXCEL</span></> : null}
    </div>
  );
}

const Boot = memo(function Boot({ hidden }: { hidden: boolean }) {
  return (
    <div id="boot" className="auth" hidden={hidden}>
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="brand" style={{ justifyContent: 'center' }}><Lockup size="hq-boot" /></div>
        <p id="bootMsg" style={{ margin: 0 }}>جارٍ التحميل…</p>
        <p id="bootErr" className="auth-err" style={{ fontSize: '12.5px', direction: 'ltr' }} />
        <button className="btn pri" id="bootRetry" hidden onClick={() => location.reload()}>إعادة المحاولة</button>
      </div>
    </div>
  );
});

/* ---------- sign-in ---------- */
function LoginForm({ hidden }: { hidden: boolean }) {
  usePart('auth');
  const cfg = ready() ? (hqi() as { OTPCFG?: { on?: boolean; mail?: boolean } }).OTPCFG : null;
  return (
    <form id="loginF" noValidate hidden={hidden}>
      <label className="ifld"><Ic><Mail /></Ic><input id="lgE" type="email" placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني" required autoComplete="username" dir="ltr" /></label>
      <label className="ifld"><Ic><LockDot /></Ic><input id="lgP" type="password" placeholder="كلمة المرور" aria-label="كلمة المرور" required autoComplete="current-password" dir="ltr" /></label>
      <button className="btn pri go" type="submit">
        <Svg w={1.8}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></Svg><span>دخول</span>
      </button>
      <div className="or"><span>أو</span></div>
      <div className="links"><a role="button" tabIndex={0} data-act="auth-mode" data-m="forgot">نسيت كلمة المرور؟</a></div>
      <button className="btn go2" type="button" id="otpLink" data-act="auth-mode" data-m="otp" hidden={!cfg?.on}>الدخول برمز يصل على جوالك</button>
      <button className="btn go2" type="button" id="mailLink" data-act="auth-mode" data-m="otpmail" hidden={!cfg?.mail}>الدخول برمز يصل على إيميلك</button>
    </form>
  );
}

/** a code by phone (WhatsApp / SMS) or by email: the same form, its words follow the way the code is sent */
function OtpForm({ mode }: { mode: string }) {
  const on = mode === 'otp' || mode === 'otpmail', em = mode === 'otpmail';
  return (
    <form id="otpF" hidden={!on} noValidate>
      <h2 id="otpH">{em ? 'الدخول برمز على الإيميل' : 'الدخول برمز على الجوال'}</h2>
      <p className="note" style={{ margin: 0 }} id="otpHint">{em ? 'اكتب بريدك المسجّل في المنصة، وسيصلك رمز دخول من 6 أرقام.' : 'اكتب رقم جوالك المسجّل، وسيصلك رمز دخول على واتساب أو برسالة نصية.'}</p>
      <label className="ifld"><Ic><Phone /></Ic><input id="otpP" type={em ? 'email' : 'tel'} placeholder={em ? 'البريد الإلكتروني' : 'رقم الجوال 05xxxxxxxx'} aria-label={em ? 'البريد الإلكتروني' : 'رقم الجوال'} dir="ltr" autoComplete={em ? 'email' : 'tel'} /></label>
      <label className="ifld" id="otpCW" hidden><Ic><Lock /></Ic><input id="otpC" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="الرمز المرسل إليك" aria-label="رمز التحقق" dir="ltr" /></label>
      <button className="btn pri go" type="submit" id="otpBtn"><span>إرسال الرمز</span></button>
      <div className="links"><a role="button" tabIndex={0} data-act="auth-mode" data-m="login">الدخول بكلمة المرور</a></div>
    </form>
  );
}

const ForgotForm = memo(function ForgotForm({ hidden }: { hidden: boolean }) {
  return (
    <form id="forgotF" hidden={hidden} noValidate>
      <h2>استعادة كلمة المرور</h2>
      <p className="note" style={{ margin: 0 }} id="fgHint">اكتب بريدك المسجّل، وسيصلك رمز من 6 أرقام. بعدها تختار كلمة مرور جديدة وتدخل مباشرة.</p>
      <label className="ifld"><Ic><Mail /></Ic><input id="fgE" type="email" placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني" dir="ltr" autoComplete="email" /></label>
      <div id="fgStep2" hidden style={{ display: 'grid', gap: 10 }}>
        <label className="ifld"><Ic><Lock /></Ic><input id="fgC" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="الرمز الذي وصلك" aria-label="الرمز" dir="ltr" /></label>
        <label className="ifld"><Ic><Lock /></Ic><input id="fgP" type="password" placeholder="كلمة المرور الجديدة" aria-label="كلمة المرور الجديدة" autoComplete="new-password" dir="ltr" /></label>
        <label className="ifld"><Ic><Lock /></Ic><input id="fgP2" type="password" placeholder="تأكيد كلمة المرور الجديدة" aria-label="تأكيد كلمة المرور الجديدة" autoComplete="new-password" dir="ltr" /></label>
        <ul className="pw-rules" id="fgRules" />
      </div>
      <button className="btn pri go" type="submit" id="fgBtn"><span>إرسال الرمز</span></button>
      <div className="links fg-links">
        <a role="button" tabIndex={0} data-act="fg-via" id="fgVia" hidden>استلام الرمز على الجوال بدل الإيميل</a>{'\n        '}
        <a role="button" tabIndex={0} data-act="fg-admin">ما وصلني الرمز؟ اطلب المساعدة من مسؤول النظام</a>{'\n        '}
        <a role="button" tabIndex={0} data-act="auth-mode" data-m="login">العودة لتسجيل الدخول</a>
      </div>
    </form>
  );
});

const FirstForm = memo(function FirstForm({ hidden }: { hidden: boolean }) {
  return (
    <form id="firstF" hidden={hidden}>
      <h2>إنشاء حساب مسؤول النظام</h2>
      <p className="note" style={{ margin: 0 }}>هذه أول مرة يُفتح فيها الموقع. الحساب الذي تنشئه الآن يصبح مسؤول النظام، ولن تظهر هذه الشاشة مرة أخرى.</p>
      <label className="ifld"><Ic><User /></Ic><input id="ftN" type="text" placeholder="الاسم" aria-label="الاسم" required maxLength={60} /></label>
      <label className="ifld"><Ic><Mail /></Ic><input id="ftE" type="email" placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني" required autoComplete="username" dir="ltr" /></label>
      <label className="ifld"><Ic><LockDot /></Ic><input id="ftP" type="password" placeholder="كلمة المرور: 8 أحرف فيها كبير وصغير ورقم" aria-label="كلمة المرور: 8 أحرف فيها حرف كبير وحرف صغير ورقم" required autoComplete="new-password" dir="ltr" /></label>
      <label className="ifld"><Ic><LockDot /></Ic><input id="ftP2" type="password" placeholder="تأكيد كلمة المرور" aria-label="تأكيد كلمة المرور" required autoComplete="new-password" dir="ltr" /></label>
      <button className="btn pri go" type="submit"><span>إنشاء الحساب</span></button>
    </form>
  );
});

function Auth({ hidden }: { hidden: boolean }) {
  const mode = useAuthMode();
  return (
    <div id="auth" className="auth" hidden={hidden}>
      <div className="auth-side auth-r" aria-hidden="true" />
      <div className="auth-prefs" id="authPrefs"><Prefs /></div>
      <div className="auth-card">
        <div className="auth-logo"><Lockup size="hq-big" tag /></div>
        <LoginForm hidden={mode !== 'login'} />
        <OtpForm mode={mode} />
        <ForgotForm hidden={mode !== 'forgot'} />
        <FirstForm hidden={mode !== 'first'} />
        <p className="auth-err" id="authErr" role="alert" /><p className="auth-ok" id="authOk" role="status" />
        <Ver className="app-ver" />
      </div>
      <div className="auth-tag"><b>نصنع معايير الضيافة</b><span data-notr="">CRAFTING HOSPITALITY STANDARDS</span></div>
    </div>
  );
}

const SetupMsg = memo(function SetupMsg({ hidden }: { hidden: boolean }) {
  return (
    <div id="setupMsg" className="setup-msg" hidden={hidden}><div className="card"><h2>إعداد الموقع غير مكتمل</h2>
      <p>أضيفي إعدادات مشروع Firebase في الملف <b dir="ltr">firebase-config.js</b> ثم ارفعي الموقع مرة أخرى. الخطوات في ملف <b>setup-guide-ar.md</b>.</p></div></div>
  );
});

/* ---------- the app: rail + page ---------- */
const Rail = memo(function Rail() {
  return (
    <aside className="rail" aria-label="القائمة">
      <div className="brand rail-brand"><Lockup size="hq-rail" /></div>
      <nav className="nav" id="nav"><Nav /></nav>
      <div className="rail-foot">
        <Clock />
        <div id="who" className="rf-user"><Who /></div>
        <div className="rf-bar"><Sync /><div className="prefs" id="prefs"><Prefs /></div></div>
        <Ver className="rf-ver" as="div" />
      </div>
    </aside>
  );
});

/** #view holds the page (src/shell/Pages.tsx); #modalRoot is filled by the dialogs' own root */
const Main = memo(function Main() {
  return <main><div id="notice"><Notice /></div><div className="wrap" id="view"><PageHost /></div></main>;
});

export function Shell() {
  const screen = useScreen();
  return (
    <>
      <Boot hidden={screen !== 'boot'} />
      <Auth hidden={screen !== 'login'} />
      <SetupMsg hidden={screen !== 'setup'} />
      <div className="app" hidden={screen !== 'app'}><Rail /><Main /></div>
      <ModalRoot />
    </>
  );
}
const ModalRoot = memo(function ModalRoot() { return <div id="modalRoot" />; });
