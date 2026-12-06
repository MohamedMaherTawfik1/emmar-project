/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Start-up of the app's logic (what was left of the legacy app.legacy.js, in the same order): the first values of the
 * shared variables, the page-wide event listeners (the click, change and submit handlers behind every data-act
 * button), choosing the page to start (the department reply page, a video link, a guest page, or the app), and the
 * bridge React reads (window.HQI). src/App.tsx imports this module once the shell, the dialogs and the data layer are
 * in place, as it used to load the legacy script.
 */

import { RAW, S, winAll } from '../data/collections';
import { state as ST } from '../data/session';
import { ACC, ACC_GROUPS, ACC_SECTIONS, ALL_P, HOTEL_ROLES, LOGV, LOG_COLS, MINE, PERMS, PERM_GROUPS, PW_RULES, ROLE_DEF, ROLE_PILL, ROOMS_ONLY, accHotelName, accHotelOf, accMainFill, accStaticBind, accStaticFill, accTabs, accTilesHtml, auditWaitingAfter, audrUse, can, canAct, canSee, capaBy, checkWorker, dbBack, dbCopy, dbGo, dbProgGet, dbStat, fMB, filesMigrate, formVisible, inHotel, isQualityLead, listsRead, listsRedraw, loadLogs, loadUsage, normPw, permsOf, pwMissing, pwMsg, railSettings, recreateGuide, recreateUser, roleDefs, roleHides, roleName, rolePages, rolesDoc, roundFollowUps, scanPhotos, soprOn, toReview, usageEst, viewOf } from './accounts';
import { AIC, AIQ, AI_AGENTS, agentOn, aiAutoOn, aiBox, aiCfg, aiChatOpen, aiLogModal, aiOn, aiPilot, aiTodayCard, aicAgent, aicAsk, aicFacts, aicLog, aicRec, aicRender, pilotStats, scoreCls } from './ai';
import { AI, aiDocForm, aiRevForm, aiRun, aiSave, aiSnapSave, ciForm, ciSave } from './aiFiles';
import { AUR, aurAudits, aurCapa, aurCl, aurSopOnly, ownRounds, sopMatrixHtml } from './audits';
import { APP_VER, BG_OPTS, DEFAULT_APP_NAME, DEFAULT_BRAND_NAME, DEFAULT_LOGO, DEFAULT_SIGN_TITLE, L, LANG, appName, applyBranding, brandLogo, brandLogoTSync, brandName, checkNewBuild, dayDiff, dur, fDate, fDateY, fLong, fTime, idleCheck, idleMark, isDark, isIOS, isStandalone, newId, nextWorkday, renderPrefs, repLogo, safeLogout, signTitle, startDmy, startTranslator, toggleLang, toggleTheme, trText } from './base';
import { XC_AUTH, XC_OPEN, XC_SRC, XC_ST, XV, ciMapForm, ciMapGo, fDT, xcAuth, xcCfg, xcCfgForm, xcDeadline, xcForm, xcFwdForm, xcIsMgr, xcLogE, xcOnTime, xcRows, xcState, xcXlsx, yes } from './complaints';
import { DF, deptReplyForm, deptReplySave, deptRevItems, dfFolders, myDept, myDeptComplaints, myDeptItems, myDeptRca, myDeptReviews, rcaDept, rcaDeptForm, rcaDeptSave } from './dept';
import { DAY_BASE, DUE_OPTS, PLATFORMS, RV_FU, WEEKDAYS, aState, blocksFor, byLine, cState, dayPlan, dueTxt, fuTxt, hName, hotels, isNeg, monthName, oneHotelTidy, openC, overdueA, overdueC, overdueUnesc, planForm, repeatAlerts, roundDayOf, roundNoteOf, t12, toMin, unreplied, verifyDue } from './domain';
import { find } from './events';
import { $, IC, esc, icon, pad, parseD, today, ymd } from './format';
import { GLOSS, glossify } from './glossary';
import { CAT_KW, GV, SRC_KEYS, SRC_OPEN, SV_SRC, gvPdf, gvXlsx, gvrForm, gvrSend, npsOf, pfWhy, srcLbl, srcMatch, srcName, srcRead, srcToggle, svSrc } from './guestVoice';
import { CCV, CC_DEPT, CC_NOANS, CC_ON, CC_OPEN, CC_SRC, IH, MSGQ, MSG_LANGS, MSG_MAX, MSG_PF, MV, SIGN, auditPdfBlob, bkAll, bkRecords, bookingFile, capaAddPhotos, capaAddVideo, capaCur, capaForm, capaPhotosHtml, ccForm, ccRows, ccState, ccXlsx, closeComplaint, closeDay, complaintForm, defScale, emailModal, escalateCapa, escalateComplaint, gwForm, gwRanges, gwSend, hNums, hotelOf, ihBind, ihCalls, ihCard, ihCcSrc, ihEditForm, ihFull, ihImportForm, ihJobs, ihLeft, ihMiss, ihRows, ihSave, kiForm, kiSave, mgForm, mgSave, mrForm, mrSaveCfg, mrSend, msgAll, msgCheckWa, msgDue, msgFmtN, msgForm, msgLangName, msgPending, msgReplySet, msgState, msgTplForm, msgTpls, msgWaOne, msgXlsx, paintCapaPhotos, pfEach, pubForm, pubFrom, pubMine, pubPdf, pubView, reviewForm, scoreTxt, sendToDept, walkPdf, wkSend } from './guests';
import { KPIS, cCloseEst, capaCloseDay, deltaTxt, evalKpi, fmtV, inM, kSlaRows, kpiMonths, kpiOn, kpiStart, kudosHtml, optBind, optData, optRender, optSave, optShell, optXlsx, pfBreakHtml, r1, shiftMonth, slaListHtml, staffNames } from './kpi';
import { C_OPEN, C_TAL, DEF_REQ_TYPES, DEPT_SELS, GUEST_SAT, RC_COMP, REQ_TYPES, SHIFTS, adminCall, applyLists, backupData, cDeleteMany, cDept, cFiltered, cTallyBase, cTallyHtml, canAddDept, canDelC, closeModal, delegCancel, delegForm, hotelForm, importData, mePrefsRows, memberForm, opt, otpCfgFrom, passForm, purgeData, roleForm, roleRenameForm, roomN, shiftOf, showCreds, tempPass, toast, worker } from './messaging';
import { F, FIELD, NAV_GROUPS, V, VIEWS, aiFab, fieldNotes, firstView, focusCard, fullRender, header, hubOn, mobMain, moreSheet, navCounts, navHidden, renderNav, tFolded, tickClock, updateView, viewAllowed } from './nav';
import { CMP, CMP_TYPES, DV, INC_SEV, INC_ST, INC_TYPES, LF_KEEP, LF_ST, SUP_CATS, SUP_CRIT, WV, cmpForm, cmpNext, cmpState, cmpType, docForm, docOpen, incForm, lfForm, quizForm, sevCls, supAvg, supEval, supForm, supGrade, woForm, woState } from './operations';
import { WHY_Q, followSop, followTrn, rcaAutoScan, rcaForm, rcaProb, rcaRepeats, rcaSource, rcaState, sopUpdates, trnFrom } from './rca';
import { AIR, AI_REPORTS, GR_OK, LIBS, LIB_SRI, PUB_AUD, REP, REP_HUB, airBuild, airPaper, airTab, airXlsx, canPub, ccData, cwDay, cwForm, cwManForm, cwPdf, cwPlanXlsx, cwPptx, cwRange, cwRoomN, cwSend, doPrint, exportMenu, exportPage, exportPdf, exportXlsx, fitPapers, grData, htmlToDocx, loadLib, mineHtml, monthlyData, monthlyHtml, nodesToPdf, opsData, papersToDocHtml, pfList, pfOpen, pfXlsx, repHToggle, repHs, repName, slaStats, weekSun, weeklyData, weeklyHtml, withBusy, withRepHotels } from './reports';
import { GT, GUEST, PF_CATS, PF_RULE, PF_TYPICAL, RVSEL, RVX, RV_DEF, RW, W, WALK_AREAS, WALK_POS, WALK_TYPES, badImpactAlerts, canWalk, countBy, effTxt, fState, fmtCh, fmtDays, guestBoot, guestUrl, gwPdf, gwPlanXlsx, gwPptx, impactRows, lockupSrc, paintQrs, paintWalk, pctS, pendingHotels, pfEtaTxt, pfImpact, pfPeriod, pfWeekCard, qrCodesHtml, ratingGoals, rdForm, reviewLinks, rgCalc, rgForm, rgRows, rgSave, rgTabs, rvLinksForm, rvLinksSave, rvStat, rvWeeks, rvXlsx, rwForm, rwPdf, rwXlsx, sentOf, sentimentCard, snapAi, snapAt, snapForm, snapSave, snapSaveDays, snapsOf, topicsOf, walkItems, walkNewForm, walkOf, walkStats, wkLabel, wkRange } from './reviews';
import { AVTOK, BLDG_SVG, KIND_LBL, LSEP, PLAN, QC_TYPES, RM_PF, SOPF, SOP_EVERY, SOP_REDO, SOP_TARGET, VID, WALKTOK, answer, auDeleteMany, auditExport, auditPreview, avBoot, bossCfg, calc, canAfter, curAudit, cwSat, fPct, finishAudit, freshRun, gradeCls, gradeLbl, itemBody, itemMap, leaveAudit, loadPhotoData, mrData, mrPapers, mrPdf, myScheds, nextCapaNo, openAudit, openEditor, paintReviewQueue, pctOf, renderEditor, reportText, resCls, resLabel, roundsResume, runCan, runItems, saveEditor, saveFields, scaleOf, schState, schedCard, schedForm, schedStart, setItemDept, setItemDue, sopAudits, sopCls, sopForm, sopLate, sopPct, sopPlan, sopRoles, sopRows, sopSchedule, startAudit, syncEditor, vidPartDb, vidPlay, walkAiForm, walkAiSave, walkForm, walkLinkFor, walkPptx, walkReplyBoot, walkSendForm, walkSendGo } from './rounds';
import { DIAG, PHOTOS, PIXEL, actingDeleg, authChanged, del, delegIn, delegOut, demoCfg, demoOpen, foCard, foSees, foSend, guestNoCard, initStore, patch, photoSrc, photoUrl, save, saveFile, scheduleUpdate, uploadPhoto, uploadVideo } from './session';
import { FG, authMode, authMsg, bindAuth, forgotAskAdmin, forgotPaint } from './signin';
import { G } from './state';
import { FREQ, MONTHS_AR, MT, addDays, mtDue, mtState, mtWhen, myTasks, perId, periodicCard, periodicOn } from './tasks';
import { DEF_DEPTS, DEPTS, DOC_ST, DR_CLS, SOPR, SOPR_PH, TFL, TRF, TRN, TRN_LV, TRN_METHODS, TRN_TEAM, TRR, WO_CATS, WO_PRI, WO_ST, dpAddForm, dpForm, drDecide, drForm, drHtml, drList, homeGroups, homeStats, improvement, lastSopAudit, mtForm, mtImport, mtToggle, myTasksCard, signed, soprForm, soprList, soprMine, soprPptx, tpDone, tpFold, tpForm, tpImport, tpIsDone, tpItem, tpRep, tpReport, tpRows, tpSend, tpSent, tpState, tpTitle, trainingForm, trfCerts, trfMine, trnAgreeBlob, trnCertView, trnCfg, trnCfgForm, trnDPaths, trnDevHtml, trnEng, trnMgr, trnNorm, trnPath, trnPathOf, trnPathTable, trnPeople, trnProfile, trnProg, trnPts, trnSendAgreements, trnStageForm, trnStages, trplanHtml, trrPaper } from './training';
import { CAPA_SRC, LD, capaOk, capaSrc, photoView, pwEyes } from './ui';

G.NOW = new Date();
G.BRAND = (() => { try { return JSON.parse(localStorage.getItem('qa-brand')) || {}; } catch { return {}; } })();
/* the company logo in reports: its plain background (white, or one flat colour taken from the corners) is made transparent,
   so the logo sits straight on the report page. Worked out once per logo. */
G.REP_LOGO = { src:'', out:'', p:null };
G.IDLE_AT = 0;
['pointerdown', 'keydown'].forEach((ev?: any) => document.addEventListener(ev, idleMark, { passive:true, capture:true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) idleCheck(); });
setInterval(idleCheck, 10 * 6e4);
// Installable app (PWA) + offline shell
G.INSTALL_EVT = null;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/web\.app$|firebaseapp\.com$/.test(location.hostname))
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch((e?: any) => console.warn('sw', e)));
window.__hqiShell.ver(APP_VER);
 // [react-shell] src/shell
addEventListener('load', () => setTimeout(checkNewBuild, 3000));
setInterval(checkNewBuild, 10 * 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewBuild(); });
addEventListener('beforeinstallprompt', (e?: any) => { e.preventDefault(); G.INSTALL_EVT = e; document.querySelectorAll('[data-install]').forEach((b?: any) => b.hidden = false); });
addEventListener('appinstalled', () => { G.INSTALL_EVT = null; document.querySelectorAll('[data-install]').forEach((b?: any) => b.hidden = true); toast('ثُبّت التطبيق على جهازك'); });
G.TR_RE = null;
// settings/public.db changed (the system admin switched the main database): this device saves the choice and opens again on it
G.DB_FOLLOW = false;
{ const cw = console.warn.bind(console); console.warn = (...a: any[]) => { try { DIAG.w.push(((Date.now() - DIAG.t0) / 1000 | 0) + 's ' + a.map((x?: any) => typeof x === 'string' ? x : x?.code || x?.message || JSON.stringify(x)).join(' ').slice(0, 160)); if (DIAG.w.length > 25) DIAG.w.shift(); } catch {} cw(...a); }; }
// guest pages (QR complaint, survey): the main database is read once from Firebase's settings/public, else from what this device remembers
G.GDB = null;
G.ACT_DELEG = (() => { try { return localStorage.getItem('hqi_actdeleg') === '1'; } catch { return false; } })();
G.updQueued = false;
/* photos are compressed on the device. With the file store (Cloudflare R2 through the messaging service) the image itself is kept there
   and the database holds a small record (r2:true); older photos, or any saved while the store was unreachable, stay in the database. */
G.FILES_ON = null;
// Field photos: WebP at 1600px keeps more detail than the old JPEG 1280px setting and is ~15-30% smaller.
// Browsers that cannot encode WebP (older Safari) fall back to JPEG.
G.WEBP_OK = null;
new MutationObserver((ms?: any) => { if (hotels().length !== 1) return; ms.forEach((m?: any) => m.addedNodes.forEach((n?: any) => { if (n.nodeType === 1) oneHotelTidy(n.parentElement || n); })); })
  .observe(document.documentElement, { childList:true, subtree:true });
// each heading opens and closes its pages; the group of the open page is always open, and the choice is remembered
G.NAV_OPEN = (() => { try { return new Set(JSON.parse(localStorage.getItem('qa-navopen') || '[]')); } catch { return new Set(); } })();
/* the hash router is React now: src/shell/Pages.tsx (route) */
// a round report link «?av=<item>&vi=<video>» opens that video once the user is signed in
G.AV_DONE = false;
// First visit of a brand-new installation (no hotels yet): company, platform name, hotels, departments
G.WIZ_SHOWN = false;
document.addEventListener('click', (e?: any) => { const a = e.target.closest?.('[data-hub]'); if (!a) return; const [k, t] = a.dataset.hub.split(':');
  if (k === 'audr'){ AUR.tab = t || 's'; if (ST.cur === 'audr'){ e.preventDefault(); fullRender(); } } });
document.addEventListener('change', (e?: any) => { if (e.target.id === 'nt_dmm' && $('#nt_dmhw')) $('#nt_dmhw').hidden = e.target.value !== 'daily'; });
document.addEventListener('click', (e?: any) => { const h = e.target.closest?.('.tfold > h2'); if (!h || e.target.closest('button, a, input, select')) return; const sec = h.parentElement, k = sec.dataset.fold;
  sec.classList.toggle('folded'); try { const o = JSON.parse(localStorage.getItem('hqi_tfold') || '{}'); o[k] = !sec.classList.contains('folded'); localStorage.setItem('hqi_tfold', JSON.stringify(o)); } catch {} });
G.AI_CTX = null;
// AI_LOG keeps what each attempt did, shown when everything fails, so a stuck or refused model can be told apart from a missing setting
G.AI_LOG = [];
// «أهداف التقييم» and «أثر التقييمات» share one card, as two tabs
G.RGT = 'goals';
G.PFW = null;
G.prioDraft = null;
/* ---------- rounds: Audit + AuditItem ---------- */
IC.minus = '<path d="M6 12h12"/>';
G.RUN = freshRun();
G.PICK = { hotel:null, cl:null, room:'', role:'' };
G.capaFloor = 0;
G.AU_SHOWN = [];
G.sumTimer = null;
/* checklist editor */
G.ED = null;
// when the quality manager opens the platform (and after new complaints arrive), the missing analyses open under that account, whoever entered the complaints
G.RCA_SCAN_AT = 0;
G.SLA_OPEN = false;
G.kpiMonth = null;
// hotels shown on «مؤشرات الأداء»: empty = all; remembered per viewer
G.KSEL = (() => { try { return JSON.parse(localStorage.getItem('hqi_kpi_hotels') || '[]'); } catch { return []; } })();
/* ---------- «تحسين العمليات»: operations research on the site's own records (quality manager) ----------
   2) inspection plan: rooms ranked by risk (repeated problems, open issues, weak or old inspections) up to the auditors' weekly capacity
   3) work priority: open work orders, corrective actions and complaints ranked by severity, lateness, guest impact and repetition
   4) platform targets: reviews still needed, and the negative topics that cost the most points (Pareto) */
G.OPT = { days:30, hotel:'', aud:2, per:8 };
try { G.OPT = { ...G.OPT, ...JSON.parse(localStorage.getItem('hqi_opt') || '{}') }; } catch {}
G.OPT_LAST = null;
G.KTAB = 'kpi';
/* hover tooltip for [data-tip] */
(() => {
  let tip = null;
  const show = (el?: any, x?: any, y?: any) => {
    if (!tip){ tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role','tooltip'); document.body.appendChild(tip); }
    tip.textContent = ''; el.dataset.tip.split('\n').forEach((l?: any, i?: any) => { const d = document.createElement('div'); d.textContent = l; if (!i) d.style.fontWeight = '700'; tip.appendChild(d); });
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w/2)) + 'px';
    tip.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px';
  };
  document.addEventListener('pointermove', (e?: any) => { const el = e.target.closest?.('[data-tip]'); if (el) show(el, e.clientX, e.clientY); else if (tip) tip.hidden = true; });
  document.addEventListener('scroll', () => { if (tip) tip.hidden = true; }, true);
  document.addEventListener('pointerdown', (e?: any) => { const el = e.target.closest?.('.term'); if (el) show(el, e.clientX, e.clientY); else if (tip) tip.hidden = true; });
  document.addEventListener('focusin', (e?: any) => { if (e.target.classList?.contains('term')){ const r = e.target.getBoundingClientRect(); show(e.target, r.left + r.width/2, r.top); } });
  document.addEventListener('focusout', () => { if (tip) tip.hidden = true; });
})();
 // [react-docs] src/reports/
/* hotels of the reports: «كل الفنادق» or one or more hotels, chosen once and used by the weekly and monthly reports of this page,
   the monthly management report and the guest voice report (the other reports have their own hotel field). Not kept between visits,
   so the automatic monthly report always covers all hotels. */
REP.hs = [];
/* ---------- universal export: PDF, Word, print ---------- */
LIBS.docx = 'https://cdn.jsdelivr.net/npm/html-docx-js@0.3.1/dist/html-docx.js';
LIB_SRI[LIBS.docx] = 'sha384-TtrQp5nveof/QP1+f/OLiEHL3GuOIRyl3IfsGxu5X45VO2vHeT4HRNmQuTR3Ea3w';
G.H2C_CTX = null;
addEventListener('resize', () => requestAnimationFrame(fitPapers));
new MutationObserver((ms?: any) => { if (ms.some((m?: any) => [...m.addedNodes].some((n?: any) => n.nodeType === 1 && (n.classList?.contains('paper') || n.querySelector?.('.paper'))))) requestAnimationFrame(fitPapers); })
  .observe(document.documentElement, { childList:true, subtree:true });
G.FORMS_DONE = false;
G.FORMS5 = false;
G.MIGRATED = false;
G.MIGRATED3 = false;
// Room inspectors: store their permission list once so the server rules (which read settings/roles) let them run rounds
G.MIGRATED4 = false;
// Hotel managers run rounds (the mystery-guest form is for management): added once to stored role lists
G.MIGRATED5 = false;
G.MIGRATED7 = false;
G.MIGRATED6 = false;
G.INC = { tab:'inc', q:'' };
document.addEventListener('submit', async (e?: any) => {
  if (e.target.id !== 'ntF') return; e.preventDefault();
  const em = (id?: any) => $(id).value.split(/[\n,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
  const n0 = (RAW.settings || []).find((x?: any) => x.id === 'notify') || {};
  const { id:_nid, ...keep } = n0 as any; // other automatic emails' settings (monthly report…) stay as they are
  const d: Record<string, any> = { ...keep, digestOn:$('#nt_d').checked, digestHour:Number($('#nt_h').value) || 7, digestTo:em('#nt_dt'), escalateOn:$('#nt_e').checked, escalateManagers:$('#nt_m').checked, escalateTo:em('#nt_et'), lastDigest:(n0 as any).lastDigest || '',
    reviewDailyOn:$('#nt_rv').checked, reviewDailyHour:Number($('#nt_rh').value) || 8, reviewDailyTo:em('#nt_rt'), reviewDailyRoles:!!$('#nt_rr')?.checked,
    deptMailOn:$('#nt_dm') ? $('#nt_dm').checked : (n0 as any).deptMailOn !== false, deptMailMode:$('#nt_dmm')?.value || (n0 as any).deptMailMode || 'batch', deptMailHour:$('#nt_dmh') ? Number($('#nt_dmh').value) : ((n0 as any).deptMailHour ?? 13), gapOn:$('#nt_g')?.checked || false, gapTo:$('#nt_gt') ? em('#nt_gt') : ((n0 as any).gapTo || []), backupOn:$('#nt_b')?.checked || false, backupPhotos:$('#nt_bph') ? $('#nt_bph').checked : (n0 as any).backupPhotos !== false, backupDrive:$('#nt_bdr') ? $('#nt_bdr').checked : (n0 as any).backupDrive !== false, backupDay:Number($('#nt_bd')?.value ?? 6), backupTo:$('#nt_bt') ? em('#nt_bt') : ((n0 as any).backupTo || []) };
  if (d.backupOn && !d.backupTo.length){ toast('اكتبي إيميلاً لإرسال النسخة الاحتياطية'); return; }
  if (d.digestOn && !d.digestTo.length){ toast('اكتبي إيميلاً واحداً على الأقل للملخص اليومي'); return; }
  if (d.reviewDailyOn && !d.reviewDailyTo.length && !d.reviewDailyRoles){ toast('اكتبي إيميلاً واحداً على الأقل لتقرير التقييمات اليومي'); return; }
  try { await save('settings', 'notify', d); toast('حُفظت التنبيهات'); } catch {}
});
document.addEventListener('submit', async (e?: any) => {
  if (e.target.id !== 'lsF') return; e.preventDefault();
  const l = listsRead(); if (!l.depts.length){ toast('أضيفي قسماً واحداً على الأقل'); return; } if (!l.types.length){ toast('أضيفي نوع طلب واحداً على الأقل'); return; }
  try { await save('settings', 'lists', { ...((RAW.settings || []).find((x?: any) => x.id === 'lists') || {}), ...l }); applyLists(); toast('حُفظت القوائم والأهداف'); } catch {}
});
G.USAGE = { loaded:false, totals:null, scanning:false, worker:undefined };
/* ---------- Authentica / message service (Cloudflare worker) ---------- */
G.OTPCFG = { url:'', on:false, mail:false };
G.OTP_LOGIN = false;
G.OTP_VIA = 'phone';
/* admin tools that need the server (Cloud Functions, Blaze plan) */
G.FN = null;
G.deptMigT = 0;
document.addEventListener('focusin', (e?: any) => { const el = e.target; if (el.tagName !== 'SELECT' || (!DEPT_SELS.includes(el.id) && !el.dataset.dsel) || el.disabled || !canAddDept() || el.querySelector('option[value="__new"]')) return;
  const o = document.createElement('option'); o.value = '__new'; o.textContent = '＋ قسم جديد…'; el.appendChild(o); });
document.addEventListener('change', async (e?: any) => { const el = e.target; if (el.tagName !== 'SELECT' || el.value !== '__new' || (!DEPT_SELS.includes(el.id) && !el.dataset.dsel)) return;
  const prev = el.dataset.prev || ''; const name = (prompt('اسم القسم الجديد (مثال: المطبخ، الأمن والسلامة):') || '').trim().slice(0, 40);
  if (!name){ el.value = prev; return; }
  if (!DEPTS.includes(name)){
    const L = (RAW.settings || []).find((x?: any) => x.id === 'lists') || {};
    try { await save('settings', 'lists', { ...L, depts:[...DEPTS, name] }); DEPTS.push(name); toast('أُضيف القسم «' + name + '» ويظهر في كل القوائم'); }
    catch { el.value = prev; toast('تعذّر إضافة القسم'); return; } }
  if (![...el.options].some((o?: any) => o.value === name)){ const o = document.createElement('option'); o.value = name; o.textContent = name; el.insertBefore(o, el.querySelector('option[value="__new"]')); }
  el.value = name; el.dataset.prev = name; el.dispatchEvent(new Event('change', { bubbles:true })); }, true);
document.addEventListener('focusin', (e?: any) => { const el = e.target; if (el.tagName === 'SELECT' && DEPT_SELS.includes(el.id) && el.value !== '__new') el.dataset.prev = el.value; });
G.C_ALLD = false;
G.LD_ALL = {};
G.MSG_WA = null;
 // the worker's WhatsApp sending is set up (null = not checked yet)
// the WhatsApp business account the templates are read from / created in (each hotel with its own account)
G.YC_WABA = '';
document.addEventListener('click', async (e?: any) => {
  if (e.target.id === 'scrim'){ closeModal(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  if (!canAct(act)){ toast('لا تملكين صلاحية هذا الإجراء'); return; }
  switch (act){
    case 'x': closeModal(); break;
    case 'add-c': complaintForm(); break;
    case 'edit-c': complaintForm(find('complaints', id)); break;
    case 'close-c': closeComplaint(find('complaints', id)); break;
    case 'esc-c': escalateComplaint(find('complaints', id)); break;
    case 'reset-c': F.c = { hotel:'', st:'', src:'', from:'', to:'', by:F.c.by || 'day' }; fullRender(); break;
    case 'add-r': reviewForm(null, b.dataset.h ? { hotel:b.dataset.h } : null); break;
    case 'ai-rev': aiRevForm(b.dataset.h); break;
    case 'rg-edit': rgForm(); break;
    case 'sn-open': snapForm(); break;
    case 'sn-save': await snapSave(); break;
    case 'sn-ai': await snapAi(b); break;
    case 'rg-tab': G.RGT = b.dataset.t; $('#rgoals').innerHTML = rgTabs(); break;
    case 'sn-days': await snapSaveDays(b); break;
    case 'sn-day': snapForm(F.r.hotel || hotels()[0]?.id, b.dataset.d); break;
    case 'sn-del': if (confirm('حذف إدخال هذا اليوم؟')){ await del('reviewLog', b.dataset.id); closeModal(); toast('حُذف الإدخال'); } break;
    case 'mr-open': mrForm(); break;
    case 'cw-open': cwForm(); break;
    case 'cw-man': cwManForm(); break;
    case 'cw-pptx': case 'cw-pdf': case 'cw-plan': { const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ التجهيز…';
      try { const d = cwRange(); if (!d.C.length){ $('#cw_s').innerHTML = '<b class="bad">لا توجد بلاغات في هذا الأسبوع</b>'; break; }
        if (act === 'cw-pptx'){ const r = await cwPptx(d); saveFile(r.name, r.blob); } else if (act === 'cw-pdf') await cwPdf(d); else await cwPlanXlsx(d); }
      catch (e5){ console.error(e5); $('#cw_s').innerHTML = '<b class="bad">تعذّر تجهيز الملف</b>'; } finally { b.disabled = false; b.innerHTML = old; } break; }
    case 'cw-send': await cwSend(b); break;
    case 'gw-open': gwForm(); break;
    case 'rd-open': rdForm(); break;
    case 'sopr-new': soprForm(); break;
    case 'dr-new': drForm(); break;
    case 'dr-edit': { const x = (S.devreq || []).find((y?: any) => y.id === id); if (x) drForm(x); break; }
    case 'dr-ok': case 'dr-no': { const x = (S.devreq || []).find((y?: any) => y.id === id); if (x) drDecide(x, act === 'dr-ok'); break; }
    case 'aur-tab': AUR.tab = b.dataset.t; fullRender(); break;
    case 'aur-kind': AUR.kind = b.dataset.k || ''; fullRender(); break;
    case 'aur-rt': { const a = S.audits.find((x?: any) => x.id === id); if (a) tpForm({ topic:`إعادة تدريب: ${String(a.title || '').split(' · ')[0]}${a.role ? ' – ' + a.role : ''}`, dept:DEPTS.includes(a.dept) ? a.dept : DEPTS[0], hotel:a.hotel,
      date:ymd(addDays(G.NOW, 2)), time:'10:00', duration:45, trainer:ST.ME.name || '', place:'', note:`بعد تدقيق تطبيق الـSOP بتاريخ ${a.date} ونتيجته ${a.pct}%`, status:'مجدولة', auditId:a.id }); break; }
    case 'sopr-edit': soprForm((S.trreports || []).find((x?: any) => x.id === id)); break;
    case 'sopr-ppt': { const r = (S.trreports || []).find((x?: any) => x.id === id); if (r) await withBusy(b, 'جارٍ التجهيز…', () => soprPptx(r)); break; }
    case 'trr-pdf': await withBusy(b, 'جارٍ التجهيز…', () => nodesToPdf([...document.querySelectorAll('#papers .paper')], `تقرير التدريب و SOP - ${TRR.m}`, true)); break;
    case 'deleg-new': delegForm(); break;
    case 'deleg-cancel': delegCancel(); break;
    case 'deleg-act': G.ACT_DELEG = !actingDeleg(); try { if (G.ACT_DELEG) localStorage.setItem('hqi_actdeleg', '1'); else localStorage.removeItem('hqi_actdeleg'); } catch {} ST.cur = 'home'; authChanged(true); toast(G.ACT_DELEG ? 'العمل الآن بصلاحيات التفويض' : 'الرجوع للحساب الأصلي'); break;
    case 'tr-cert': trnCertView(b.dataset.pid); break;
    case 'win-all': case 'win-recent': e.preventDefault(); try { if (act === 'win-all') sessionStorage.setItem('hqi_all', '1'); else sessionStorage.removeItem('hqi_all'); } catch {} location.reload(); break;
    case 'pub-from': await pubFrom(b.dataset.k); break;
    case 'cmp-new': cmpForm(null, CMP.type || 'licence'); break;
    case 'cmp-edit': cmpForm(find('compliance', id)); break;
    case 'cmp-done': { const x = find('compliance', id); if (x){ await patch('compliance', id, { lastDone:today(), updatedAt:new Date().toISOString(), remind30:'', remind7:'' }); toast('سُجّل الفحص اليوم، وحُسب الموعد القادم'); } break; }
    case 'cmp-capa': { const x = find('compliance', id); if (x) capaForm({ no:S.capa.reduce((m?: any, a?: any) => Math.max(m, Number(a.no) || 0), 0) + 1, hotel:x.hotel || hotels()[0]?.id, dept:x.dept, source:'جولة', observation:`خطر: ${x.title}${x.mitigation ? ' — التخفيف: ' + x.mitigation : ''}`, due:ymd(addDays(G.NOW, 14)), status:'مفتوحة' }); break; }
    case 'aic-tab': AIC.tab = b.dataset.k; fullRender(); break;
    case 'aic-go': if ($('#modalRoot').innerHTML) closeModal(); location.hash = b.dataset.v; break;
    case 'aic-quiz': quizForm(); break;
    case 'bk-file': bookingFile(b.dataset.no || ''); break;
    case 'ai-chat': aiChatOpen(); aiFab(); break;
    case 'ai-log-all': aiLogModal(); break;
    case 'k-tab': G.KTAB = b.dataset.k; fullRender(); break;
    case 'opt-xlsx': optXlsx().catch(() => toast('تعذّر إنشاء الملف')); break;
    case 'k-ai': G.KTAB = 'aic'; location.hash = 'kpi'; if (ST.cur === 'kpi') fullRender(); break;
    case 'ai-fb': { const x = find(b.dataset.col, id), k = b.dataset.key; if (x?.[k]){ await patch(b.dataset.col, id, { [k]:{ ...x[k], fb:b.dataset.v, fbBy:ST.ME.name || '', fbAt:new Date().toISOString() } }); toast(b.dataset.v === 'ok' ? 'شكراً: سُجّل أن الاقتراح صحيح' : 'سُجّل أن الاقتراح خطأ'); } break; }
    case 'pl-save': { const h = $('#pl_h').value, { id:_i, ...old } = aiCfg(); await save('settings', 'ai', { ...old, pilot:h ? { hotels:[h], since:$('#pl_s').value || today() } : null, updatedBy:ST.ME.name || '', updatedAt:new Date().toISOString() }); toast(h ? `بدأت التجربة على ${hName(h)}` : 'أُلغي حصر التجربة'); break; }
    case 'pl-roll': if (confirm('تعميم الذكاء الاصطناعي على كل الفنادق؟ يبدأ التحليل التلقائي والتقارير المجدولة لكل الفنادق.')){ const { id:_i, ...old } = aiCfg(); await save('settings', 'ai', { ...old, pilot:null, rolledOutAt:new Date().toISOString(), lastPilot:old.pilot || null }); toast('عُمّم على كل الفنادق'); } break;
    case 'pl-step': { const { id:_i, ...old } = aiCfg(); await save('settings', 'ai', { ...old, [b.dataset.k]:new Date().toISOString() }); toast('سُجّلت الخطوة'); break; }
    case 'air-k': AIR.k = b.dataset.k; AIR.model = null; { const d = AI_REPORTS.find((r?: any) => r[0] === AIR.k)[2]; AIR.to = today(); AIR.from = ymd(addDays(G.NOW, -(d - 1))); } updateView(); break;
    case 'air-build': await airBuild(b); break;
    case 'air-open': { const k = b.dataset.k; if ($('#modalRoot').innerHTML) closeModal(); AIR.k = k; AIR.model = null; const d = AI_REPORTS.find((r?: any) => r[0] === k)[2]; AIR.to = today(); AIR.from = ymd(addDays(G.NOW, -(d - 1)));
      REP.tab = 'smart'; if (ST.cur !== 'reports') location.hash = 'reports'; else fullRender(); setTimeout(() => $('#airCard')?.scrollIntoView({ block:'start', behavior:'smooth' }), 80); break; }
    case 'air-close': REP.tab = 'weekly'; AIR.model = null; fullRender(); break;
    case 'air-pdf': if (AIR.model) await withBusy(b, 'جارٍ التجهيز…', async () => { const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = airPaper(AIR.model); document.body.appendChild(host);
      try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; }))); await nodesToPdf([...host.querySelectorAll('.paper')], `${AIR.model.title} - ${AIR.model.scope} ${AIR.model.from} - ${AIR.model.to}`, false); } finally { host.remove(); } }); break;
    case 'air-xlsx': if (AIR.model) await airXlsx(AIR.model); break;
    case 'air-doc': if (AIR.model){ const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = airPaper(AIR.model); document.body.appendChild(host);
      try { await htmlToDocx(papersToDocHtml([...host.querySelectorAll('.paper')]), `${AIR.model.title} - ${AIR.model.scope} ${AIR.model.from} - ${AIR.model.to}`); } finally { host.remove(); } } break;
    case 'air-pub': if (AIR.model) pubForm('ai-' + AIR.model.k, AIR.model.title, [{ hotel:AIR.model.hotel || '', period:`${fDateY(AIR.model.from)} — ${fDateY(AIR.model.to)}`, html:airPaper(AIR.model) }]); break;
    case 'aic-run': await aicAgent(b.dataset.k); break;
    case 'aic-sum': await aicAgent('exec'); updateView(); break;
    case 'aic-pilot': AIC.tab = 'pilot'; if (ST.cur === 'aic') fullRender(); else location.hash = 'aic'; break;
    case 'aic-ask': await aicAsk(b.dataset.q); break;
    case 'aic-ok': case 'aic-no': await aicRec(b.dataset.id, b.dataset.i, act === 'aic-ok', b.dataset.as || ''); break;
    case 'aic-save': { const agents: Record<string, any> = {}; document.querySelectorAll('.aiAg').forEach((x?: any) => { agents[x.value] = x.checked; }); const auto: Record<string, any> = {}; document.querySelectorAll('.aiAu').forEach((x?: any) => { auto[x.value] = x.checked; });
      const to = $('#aiTo').value.split(/[\n,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 15), { id:_i, ...old } = aiCfg();
      await save('settings', 'ai', { ...old, on:$('#aiOn').checked, agents, auto, hour:Number($('#aiHr').value) || 21, to, updatedBy:ST.ME.name || '', updatedAt:new Date().toISOString() }); toast('حُفظت إعدادات الذكاء الاصطناعي'); break; }
    case 'aic-test': { const st = $('#aiTs'); st.textContent = 'جارٍ التشغيل… قد يأخذ دقيقة';
      try { const r = await worker('/automail/test', { kind:b.dataset.k }, await ST.AUTH.currentUser.getIdToken());
        st.innerHTML = r.ok === false ? `<b class="bad">${esc(r.reason || 'لم يُرسل')}</b>` : b.dataset.k === 'remind' ? `<b class="ok-t">أُرسل التذكير عن ${r.reminded || 0} إجراء</b>` : (r.ran || []).some((x?: any) => !x.includes(':')) ? '<b class="ok-t">أُعدّ التقرير وأُرسل، وحُفظ في سجل العمليات</b>' : /503|429|500/.test((r.ran || []).join(' ')) ? '<b class="bad">خدمة الذكاء الاصطناعي مزدحمة الآن، حاولي بعد دقائق</b>' : `<b class="bad">تعذّر: ${esc((r.ran || []).join(' ') || r.skipped || '')}</b>`; }
      catch (e){ st.innerHTML = `<b class="bad">${esc(e?.message || 'تعذّر الاتصال بخدمة الرسائل')}</b> — تأكدي من لصق أحدث كود لخدمة الرسائل.`; } break; }
    case 'pf-fold': G.PICK.fold = !G.PICK.fold; updateView(); break;
    case 'pf-xlsx': await pfXlsx(); break;
    case 'pf-list': pfList(); break;
    case 'tr-tab': TRN.tab = b.dataset.t; fullRender(); break;
    case 'tr-cfg': trnCfgForm(); break;
    case 'tr-st': trnStageForm(b.dataset.p, b.dataset.k); break;
    case 'dp-new': dpForm(); break;
    case 'tp-new': tpForm(); break;
    case 'tp-edit': tpForm((S.trplan || []).find((x?: any) => x.id === id)); break;
    case 'tp-imp': tpImport(); break;
    case 'tf-dept': TFL.dept = b.dataset.d || ''; fullRender(); break;
    case 'tp-send': tpSend(b.dataset.d || ''); break;
    case 'tp-rep': { const x = (S.trplan || []).find((y?: any) => y.id === id); if (x) tpReport(x); break; }
    case 'tp-done': { const x = (S.trplan || []).find((y?: any) => y.id === id); if (x) tpDone(x); break; }
    case 'dp-edit': dpForm(id); break;
    case 'dp-add': dpAddForm(id); break;
    case 'tr-agr': { const t = find('trainings', id); if (t) withBusy(b, 'جارٍ الإرسال…', async () => { const n = await trnSendAgreements(t); toast(n ? `أُرسلت الاتفاقية إلى ${n === 1 ? 'المدير المباشر' : n + ' مدراء'}` : 'لا يوجد إيميل مدير: أضيفيه من «إعدادات التدريب» أو تعديل الجلسة'); }); break; }
    case 'tr-agr-pdf': { const t = find('trainings', id); if (t) withBusy(b, 'جارٍ التجهيز…', async () => { await loadLib(LIBS.h2c); await saveFile(`اتفاقيات التدريب - ${t.sop || ''}.pdf`.replace(/[\\/:*?"<>|]/g, ' '), await trnAgreeBlob(t, t.people || [])); }); break; }
    case 'rep-h': repHToggle(b.dataset.h); break;
    case 'pf-open': pfOpen(id); break;
    case 'pub-view': { const x = find('pubreports', id); if (x) pubView(x); break; }
    case 'pub-pdf': { const x = find('pubreports', id); if (x) await withBusy(b, 'جارٍ التجهيز…', () => pubPdf(x)); break; }
    case 'pub-del': { const x = find('pubreports', id); if (x && confirm('إلغاء نشر هذا التقرير؟ يختفي عند المدراء.')){ await ST.DB.collection('pubreports').doc(id).delete(); toast('أُلغي النشر'); } break; }
    case 'gw-send': await gwSend(b); break;
    case 'gw-pptx': case 'gw-pdf': case 'gw-plan': { const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ التجهيز…';
      try { const L = gwRanges().filter((d?: any) => d.R.length || d.C.length); if (!L.length){ $('#gw_s').innerHTML = '<b class="bad">لا توجد تقييمات ولا مكالمات في هذا الأسبوع</b>'; break; }
        for (const d of L){ b.textContent = `جارٍ التجهيز… ${L.length > 1 ? hName(d.hotel) : ''}`;
          if (act === 'gw-pptx'){ const r = await gwPptx(d); saveFile(r.name, r.blob); } else if (act === 'gw-pdf') await gwPdf(d); else await gwPlanXlsx(d); } }
      catch (e6){ console.error(e6); $('#gw_s').innerHTML = '<b class="bad">تعذّر تجهيز الملف</b>'; } finally { b.disabled = false; b.innerHTML = old; } break; }
    case 'mr-pdf': { const m = $('#mr_m').value; await mrSaveCfg(); await withBusy(b, 'جارٍ تجهيز التقرير…', () => mrPdf(m)); break; }
    case 'wk-send': { const c = await mrSaveCfg(), st = $('#mr_s'), ws = ymd(addDays(weekSun(G.NOW), -7));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)){ st.innerHTML = '<b class="bad">اكتب إيميل الرئيس بشكل صحيح</b>'; $('#mr_be').focus(); break; }
      if (!G.OTPCFG.mail){ st.innerHTML = '<b class="bad">فعّل الإرسال بالإيميل أولاً من «الحساب ← الدخول والرسائل»</b>'; break; }
      try { await withBusy(b, 'جارٍ التجهيز والإرسال…', () => wkSend(ws, c.email)); closeModal(); } catch (e5){ st.innerHTML = `<b class="bad">${esc(e5?.message && /[\u0600-\u06FF]/.test(e5.message) ? e5.message : 'تعذّر الإرسال')}</b>`; }
      break; }
    case 'mr-send': { const m = $('#mr_m').value, c = await mrSaveCfg(), st = $('#mr_s');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)){ st.innerHTML = '<b class="bad">اكتب إيميل الرئيس بشكل صحيح</b>'; $('#mr_be').focus(); break; }
      if (!G.OTPCFG.mail){ st.innerHTML = '<b class="bad">فعّل الإرسال بالإيميل أولاً من «الحساب ← الدخول والرسائل»</b>'; break; }
      try { await withBusy(b, 'جارٍ التجهيز والإرسال…', () => mrSend(m, c.email)); closeModal(); } catch (e4){ st.innerHTML = `<b class="bad">${esc(e4?.message && /[\u0600-\u06FF]/.test(e4.message) ? e4.message : 'تعذّر الإرسال' + (e4?.code ? ' (' + e4.code + ')' : ''))}</b>`; }
      break; }
    case 'gv-list': e.preventDefault?.(); $('#gvList')?.scrollIntoView({ behavior:'smooth', block:'start' }); break;
    case 'gv-open': { const sv = S.surveys.find((x?: any) => x.id === b.dataset.id); if (!sv) break; const n = Number(sv.nps), row = (t?: any, v?: any) => `<div class="arow" style="cursor:default"><span><b>${t}</b></span><span class="num">${v}</span></div>`;
      window.__hqiModal.open('survey', { sv }); break; } // [react-modal] src/modals/SystemModals.tsx
    case 'ci-open': ciForm(); break;
    case 'sla-del': { const c = S.complaints.find((x?: any) => x.id === b.dataset.id); G.SLA_OPEN = true; if (c && confirm(`حذف شكوى الغرفة ${c.room || ''} (${fDate(c.datetime.slice(0, 10))} · ${c.category || ''}) نهائياً؟`)){ await del('complaints', c.id); toast('حُذفت الشكوى'); } break; }
    case 'c-tal': { const d = b.dataset.d; C_TAL.has(d) ? C_TAL.delete(d) : C_TAL.add(d); updateView(); break; }
    case 'c-room': { const r = b.dataset.r, h = b.dataset.h || ''; const same = F.c.room === r && (F.c.roomH || '') === h; F.c.room = same ? '' : r; F.c.roomH = same ? '' : h; if ($('#fcR')) $('#fcR').value = F.c.room; if (F.c.room){ F.c.st = ''; if ($('#fcS')) $('#fcS').value = ''; cFiltered().forEach((c?: any) => C_OPEN.add(c.datetime.slice(0, 10))); } updateView(); if (F.c.room) $('#cLog')?.scrollIntoView({ behavior:'smooth', block:'start' }); break; }
    case 'c-day': { if (e.target.closest('.day-del')) break; const d = b.dataset.d; C_OPEN.has(d) ? C_OPEN.delete(d) : C_OPEN.add(d); updateView(); break; }
    case 'c-all-days': G.C_ALLD = !G.C_ALLD; updateView(); break;
    case 'ld-more': G.LD_ALL[b.dataset.k] = !G.LD_ALL[b.dataset.k]; updateView(); break;
    case 'c-open-all': { if (C_OPEN.size) C_OPEN.clear(); else cFiltered().forEach((c?: any) => C_OPEN.add(c.datetime.slice(0,10))); updateView(); break; }
    case 'c-del-day': { const d = b.dataset.d; await cDeleteMany(cFiltered().filter((c?: any) => c.datetime.slice(0,10) === d), 'شكاوى ' + fLong(parseD(d))); break; }
    case 'c-del-all': await cDeleteMany(cFiltered(), 'كل الشكاوى المعروضة حسب الفلاتر الحالية'); break;
    case 'c-xlsx': await withBusy(b, 'جارٍ التجهيز…', async () => { await loadLib(LIBS.xlsx); const f = F.c;
      const rows = S.complaints.filter((c?: any) => (!f.hotel || c.hotel === f.hotel) && (!f.from || c.datetime.slice(0,10) >= f.from) && (!f.to || c.datetime.slice(0,10) <= f.to) && (!f.st || (f.st === 'active' ? cState(c).k !== 'closed' : cState(c).k === f.st))).sort((x?: any, y?: any) => x.datetime.localeCompare(y.datetime));
      const head: any[] = ['رقم البلاغ','التاريخ','الشفت','البرج','وقت البلاغ','اسم النزيل','رقم الغرفة','مصدر الحجز','نوع المشكلة','وصف المشكلة','القسم المسؤول','اسم الموظف المستلم','الإجراء المتخذ','هل تمت معالجة المشكلة؟','تاريخ المعالجة (الإغلاق)','سُلِّمت للشفت التالي إلى (الاسم)','تم التواصل مع النزيل لمعرفة رضاه؟','هل الضيف راضي؟','درجة الرضا (1-5)','ملاحظات إضافية','الفندق'];
      const aoa: any[] = [['متابعة مشاكل النزلاء'], [], head, ...rows.map((c?: any) => [c.ticketNo || '', c.datetime.slice(0,10), c.shift || '', c.tower || '', fTime(c.datetime), c.guestName || '', c.room || '', c.bookingSource || '', c.category || '', c.description || '', c.dept || '', c.receivedBy || c.enteredByName || '', c.action || '',
        c.status === 'مغلقة' ? 'نعم' : 'لا', c.status === 'مغلقة' && c.closedAt ? c.closedAt.slice(0,10) : '', c.handoverTo || '', c.rcCall ? 'نعم' : '', c.guestSat && c.guestSat !== 'غير مسجل' ? c.guestSat : '', c.score || '', c.notes || c.rcNote || '', hName(c.hotel)])];
      const ws = window.XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = head.map((h?: any, i?: any) => ({ wch: [9, 13].includes(i) ? 40 : i === 12 ? 34 : 16 })); ws['!views'] = [{ RTL:true }];
      const wb = window.XLSX.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] }; window.XLSX.utils.book_append_sheet(wb, ws, 'الشكاوى');
      window.XLSX.writeFile(wb, `متابعة مشاكل النزلاء ${f.from || ''}${f.to ? ' - ' + f.to : ''}.xlsx`.replace(/\s+\.xlsx$/, '.xlsx')); }); break;
    case 'ci-save': await ciSave(b); break;
    case 'ci-map': e.preventDefault?.(); ciMapForm(); break;
    case 'ci-map-go': ciMapGo(); break;
    case 'walk-new': walkNewForm(); break;
    case 'walk-open': W.id = b.dataset.id; W.ff = ''; W.fd = ''; fullRender(); scrollTo(0, 0); break;
    case 'walk-back': W.id = null; fullRender(); break;
    case 'walk-del': { const w = walkOf(b.dataset.id); if (!w) break; const it = walkItems(w.id);
      if (!confirm(`حذف جولة «${w.title || 'جولة'}» نهائياً${it.length ? ` مع ${it.length} ملاحظة مسجّلة فيها` : ''}؟ لا يمكن التراجع.`)) break;
      for (const c of it) await del('capa', c.id); await del('walks', w.id); if (W.id === w.id) W.id = null; toast('حُذفت الجولة'); break; }
    case 'walk-tab': W.tab = b.dataset.t; fullRender(); break;
    case 'wk-ff': W.ff = b.dataset.k; paintWalk(); break;
    case 'wf-new': walkForm(); break;
    case 'wf-edit': walkForm(b.dataset.id); break;
    case 'wf-del': if (confirm('حذف هذه الملاحظة نهائياً؟')){ await del('capa', b.dataset.id); closeModal(); toast('حُذفت الملاحظة'); } break;
    case 'wf-close': await patch('capa', b.dataset.id, { status:'مغلقة', closedAt:new Date().toISOString(), closedBy:ST.ME.id || '', verifiedByName:ST.ME.name || '' }); toast('أُغلقت الملاحظة'); break;
    case 'wf-reopen': await patch('capa', b.dataset.id, { status:'مفتوحة', deptStatus:'', closedAt:'' }); toast('أُعيد فتح الملاحظة وأُبلغ القسم عبر الرابط'); break;
    case 'walk-pdf': await withBusy(b, 'جارٍ تجهيز التقرير…', () => walkPdf()); break;
    case 'walk-pptx': await withBusy(b, 'جارٍ تجهيز العرض…', async () => { try { await walkPptx(); } catch (e3){ console.warn('pptx', e3); toast('تعذّر تجهيز ملف PowerPoint، تحقق من الاتصال وأعد المحاولة'); } }); break;
    case 'walk-send': walkSendForm(); break;
    case 'walk-ai': if (ST.ROLE === 'quality') await walkAiForm(b); break;
    case 'walk-ai-save': await walkAiSave(b); break;
    case 'walk-send-go': await walkSendGo(b); break;
    case 'walk-link': try { const u = await walkLinkFor(b.dataset.d); await navigator.clipboard.writeText(u).catch(() => {}); toast('نُسخ رابط ' + b.dataset.d + ' · يمكن إرساله بالواتساب'); } catch (e2){ toast('تعذّر إنشاء الرابط' + (e2?.code ? ' (' + e2.code + ')' : '')); } break;
    case 'rg-save': await rgSave(); break;
    case 'ai-run': await aiRun(b); break;
    case 'ai-snap': await aiSnapSave(b); break;
    case 'ai-save': await aiSave(b); break;
    case 'rev-none': { const h = b.dataset.h, td = today();
      await save('reviewLog', `${td}_${h}`, { date:td, hotel:h, none:true, by:ST.ME.id || '', byName:ST.ME.name || '', at:new Date().toISOString() });
      toast('سُجّل: لا توجد تقييمات جديدة اليوم'); break; }
    case 'edit-r': reviewForm(find('reviews', id)); break;
    case 'reply-r': await patch('reviews', id, { replied:true, contacted:true, contactOn:today() }); toast('سُجِّل التواصل'); break;
    case 'add-a': capaForm(); break;
    case 'edit-a': capaForm(find('capa', id)); break;
    case 'cp-photos': capaForm(find('capa', id)); setTimeout(() => $('#cpPh')?.scrollIntoView({ block:'center' }), 50); break;
    case 'ai-ph-del': { e.stopPropagation(); const a = curAudit(), i = +b.dataset.i, it = itemMap()[i], pid = b.dataset.pid; if (!a || !it || !runCan(a)) break;
      if (!confirm(pid ? 'حذف هذه الصورة من البند؟' : 'حذف هذا الفيديو من البند؟')) break;
      if (pid){ await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { photos:(it.photos || []).filter((x?: any) => x !== pid) })); del('photos', pid); }
      else await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { videos:(it.videos || []).filter((_?: any, k?: any) => k !== +b.dataset.v) }));
      toast(pid ? 'حُذفت الصورة' : 'حُذف الفيديو'); break; }
    // an «بعد» photo of a round item: the last one gone reopens the action it closed (when this account may)
    case 'ai-af-del': { e.stopPropagation(); const cp = find('capa', id), pid = b.dataset.pid; if (!cp || !confirm('حذف صورة «بعد»؟')) break;
      const left = (cp.afterPhotos || []).filter((x?: any) => x !== pid);
      try { await patch('capa', id, { afterPhotos:left }); } catch { toast('لا تملك صلاحية حذف هذه الصورة'); break; }
      del('photos', pid); let msg = 'حُذفت صورة «بعد»';
      if (!left.length && cp.status === 'مغلقة' && /منفّذ الجولة/.test(cp.closedHow || '')){ try { await patch('capa', id, { status:'مفتوحة', closedAt:'', closedHow:'' }); msg += ' وأُعيد فتح الإجراء'; } catch { msg += ' · الإجراء ما زال مغلقاً، يعيد فتحه مدير الجودة'; } }
      toast(msg); scheduleUpdate(); break; }
    case 'cp-ph-del': { e.stopPropagation(); const cp = capaCur(id), pid = b.dataset.pid; if (!cp) break;
      await patch('capa', id, { afterPhotos:(cp.afterPhotos || []).filter((x?: any) => x !== pid) }); del('photos', pid); toast('حُذفت الصورة'); setTimeout(() => paintCapaPhotos(id), 300); break; }
    case 'ph-view': { if (e.target.closest('.rm')) break; const box = b.closest('.thumbs, .photo-row, .ph-row, .wk-ph, .ld-detail, .modal, section') || document.body;
      const ids: any[] = [...new Set([...box.querySelectorAll('[data-act="ph-view"][data-pid]')].map((x?: any) => x.dataset.pid))]; photoView(ids.length ? ids : [b.dataset.pid], b.dataset.pid); break; }
    case 'aud-send': { const a = curAudit(); if (a) sendToDept(a); break; }
    case 'aud-email': { const a = curAudit(); if (!a) break; const t = $('#m_send')?.value || reportText(a, runItems());
      emailModal({ title:'إرسال تقرير الجولة بالإيميل', subject:`${/^تقرير/.test(a.title) ? '' : 'تقرير '}${a.title} · ${hName(a.hotel)}${a.room ? ' · غرفة ' + a.room : ''} · ${fDateY(a.date)}`, text:t, attach:() => auditPdfBlob(a) }); break; }
    case 'rep-email': { const papers: any[] = [...document.querySelectorAll('#papers .paper')]; if (!papers.length) break;
      emailModal({ title:'إرسال التقرير بالإيميل', subject:repName(), text:`السلام عليكم،\n\nمرفق ${repName()} من منصة ${appName()}.\n\nمع التحية،\n${SIGN()}`, attach:async () => ({ name:repName() + '.pdf', blob:await nodesToPdf(papers, '', papers[0].classList.contains('wkl'), true) }) }); break; }
    case 'cred-email': { const t = $('#m_mail')?.value || ''; emailModal({ title:'إرسال بيانات الدخول بالإيميل', to:b.dataset.to || '', subject:'بيانات الدخول إلى منصة ' + appName(), text:t }); break; }
    case 'mail-save': { const p = (RAW.settings || []).find((x?: any) => x.id === 'public') || {}; const on = $('#mOn').checked;
      if (on && !(p as any).otpUrl){ toast('احفظي رابط خدمة الرسائل في الأعلى أولاً'); break; }
      await save('settings', 'public', { ...((RAW.settings || []).find((x?: any) => x.id === 'public') || {}), otpUrl:(p as any).otpUrl || '', otpOn:!!(p as any).otpOn, mailOn:on && !!(p as any).otpUrl }); G.OTPCFG = otpCfgFrom({ ...p, mailOn:on }); toast('حُفظت إعدادات الإيميل'); break; }
    case 'mail-test': { const to = $('#mT').value.trim(); $('#mS').textContent = 'جارٍ الإرسال…';
      try { const h = await fetch(G.OTPCFG.url + '/health').then((x?: any) => x.json()); if (!h.mail) throw { message:'المفتاح BREVO_KEY أو MAIL_FROM غير مضاف في Cloudflare بعد' };
        await worker('/mail/send', { to:[to], subject:'رسالة تجريبية من ' + appName(), text:'هذه رسالة تجريبية للتأكد من أن الإرسال بالإيميل يعمل.\n\nإذا وصلتك، فكل شيء جاهز ✅' }, await ST.AUTH.currentUser.getIdToken());
        $('#mS').innerHTML = `<b class="ok">✓ أُرسلت.</b> افحصي صندوق ${esc(to)} (والرسائل غير المرغوب فيها).`; }
      catch (er){ $('#mS').innerHTML = `<b class="bad">✗ لم ينجح:</b> ${esc(er?.message || 'تحقّقي من الإعدادات')}`; } break; }
    case 'send-wa': window.open('https://wa.me/?text=' + encodeURIComponent($('#m_send').value), '_blank'); break;
    case 'send-mail': location.href = 'mailto:?subject=' + encodeURIComponent('تقرير الجولة الميدانية') + '&body=' + encodeURIComponent($('#m_send').value); break;
    case 'send-copy': { const ta = $('#m_send'); try { await navigator.clipboard.writeText(ta.value); toast('نُسخ النص'); } catch { ta.focus(); ta.select(); toast('النص محدد، انسخيه يدوياً'); } break; }
    case 'close-a': await patch('capa', id, { status:'مغلقة', closedAt: today() }); toast('أُغلق الإجراء'); break;
    case 'esc-a': escalateCapa(find('capa', id)); break;
    case 'copy-mail': {
      const ta = $('#m_mail');
      try { await navigator.clipboard.writeText(ta.value); toast('نُسخ النص'); } catch { ta.focus(); ta.select(); toast('النص محدد، انسخيه يدوياً'); }
      break; }
    case 'task': {
      const td = today(), blk = blocksFor(G.NOW).find((x?: any) => x.key === b.dataset.k), tid = `${td}_${blk.key}`, ex = find('tasks', tid);
      await save('tasks', tid, { date:td, time:blk.s, task:blk.title, axis:blk.axis, output:blk.out, done: !ex?.done }); break; }
    case 'chk': {
      const td = today(), dc = find('dayclose', td) || { date:td, checks:{} };
      await save('dayclose', td, { ...dc, date:td, checks:{ ...(dc.checks||{}), [b.dataset.k]: !dc.checks?.[b.dataset.k] } }); break; }
    case 'close-day': await closeDay(); break;
    case 'more': moreSheet(); break;
    case 'theme': toggleTheme(); break;
    case 'lang': toggleLang(); break;
    case 'acc-tab': ACC.tab = b.dataset.t; if (ACC.tab === 'svc'){ G.USAGE.loaded = false; G.USAGE.worker = undefined; } fullRender(); break;
    case 'mem-new': memberForm(null); break;
    case 'mem-edit': memberForm(RAW.members.find((x?: any) => x.id === id)); break;
    case 'mf-gen': $('#mP').value = tempPass(); break;
    case 'mf-all': ACC.fh = []; ACC.paintFH?.(); break;
    case 'mf-h': { const h = b.dataset.h; ACC.fh = ACC.fh.includes(h) ? ACC.fh.filter((x?: any) => x !== h) : [...ACC.fh, h]; ACC.paintFH?.(); break; }
    case 'mem-pass': { const m = RAW.members.find((x?: any) => x.id === id); if (m) passForm(m); break; }
    case 'np-gen': $('#npP').value = tempPass(); break;
    case 'np-save': {
      const m = RAW.members.find((x?: any) => x.id === id), pass = normPw($('#npP').value); if (!m) break;
      { const miss = pwMissing(pass); if (miss.length){ toast(pwMsg(miss)); break; } }
      b.disabled = true;
      try { await adminCall('adminSetPassword', { uid:id, password:pass }); showCreds(m.name || '', m.email || '', pass, 'reset'); }
      catch (er){ b.disabled = false; if (er.code === 'not-enabled'){ recreateGuide(m, pass); break; } $('#npS').innerHTML = 'تعذّر تعيين كلمة المرور: ' + esc(er?.message || ''); }
      break; }
    case 'rr-del': await del('resetRequests', id); toast('أُزيل الطلب'); break;
    case 'otp-save': { const u = $('#oU').value.trim().replace(/\/+$/, ''); if (u && !/^https:\/\/[^\s]+$/.test(u) && !/^http:\/\/(127\.0\.0\.1|localhost)/.test(u)){ toast('الرابط يجب أن يبدأ بـ https://'); break; }
      { const p0 = (RAW.settings || []).find((x?: any) => x.id === 'public') || {}; await save('settings', 'public', { ...p0, otpUrl:u, otpOn:$('#oOn').checked && !!u, mailOn:!!(p0 as any).mailOn && !!u }); G.OTPCFG = otpCfgFrom({ otpUrl:u, otpOn:$('#oOn').checked, mailOn:!!(p0 as any).mailOn }); } ACC.tools = undefined; toast('حُفظت إعدادات الرسائل'); break; }
    case 'otp-test': { const u = $('#oU').value.trim().replace(/\/+$/, ''); $('#oS').textContent = 'جارٍ الاختبار…';
      try { const r = await fetch(u + '/health').then((x?: any) => x.json()); G.OTPCFG.url = u; await adminCall('adminPing', {});
        $('#oS').innerHTML = `<b class="ok">✓ الخدمة تعمل</b> · المشروع: <span dir="ltr">${esc(r.project || '')}</span> · Authentica: ${r.otp ? 'مربوط' : '<b class="bad">المفتاح غير مضاف</b>'} · القناة: ${esc(r.channel || '')} · أدوات المسؤول: تعمل ✓`; }
      catch (er){ $('#oS').innerHTML = `<b class="bad">✗ لم ينجح:</b> ${esc(er?.message || 'تحقّقي من الرابط والأسرار')}`; } break; }
    case 'copy-email': try { await navigator.clipboard.writeText(b.dataset.v); toast('نُسخ البريد'); } catch { toast(b.dataset.v); } break;
    case 'mem-recreate': { const m = RAW.members.find((x?: any) => x.id === id), pass = b.dataset.p; if (!m) break; b.disabled = true;
      try { await recreateUser(m, pass); showCreds(m.name || '', m.email || '', pass, 'reset'); }
      catch (er){ b.disabled = false; $('#rcS').innerHTML = er?.code === 'auth/email-already-in-use' ? '<b class="bad">الدخول القديم ما زال موجوداً في Firebase.</b> تأكدي من حذفه (الخطوة 1) ثم اضغطي مرة أخرى.' : esc(authMsg(er)); }
      break; }
    case 'mem-del2': {
      if (id === ST.ME.id) break;
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.innerHTML = `${icon('trash')}اضغطي مرة أخرى لتأكيد الحذف النهائي`; break; }
      b.disabled = true;
      try { await adminCall('adminDeleteUser', { uid:id }); closeModal(); toast('حُذف الحساب نهائياً، ويمكن إضافة بريده من جديد'); }
      catch (er){ if (er.code === 'not-enabled'){ const mm = RAW.members.find((x?: any) => x.id === id); await save('members', id, { ...mm, active:false, removed:true, removedAt:new Date().toISOString() }); closeModal(); toast('حُذف الحساب وأُوقف دخوله. يمكنك إضافة بريده من جديد لاحقاً.'); } else { b.disabled = false; toast('تعذّر الحذف: ' + (er?.message || '')); } }
      break; }
    case 'brand-save': {
      const name = $('#brName').value.trim();
      const app = ($('#brApp')?.value || '').trim(), ttl = ($('#brTitle')?.value || '').trim();
      await save('settings', 'branding', { name: name === DEFAULT_BRAND_NAME ? '' : name, logo: ACC.newLogo || G.BRAND.logo || '', app: app === DEFAULT_APP_NAME ? '' : app, title: ttl === DEFAULT_SIGN_TITLE ? '' : ttl, bg: $('#brBg')?.value || '' }); toast('حُفظت هوية الموقع'); setTimeout(brandLogoTSync, 2000); break; }
    case 'brand-reset': await save('settings', 'branding', { name: G.BRAND.name || '', logo:'', app: G.BRAND.app || '', title: G.BRAND.title || '', bg: G.BRAND.bg || '' }); $('#brLogo').src = DEFAULT_LOGO; ACC.newLogo = null; toast('استُعيد الشعار الافتراضي'); break;
    case 'backup': await backupData(b); break;
    case 'exp-menu': exportMenu(); break;
    case 'exp-pdf': await exportPage('pdf', b); if ($('#modalRoot').innerHTML) closeModal(); break;
    case 'exp-doc': await exportPage('doc', b); if ($('#modalRoot').innerHTML) closeModal(); break;
    case 'exp-print': await exportPage('print', b); break;
    case 'aud-preview': await auditPreview(b); break;
    case 'prev-edit': closeModal(); G.RUN.view = 'run'; fullRender(); break;
    case 'aud-pdf': await auditExport('pdf', b); break;
    case 'aud-pdf-en': await auditExport('pdf-en', b); break;
    case 'aud-doc': await auditExport('doc', b); break;
    case 'aud-print': await auditExport('print', b); break;
    case 'rv-selmode': RVSEL.on = !RVSEL.on; RVSEL.ids.clear(); updateView(); break;
    case 'rv-delsel': { if (ST.ROLE !== 'admin' && ST.ROLE !== 'quality') break; const ids: any[] = [...RVSEL.ids]; if (!ids.length) break;
      if (!confirm(`حذف ${ids.length} ${ids.length === 1 ? 'تقييم' : 'تقييمات'} نهائياً؟ لا يمكن التراجع، وتتغير أرقام التقارير والأهداف.`)) break;
      await withBusy(b, 'جارٍ الحذف…', async () => { let n = 0; for (const id of ids){ try { await del('reviews', id); n++; RVSEL.ids.delete(id); } catch {} }
        toast(n === ids.length ? `حُذف ${n} ${n === 1 ? 'تقييم' : 'تقييمات'}` : `حُذف ${n} من ${ids.length}، وتعذّر الباقي`); }); updateView(); break; }
    case 'rec-del': {
      if (ST.ROLE !== 'admin' && ST.ROLE !== 'quality') break;
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.innerHTML = `${icon('trash')}اضغطي مرة أخرى للتأكيد`; break; }
      closeModal(); await del(b.dataset.col, id); toast('حُذف السجل'); break; }
    case 'logout': await safeLogout(); break;
    case 'pw-toggle': { const bx = $('#pwBox'); if (!bx) break; const open = bx.hidden; bx.hidden = !open; document.querySelectorAll('[data-act="pw-toggle"]').forEach((x?: any) => { if (x.closest('.set-row')) x.hidden = open; }); if (open) bx.querySelector('input')?.focus(); else $('#pwF')?.reset(); break; }
    case 'auth-mode': authMode(b.dataset.m); break;
    case 'fg-via': FG.via = FG.via === 'phone' ? 'email' : 'phone'; FG.sent = false; forgotPaint(); $('#authErr').textContent = ''; $('#authOk').textContent = ''; $('#fgE').focus(); break;
    case 'fg-admin': await forgotAskAdmin(); break;
    case 'nu-all': ACC.hotels = []; ACC.paintH?.(); break;
    case 'nu-h': { const h = b.dataset.h; ACC.hotels = ACC.hotels.includes(h) ? ACC.hotels.filter((x?: any) => x !== h) : [...ACC.hotels, h]; ACC.paintH?.(); break; }
    case 'mem-reset': { const m = RAW.members.find((x?: any) => x.id === id); if (m?.email){ try { await ST.AUTH.sendPasswordResetEmail(m.email); toast('أُرسل رابط تعيين كلمة المرور إلى ' + m.email); } catch (er){ toast(authMsg(er)); } } break; }
    case 'imp-run': await importData(); break;
    case 'purge-run': await purgeData(); break;
    case 'nu-gen': $('#nuP').value = tempPass(); break;
    case 'mem-del': {
      if (id === ST.ME.id) break;
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.innerHTML = `${icon('trash')}تأكيد الحذف من القائمة`; break; }
      await del('members', id); toast('حُذف من القائمة. لإعادة إضافته احذفي حسابه أيضاً من لوحة Firebase'); break; }
    case 'rep-print': window.print(); break;
    case 'mem-all': { const m = RAW.members.find((x?: any) => x.id === id); if (m) await save('members', id, { ...m, hotels:[] }); break; }
    case 'mem-hotel': { const m = RAW.members.find((x?: any) => x.id === id); if (!m) break; const set = new Set(m.hotels||[]); set.has(b.dataset.h) ? set.delete(b.dataset.h) : set.add(b.dataset.h);
      await save('members', id, { ...m, hotels:[...set] }); break; }
    case 'mem-active': { const m = RAW.members.find((x?: any) => x.id === id); if (m && id !== ST.ME.id) await save('members', id, { ...m, active: m.active === false }); break; }
    case 'role-new': roleForm(); break;
    case 'role-rename': roleRenameForm(b.dataset.r); break;
    case 'mt-new': mtForm(); break;
    case 'mt-edit': mtForm(myTasks().find((x?: any) => x.id === id)); break;
    case 'mt-done': await mtToggle(id); break;
    case 'mt-tab': MT.tab = b.dataset.t; MT.arm = null; updateView(); break;
    case 'mt-import': await mtImport(b); break;
    case 'mt-del': if (MT.arm !== id){ MT.arm = id; updateView(); setTimeout(() => { if (MT.arm === id){ MT.arm = null; updateView(); } }, 4000); break; }
      MT.arm = null; await del('mytasks', id); toast('حُذفت المهمة'); break;
    case 'log-reload': LOGV.rows = null; updateView(); break;
    case 'gv-tab': GV.tab = b.dataset.t; fullRender(); break;
    case 'gv-src': GV.src = srcToggle(GV.src, b.dataset.s); updateView(); break;
    case 'gv-pdf': { const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ التجهيز…'; try { await gvPdf(); } catch (e7){ console.error(e7); toast('تعذّر تجهيز التقرير'); } finally { b.disabled = false; b.innerHTML = old; } break; }
    case 'gv-xlsx': await gvXlsx(); break;
    case 'gvr-open': gvrForm(); break;
    case 'gvr-pdf': case 'gvr-xlsx': case 'gvr-send': { GV.m = $('#gr_m').value; GV.src = srcRead('gr_s');
      if (act === 'gvr-send'){ await gvrSend(b); break; }
      const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ التجهيز…';
      try { if (act === 'gvr-pdf') await gvPdf(); else await gvXlsx(); } catch (e8){ console.error(e8); $('#gr_st').innerHTML = '<b class="bad">تعذّر تجهيز الملف</b>'; } finally { b.disabled = false; b.innerHTML = old; } break; }
    case 'qr-print': doPrint($('#qrGrid')); break;
    case 'rl-edit': rvLinksForm(); break;
    case 'rw-open': rwForm(); break;
    case 'aidoc-open': aiDocForm(); break;
    case 'mg-open': mgForm(); break;
    case 'msg-call': { const j0 = find('msgjobs', id), x0 = j0?.numbers?.[+b.dataset.i]; if (!j0 || !x0) break;
      const st = (S.inhouse || []).find((y?: any) => y.hotel === j0.hotel && y.n === x0.n && y.dd >= today());
      try { window.location.href = 'tel:+' + x0.n; } catch {}
      setTimeout(() => ccForm(null, { hotel:j0.hotel, room:st?.room || j0.room || '', guest:x0.guest || j0.guestName || st?.guest || '', depart:st?.dd || '', source:st ? ihCcSrc(st.source) : '', ...(st ? { stayId:st.id } : {}) }), 300); break; }
    case 'ih-tab': IH.tab = b.dataset.t; updateView(); break;
    case 'ih-imp': ihImportForm(); break;
    case 'ih-save': await ihSave(b); break;
    case 'ih-edit': ihEditForm(find('inhouse', id)); break;
    case 'ih-del': { const x0 = find('inhouse', id); if (!x0) break;
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.classList.add('danger'); b.title = 'اضغطي مرة ثانية لتأكيد الحذف'; toast(`اضغطي الحذف مرة ثانية لحذف ${x0.guest || 'النزيل'}`); setTimeout(() => { if (b.isConnected){ b.dataset.arm = ''; } }, 4000); break; }
      await del('inhouse', id); closeModal(); toast('حُذف النزيل من القائمة'); break; }
    case 'ih-call': { const x0 = find('inhouse', id); if (x0) ccForm(null, { hotel:x0.hotel, room:x0.room, guest:x0.guest, depart:x0.dd, source:ihCcSrc(x0.source), stayId:x0.id, ...(x0.resId ? { resId:x0.resId } : {}) }); break; }
    case 'ih-sched': { if (id){ const x0 = find('inhouse', id); if (x0) mgForm(x0.hotel, [x0]); break; }
      const by = ihRows(IH.hotel), l = [...by.now, ...by.soon].filter((x?: any) => x.n); if (!l.length){ toast('لا يوجد نزلاء بجوالات'); break; }
      const h0 = IH.hotel || l[0].hotel; mgForm(h0, l.filter((x?: any) => x.hotel === h0)); break; }
    case 'mg-save': await mgSave(b); break;
    case 'rv-xlsx': await rvXlsx(); break;
    case 'df-tab': DF.tab = b.dataset.t; V.deptf.update(); break;
    case 'df-sec': DF.sec = b.dataset.s; V.deptf.update(); break;
    case 'df-reply': deptReplyForm(b.dataset.id); break;
    case 'rca-dept': rcaDeptForm(b.dataset.id); break;
    case 'rca-dept-save': rcaDeptSave(b); break;
    case 'df-save': await deptReplySave(b); break;
    case 'pfw-why': pfWhy(b.dataset.pf, b.dataset.c || ''); break;
    case 'rw-pdf': case 'rw-xlsx': { RW.w = $('#rw_w').value; RW.h = $('#rw_h').value; const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ التجهيز…';
      try { if (act === 'rw-pdf') await rwPdf(); else await rwXlsx(); } catch (e9){ console.error(e9); $('#rw_st').innerHTML = '<b class="bad">تعذّر تجهيز الملف</b>'; } finally { b.disabled = false; b.innerHTML = old; } break; }
    case 'rl-save': await rvLinksSave(); break;
    case 'sch-new': schedForm(); break;
    case 'demo-copy': { try { await navigator.clipboard.writeText($('#dmLink').value); toast('نُسخ الرابط'); } catch { $('#dmLink').select(); } break; }
    case 'demo-open': case 'demo-close': { const p0 = (RAW.settings || []).find((x?: any) => x.id === 'public') || {};
      const part = act === 'demo-open' ? { demoOn:true, demoUntil:ymd(addDays(G.NOW, Number($('#dmDays')?.value || 10))) } : { demoOn:false };
      await save('settings', 'public', { ...p0, ...part }); toast(act === 'demo-open' ? 'فُتح الرابط حتى ' + fDate(part.demoUntil) : 'قُفل رابط النسخة التجريبية'); fullRender(); break; }
    case 'sop-add': sopForm(); break;
    case 'sop-edit': sopForm(sopPlan().find((x?: any) => x.id === b.dataset.id)); break;
    case 'sop-sch': sopSchedule(b.dataset.id); break;
    case 'sch-open': schedForm(find('schedules', id)); break;
    case 'sch-start': await schedStart(id); break;
    case 'sch-del': await del('schedules', id); closeModal(); toast('حُذفت الجولة المجدولة'); break;
    case 'plan-m': PLAN.m = shiftMonth(PLAN.m, Number(b.dataset.d)); updateView(); break;
    case 'doc-new': docForm(); break;
    case 'doc-edit': docForm(find('docs', id)); break;
    case 'doc-open': await docOpen(id); break;
    case 'doc-del': { if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.textContent = 'اضغطي مرة أخرى للتأكيد'; break; } const d = find('docs', id); await del('docs', id); if (d?.fileId) del('docfiles', d.fileId); closeModal(); toast('حُذفت الوثيقة'); break; }
    case 'wo-new': woForm(); break;
    case 'wo-edit': woForm(find('workorders', id)); break;
    case 'wo-st': { const w = find('workorders', id); if (!w) break; const st = b.dataset.s; await patch('workorders', id, { status:st, ...(st === 'مكتمل' ? { doneAt:new Date().toISOString() } : {}) }); toast(st === 'مكتمل' ? `أُنجز أمر الصيانة رقم ${w.no}` : 'بدأ التنفيذ'); break; }
    case 'wo-from-c': { const c = find('complaints', id); if (!c) break; woForm(null, { hotel:c.hotel, location:c.room ? 'غرفة ' + c.room : '', issue:c.description, category:c.category === 'تكييف' ? 'تكييف' : 'أخرى', source:'شكوى', refId:c.id }); break; }
    case 'ph-rm': { e.stopPropagation(); const col = b.dataset.col, f2 = b.dataset.f, pid = b.dataset.pid, rec = (RAW[col] || []).find((x?: any) => x.id === id); if (!rec) break;
      await patch(col, id, { [f2]:(rec[f2] || []).filter((x?: any) => x !== pid) }); del('photos', pid); toast('حُذفت الصورة'); if (col === 'workorders') setTimeout(() => woForm(find('workorders', id)), 300); break; }
    case 'role-edit': roleForm(b.dataset.r); break;
    case 'role-pick': ACC.rsel = b.dataset.r; updateView(); break;
    case 'user-pick': ACC.usel = b.dataset.id; updateView(); break;
    case 'acc-h': ACC.hotel = b.dataset.h; ACC.usel = null; ACC.q = ''; fullRender(); break;
    case 'vid-play': { const col = b.dataset.col || 'capa', c = col === 'auditItems' ? ((G.RUN.items || []).find((x?: any) => x.id === id) || find(col, id)) : find(col, id), v = c?.[b.dataset.f === 'afterVideos' ? 'afterVideos' : 'videos']?.[+b.dataset.i || 0]; if (v) vidPlay(v, vidPartDb, b.dataset.f === 'afterVideos' ? 'فيديو بعد الإصلاح' : col === 'capa' ? `فيديو الملاحظة ${c.wn || ''}` : `فيديو البند ${(c.idx ?? 0) + 1}`); break; }
    case 'cc-new': ccForm(); break;
    case 'sv-del': { const x = find('surveys', id); if (x && confirm('حذف هذا الاستبيان نهائياً؟')){ await del('surveys', x.id); toast('حُذف الاستبيان'); } break; }
    case 'sv-del-all': { const sk = (s?: any) => srcMatch(GV.src, s); await cDeleteMany(S.surveys.filter((x?: any) => (x.at || '').startsWith(GV.m) && sk(x)), 'استبيانات ' + monthName(GV.m) + (GV.src ? ' · ' + srcName(GV.src) : ''), 'surveys'); break; }
    case 'au-del-all': await auDeleteMany(); break;
    case 'a-del-all': { const f = F.a; await cDeleteMany(S.capa.filter((a?: any) => capaOk(a, f)), 'الإجراءات المعروضة حسب الفلاتر الحالية' + (f.src ? ' · ' + (CAPA_SRC.find((x?: any) => x[0] === f.src) || [, ''])[1] : ''), 'capa'); break; }
    case 'msg-tab': MV.tab = b.dataset.t; fullRender(); break;
    case 'msg-new': msgForm(); break;
    case 'msg-edit': msgForm(find('msgjobs', id)); break;
    case 'msg-del': { const j = find('msgjobs', id); if (j && confirm(`حذف رسائل «${j.tplName}» (${(j.numbers || []).length} رقم)؟`)){ await del('msgjobs', j.id); toast('حُذفت'); } break; }
    case 'msg-wa': { const j = find('msgjobs', b.dataset.id); if (j) await msgWaOne(j, +b.dataset.i); break; }
    case 'msg-all': msgAll(b.dataset.id); break;
    case 'msg-xlsx': await msgXlsx(); break;
    case 'msg-next': { const j = find('msgjobs', b.dataset.id), i = j ? (j.numbers || []).findIndex((x?: any) => x.st !== 'sent') : -1; if (i >= 0){ await msgWaOne(j, i); msgAll(j.id, true); } break; }
    case 'msg-skip': { MSGQ.skip.add(b.dataset.n); msgAll(b.dataset.id, true); break; }
    case 'msg-tpl': msgTplForm(); break;
    case 'msg-copy': { const t = document.querySelector(`[data-mt="${b.dataset.id}"][data-k="${b.dataset.l || 'ar'}"]`); try { await navigator.clipboard.writeText(t.value); toast('نُسخ النص'); } catch { t.select(); } break; }
    case 'cc-kpi': { const k = b.dataset.s; CCV.st = CCV.st === k ? '' : k; if ($('#ccS')) $('#ccS').value = CCV.st; ccRows().forEach((x?: any) => CC_OPEN.add(x.date || '')); (CC_OPEN as any).init = 1; updateView();
      $('#body')?.scrollIntoView({ behavior:'smooth', block:'start' }); break; }
    case 'cc-day': { if (e.target.closest('.day-del')) break; const d = b.dataset.d; CC_OPEN.has(d) ? CC_OPEN.delete(d) : CC_OPEN.add(d); updateView(); break; }
    case 'cc-open-all': { if (CC_OPEN.size) CC_OPEN.clear(); else ccRows().forEach((x?: any) => CC_OPEN.add(x.date || '')); (CC_OPEN as any).init = 1; updateView(); break; }
    case 'cc-del': { const x = find('courtesy', id); if (x && confirm(`حذف مكالمة الغرفة ${x.room || ''}${x.guest ? ' (' + x.guest + ')' : ''} نهائياً؟`)){ await del('courtesy', x.id); toast('حُذفت المكالمة'); } break; }
    case 'cc-del-day': { const d = b.dataset.d; await cDeleteMany(ccRows().filter((x?: any) => (x.date || '') === d), 'مكالمات ' + fLong(parseD(d)), 'courtesy'); break; }
    case 'cc-del-all': await cDeleteMany(ccRows(), 'كل المكالمات المعروضة حسب الفلاتر الحالية', 'courtesy'); break;
    case 'ki-open': kiForm(); break;
    case 'ki-save': await kiSave(b); break;
    case 'cc-edit': ccForm(find('courtesy', id)); break;
    case 'cc-xlsx': await withBusy(b, 'جارٍ التجهيز…', ccXlsx); break;
    case 'xc-new': xcForm(); break;
    case 'xc-edit': xcForm(find('extcomplaints', id)); break;
    case 'xc-kpi': XV.st = id; fullRender(); break;
    case 'xc-xlsx': xcXlsx().catch(() => toast('تعذّر تجهيز الملف')); break;
    case 'xc-cfg': if (xcIsMgr()) xcCfgForm(); break;
    case 'xc-fwd': { const x0 = find('extcomplaints', id); if (x0 && xcIsMgr()) xcFwdForm(x0); break; }
    case 'xc-notc': case 'xc-back': { const x0 = find('extcomplaints', id); if (!x0 || !xcIsMgr()) break;
      if (act === 'xc-notc' && !confirm('تأكيد: هذا الإيميل ليس شكوى ولا يحتاج تحويلاً؟ (يبقى محفوظاً ويمكن إرجاعه)')) break;
      await patch('extcomplaints', id, { review: act === 'xc-notc' ? 'dismissed' : 'pending', log:[...(x0.log || []), xcLogE(act === 'xc-notc' ? 'صُنّفت «ليست شكوى»' : 'أُرجعت للمراجعة')].slice(-100) }); break; }
    case 'xc-log': { const x0 = find('extcomplaints', id), note = (prompt('ما الذي تم؟ (مثال: اتصلنا بالنزيل واعتذرنا وعوّضناه بليلة)') || '').trim(); if (!x0 || !note) break;
      await patch('extcomplaints', id, { log:[...(x0.log || []), xcLogE(note)].slice(-100) }); toast('أُضيفت المتابعة'); break; }
    case 'nav-grp': window.__hqiShell.navGrp(b.dataset.g); break; // [react-shell] src/shell/Rail.tsx
    case 'ld-pick': LD[b.dataset.k] = b.dataset.id; updateView(); if (matchMedia('(max-width:760px)').matches) b.closest('.ld')?.querySelector('.ld-detail')?.scrollIntoView({ behavior:'smooth', block:'start' }); break;
    case 'role-del': {
      const r = b.dataset.r; if (RAW.members.some((m?: any) => !m.removed && m.role === r)){ toast('لا يمكن حذف دور مستخدَم. غيّري دور المستخدمين أولاً.'); break; }
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.textContent = 'اضغطي مرة أخرى للتأكيد'; break; }
      if (['admin', 'quality'].includes(r)) break;
      const st: Record<string, any> = { ...rolesDoc() }; delete st.id;
      if (ROLE_DEF[r]) st.hidden = [...new Set([...(st.hidden || []), r])];   // a built-in role is hidden and can be brought back
      else { const c: Record<string, any> = { ...(st.custom || {}) }; delete c[r]; delete st[r]; st.custom = c; }
      ACC.rsel = 'quality'; await save('settings', 'roles', st); closeModal(); toast('حُذف الدور'); break; }
    case 'role-unhide': { const st: Record<string, any> = { ...rolesDoc() }; delete st.id; st.hidden = []; await save('settings', 'roles', st); toast('استُعيدت الأدوار المحذوفة'); break; }
    case 'perm-toggle': {
      const r = b.dataset.r, pk = b.dataset.p; if (r === 'admin') break;
      const st = RAW.settings.find((x?: any) => x.id === 'roles') || {}; const cur0 = Object.fromEntries(Object.keys(roleDefs()).filter((x?: any) => x !== 'admin').map((x?: any) => [x, permsOf(x)]));
      const set = new Set(cur0[r]); b.checked ? set.add(pk) : set.delete(pk); cur0[r] = ALL_P.filter((x?: any) => set.has(x));
      await save('settings', 'roles', { ...st, ...cur0, sopv:true }); toast('حُفظت الصلاحيات'); break; }
    case 'perm-lvl': {
      const r = b.dataset.r, pk = b.dataset.p, v = b.dataset.v; if (r === 'admin') break;
      const st = RAW.settings.find((x?: any) => x.id === 'roles') || {}; const cur0 = Object.fromEntries(Object.keys(roleDefs()).filter((x?: any) => x !== 'admin').map((x?: any) => [x, permsOf(x)]));
      const use = new Set(cur0[r]), vw = new Set(viewOf(r)); use.delete(pk); vw.delete(pk); if (v === 'use') use.add(pk); if (v === 'view') vw.add(pk);
      cur0[r] = ALL_P.filter((x?: any) => use.has(x)); const view: Record<string, any> = { ...((st as any).view || {}), [r]:ALL_P.filter((x?: any) => vw.has(x)) };
      const { id:_i, ...rest } = st as any; await save('settings', 'roles', { ...rest, ...cur0, view, sopv:true, pv6:true, pv7:true }); toast(v === 'view' ? 'صارت هذه الصلاحية «عرض» فقط' : v === 'use' ? 'صارت هذه الصلاحية «استخدام»' : 'أُزيلت الصلاحية'); break; }
    case 'perm-reset': { const st: Record<string, any> = { ...rolesDoc() }; delete st.id; delete st.view; Object.keys(ROLE_DEF).filter((k?: any) => k !== 'admin').forEach((k?: any) => { st[k] = ROLE_DEF[k].perms; }); await save('settings', 'roles', { ...st, sopv:true, pv6:true, pv7:true }); toast('استُعيدت الصلاحيات الافتراضية'); break; }
    case 'hotel-new': hotelForm(); break;
    case 'hotel-edit': hotelForm(RAW.hotels.find((x?: any) => x.id === id)); break;
    case 'hotel-toggle': { const h = RAW.hotels.find((x?: any) => x.id === id); if (h){ await save('hotels', id, { ...h, archived: !h.archived }); toast(h.archived ? 'فُعِّل الفندق' : 'أُوقف الفندق'); } break; }
    case 'ptask': {
      const p = periodicOn(G.NOW).find((x?: any) => x.key === b.dataset.k && x.period === b.dataset.p); if (!p) break;
      const ex = find('tasks', perId(p));
      await save('tasks', perId(p), { date:today(), task:p.title, axis:p.axis, output:p.out, periodic:true, period:p.period, done: !ex?.done }); break; }
    case 'per-go': if (b.dataset.rep) REP.tab = b.dataset.rep; break;
    case 'rep-tab': REP.tab = b.dataset.t; fullRender(); break;
    case 'rep-pdf': await exportPdf(b); break;
    case 'rep-xlsx': await exportXlsx(b); break;
    case 'rca-new': rcaForm(); break;
    case 'rca-edit': rcaForm(find('rca', id)); break;
    case 'rca-from-c': rcaForm(null, { sourceType:'شكوى', sourceId:id }); break;
    case 'rca-trn': case 'rca-sop': { const r = find('rca', b.dataset.id); if (!r) break; const dept = rcaDept(r) || r.owner || '', root = String(r.root || r.problem || '').trim(), sol = String(r.solution || '').trim();
      if (act === 'rca-trn') followTrn({ hotel:r.hotel, dept, topic:root ? `معالجة: ${root}` : r.problem, note:[sol && `الحل: ${sol}`, r.prevention && `الوقاية: ${r.prevention}`].filter(Boolean).join(' · '), rcaId:r.id });
      else followSop({ hotel:r.hotel, dept, owner:r.owner, text:[root && `السبب: ${root}`, sol && `الحل: ${sol}`, r.prevention && `الوقاية: ${r.prevention}`].filter(Boolean).join(' — ') || r.problem, rcaId:r.id });
      break; }
    case 'rca-from-a': rcaForm(null, { sourceType:'ملاحظة', sourceId:id }); break;
    case 'rca-done': { const r0 = find('rca', id); if (r0 && !(r0.photosAfter || []).length && !confirm('لا توجد صورة بعد تنفيذ الإجراء. إغلاق التحليل نهائياً مع ذلك؟')) break;
      await patch('rca', id, { status:'مغلق', closedAt:new Date().toISOString(), log:[...(r0?.log || []), { at:new Date().toISOString(), by:ST.ME.name || '', note:'أُغلق التحليل نهائياً' }] }); toast('أُغلق التحليل'); break; }
    case 'rca-log': { const r0 = find('rca', id), note = (prompt('ما الذي تم في المتابعة؟ (مثال: تم تغيير الخلاط وفحص التسريب)') || '').trim().slice(0, 300); if (!r0 || !note) break;
      await patch('rca', id, { log:[...(r0.log || []), { at:new Date().toISOString(), by:ST.ME.name || '', note }] }); toast('أُضيفت المتابعة'); break; }
    case 'rca-reopen': await patch('rca', id, { status:'مفتوح' }); break;
    case 'rca-del': case 'tr-del': {
      if (b.dataset.arm !== '1'){ b.dataset.arm = '1'; b.innerHTML = `${icon('trash')}تأكيد الحذف`; break; }
      closeModal(); await del(act === 'rca-del' ? 'rca' : 'trainings', id); toast('حُذف السجل'); break; }
    case 'tr-new': trainingForm(); break;
    case 'tr-edit': trainingForm(find('trainings', id)); break;
    case 'go-round': G.PICK.hotel = b.dataset.h; G.PICK.cl = null; if (G.RUN.id) leaveAudit(); location.hash = 'rounds'; break;
    case 'pick-h': G.PICK.hotel = id; updateView(); break;
    case 'pick-role': G.PICK.role = b.dataset.r; updateView(); break;
    case 'pick-cl': if (G.PICK.cl !== id) G.PICK.role = ''; G.PICK.cl = id; updateView(); setTimeout(() => $('#pickRoom')?.focus(), 0); break;
    case 'cl-edit': openEditor(id); break;
    case 'cl-new': openEditor(); break;
    case 'start-audit': startAudit(); break;
    case 'open-audit': openAudit(id); break;
    case 'svc-scan': scanPhotos(); break;
    case 'files-mig': filesMigrate(); break;
    case 'fo-send': foSend(); break;
    case 'df-fold': DF.fold = b.dataset.k || ''; DF.tab = 'open'; updateView(); scrollTo(0, 0); break;
    case 'page-hide': { const r = b.dataset.r, k = b.dataset.k, st: Record<string, any> = { ...rolesDoc() }; delete st.id; st.hide = { ...(st.hide || {}) };
      const l = new Set(st.hide[r] || []); l.has(k) ? l.delete(k) : l.add(k); st.hide[r] = [...l];
      await save('settings', 'roles', st); toast(l.has(k) ? `أُخفيت «${VIEWS[k]?.title || k}» من هذا الدور` : `ظهرت «${VIEWS[k]?.title || k}» لهذا الدور`); break; }
    case 'db-stat': dbStat(); break;
    case 'db-copy': dbCopy(); break;
    case 'db-go': dbGo(); break;
    case 'db-back': dbBack(); break;
    case 'nt-test-k': { const k = b.dataset.k; let st = b.nextElementSibling?.classList?.contains('nt-st') ? b.nextElementSibling : null;
      // the result shows right under the button (the page's own note is at the bottom, out of sight), the button waits, and a toast confirms
      if (!st){ st = document.createElement('p'); st.className = 'note nt-st'; st.style.margin = '8px 0 0'; b.after(st); }
      const old = b.innerHTML; b.disabled = true; b.textContent = 'جارٍ الإرسال…'; setTimeout(() => { b.disabled = false; b.innerHTML = old; }, 90000);
      st.textContent = k === 'backup' ? 'جارٍ تجهيز النسخة وإرسالها… قد يأخذ دقيقة' : 'جارٍ الإرسال…';
      try { const r = await worker('/automail/test', { kind:k }, await ST.AUTH.currentUser.getIdToken());
        const msg = k === 'backup' ? (r.sent ? `${r.drive ? 'حُفظت النسخة في Google Drive وأُرسل رابطها' : 'أُرسلت النسخة الاحتياطية'} (${r.total} سجل)${r.photoFiles ? ` · الصور: ${r.photos} صورة في ${r.photoFiles} ملف${r.photosPending ? '، والباقي يُكمل تلقائياً كل ساعة' : ''}` : ''}${r.photoErr ? ` · الصور: ${r.photoErr}` : ''}` : r.skipped || 'لم تُرسل') : `أُرسل التذكير لـ ${r.hotels || 0} فندق`; st.innerHTML = `<b class="ok-t">${esc(msg)}</b>`; toast(msg); b.disabled = false; b.innerHTML = old; }
      catch (er){ const m = (er?.message || 'تعذّر الاتصال بخدمة الرسائل') + ' — احفظي الإعدادات أولاً وتأكدي من لصق أحدث كود لخدمة الرسائل'; st.innerHTML = `<b class="bad">${esc(m)}</b>`; toast(m); b.disabled = false; b.innerHTML = old; } break; }
    case 'nt-test-rv': { const st = $('#ntS'); st.textContent = 'جارٍ إرسال تقرير التقييمات…';
      try { const em = $('#nt_rt').value.split(/[\n,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
        const n0 = (RAW.settings || []).find((x?: any) => x.id === 'notify') || {}; if (!em.length){ st.innerHTML = '<b class="bad">اكتبي إيميلاً في «يُرسل إلى»</b>'; break; }
        if (JSON.stringify((n0 as any).reviewDailyTo || []) !== JSON.stringify(em)){ const { id:_i, ...k } = n0 as any; await save('settings', 'notify', { ...k, reviewDailyTo:em, reviewDailyHour:Number($('#nt_rh').value) || 8, reviewDailyOn:$('#nt_rv').checked }); }
        const r = await worker('/automail/test', { kind:'reviews' }, await ST.AUTH.currentUser.getIdToken());
        st.innerHTML = r.sent ? `<b class="ok-t">أُرسل تقرير التقييمات إلى ${esc(em.join('، '))}</b>` : `<b class="bad">${esc(r.skipped || 'لم يُرسل')}</b>`; }
      catch (e){ st.innerHTML = `<b class="bad">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال')}${e?.code === 'not-found' ? ' — حدّثي كود خدمة الرسائل' : ''}</b>`; } break; }
    case 'nt-test': { const st = $('#ntS'); st.textContent = 'جارٍ الإرسال…';
      try { const r = await worker('/automail/test', {}, await ST.AUTH.currentUser.getIdToken());
        st.innerHTML = r.skipped ? '<b class="bad">احفظي الإعدادات أولاً</b>' : `<b class="ok">✓ تم.</b> ${r.digest ? 'أُرسل الملخص اليومي.' : 'لم يُرسل ملخص (فعّليه واكتبي الإيميلات ثم احفظي).'} ${r.escalated ? `وصُعِّد ${r.escalated} بنداً متأخراً.` : ''}`; }
      catch (er){ st.innerHTML = `<b class="bad">لم ينجح:</b> ${esc(er?.code === 'not-found' ? 'حدّثي كود خدمة الرسائل في Cloudflare بالملف الجديد' : er?.message || 'تحقّقي من خدمة الرسائل')}`; } break; }
    case 'app-install': if (G.INSTALL_EVT){ G.INSTALL_EVT.prompt(); const r = await G.INSTALL_EVT.userChoice.catch(() => null); if (r?.outcome === 'accepted') G.INSTALL_EVT = null; } break;
    case 'inc-tab': G.INC.tab = b.dataset.t; fullRender(); break;
    case 'inc-new': incForm(); break;
    case 'inc-edit': incForm(find('incidents', id)); break;
    case 'lf-new': lfForm(); break;
    case 'lf-edit': lfForm(find('lostfound', id)); break;
    case 'inc-capa': { const x = find('incidents', id); if (!x) break; const cid = newId('a'), no = nextCapaNo();
      await save('capa', cid, { no, hotel:x.hotel, dept:'الأمن والسلامة', observation:`حادثة (${x.type}${x.location ? ' — ' + x.location : ''}): ${x.description}`, source:'حادثة', owner:'مدير الفندق', due:ymd(addDays(G.NOW, 7)), status:'مفتوحة', closedAt:'', incidentId:id });
      await patch('incidents', id, { capaId:cid, status: x.status === 'مفتوحة' ? 'قيد المعالجة' : x.status }); toast(`أُنشئ الإجراء التصحيحي رقم ${no}`); break; }
    case 'sup-new': supForm(); break;
    case 'sup-edit': supForm(find('suppliers', id)); break;
    case 'sup-eval': supEval(find('suppliers', id)); break;
    case 'cp-eff': { const a = find('capa', id); if (!a) break; const eff = b.dataset.v === '1';
      await patch('capa', id, { verifiedAt:new Date().toISOString(), verifiedBy:ST.ME.id || '', verifiedByName:ST.ME.name || '', effective:eff });
      if (!eff){ const nid = newId('a'), no = nextCapaNo();
        await save('capa', nid, { no, hotel:a.hotel, dept:a.dept, observation:`تكررت المشكلة بعد إغلاق الإجراء رقم ${a.no}: ${a.observation}`, source:a.source || 'متابعة', owner:a.owner, due:ymd(addDays(G.NOW, 7)), status:'مفتوحة', closedAt:'', reopenOf:id, auditId:a.auditId || '' });
        toast(`سُجّلت عدم الفعالية وفُتح إجراء جديد رقم ${no}`); } else toast('سُجّل أن الإجراء فعّال'); break; }
    case 'ls-add': { const l = listsRead(); l.types.push({ n:'', d:l.depts[0] || DEPTS[0], s:60 }); DEPTS.splice(0, DEPTS.length, ...(l.depts.length ? l.depts : DEPTS)); REQ_TYPES.splice(0, REQ_TYPES.length, ...l.types.map((t?: any) => [t.n, t.d, t.s])); listsRedraw(); $('#lsTypes .ls-row:last-child [data-ln]')?.focus(); break; }
    case 'ls-rm': { const l = listsRead(); const all: any[] = [...document.querySelectorAll('#lsTypes .ls-row')]; all[+b.dataset.i]?.remove(); break; }
    case 'ls-reset': await save('settings', 'lists', { ...((RAW.settings || []).find((x?: any) => x.id === 'lists') || {}), depts:DEF_DEPTS, types:DEF_REQ_TYPES.map(([n, d, s2]: any) => ({ n, d, s:s2 })), targets:{} }); applyLists(); listsRedraw(); toast('استُعيدت القوائم الافتراضية'); break;
    case 'plan-edit': planForm(); break;
    case 'pick-arch': G.PICK.arch = !G.PICK.arch; G.PICK.cl = null; updateView(); break;
    case 'aud-reviewed': { const a = curAudit(); if (!a) break; await patch('audits', a.id, { reviewedAt:new Date().toISOString(), reviewedBy:ST.ME.id || '', reviewedByName:ST.ME.name || '' }); G.RUN.sumBuilt = false; scheduleUpdate(); toast('سُجّلت مراجعة التقرير'); break; }
    case 'ans': answer(+b.dataset.i, b.dataset.r, b.dataset.l); break;
    case 'ai-note': { const i = +b.dataset.i; G.RUN.open[i] = !G.RUN.open[i]; updateView(); if (G.RUN.open[i]) $('#nt-'+i)?.focus(); break; }
    case 'run-back': leaveAudit(); break;
    case 'run-edit': G.RUN.view = 'run'; fullRender(); break;
    case 'run-next': {
      const a = curAudit(), m = itemMap(); if (!a) break;
      const nx = a.items.findIndex((_?: any, k?: any) => !m[k]?.result);
      if (nx < 0) toast('كل البنود مُجابة'); else $('#ai-'+nx).scrollIntoView({ behavior:'smooth', block:'start' });
      break; }
    case 'run-finish': {
      const a = curAudit(); if (!a) break; const c = calc(a, runItems());
      if (c.answered < c.total) window.__hqiModal.open('finishRound', { left:c.total - c.answered }); // [react-modal] src/modals/SystemModals.tsx
      else await finishAudit();
      break; }
    case 'finish-yes': await finishAudit(); break;
    case 'audit-del': {
      if (!G.RUN.delArm){ G.RUN.delArm = true; b.innerHTML = `${icon('trash')}تأكيد حذف الجولة`; setTimeout(() => { G.RUN.delArm = false; if (b.isConnected) b.innerHTML = `${icon('trash')}حذف`; }, 4000); break; }
      const a = curAudit(); if (!a) break;
      const its = runItems(); const aid = a.id;
      leaveAudit();
      for (const it of its) await del('auditItems', it.id);
      await del('audits', aid);
      toast('حُذفت الجولة. الإجراءات التصحيحية المرتبطة بقيت في سجلها');
      break; }
    case 'ed-add': { syncEditor(); const g = b.dataset.g; let at = -1; G.ED.items.forEach((it?: any,k?: any) => { if ((it.g||'') === g) at = k; });
      G.ED.items.splice(at + 1, 0, { t:'', g }); renderEditor(at + 1); break; }
    case 'ed-addg': { syncEditor(); let n = 'مجموعة جديدة', k = 2; while (G.ED.items.some((i?: any) => i.g === n)) n = 'مجموعة جديدة ' + k++;
      G.ED.items.push({ t:'', g:n }); renderEditor(G.ED.items.length - 1); break; }
    case 'ed-del': syncEditor(); G.ED.items.splice(+b.dataset.k, 1); renderEditor(); break;
    case 'ed-crit': syncEditor(); { const it = G.ED.items[+b.dataset.k]; if (it) it.c = !it.c; } renderEditor(); break;
    case 'ed-delg': syncEditor(); G.ED.items = G.ED.items.filter((i?: any) => (i.g||'') !== b.dataset.g); renderEditor(); break;
    case 'ed-save': await saveEditor(); break;
    case 'ed-rm': syncEditor();
      if (!G.ED.rmArm){ G.ED.rmArm = true; renderEditor(); break; }
      await del('checklists', G.ED.id); if (G.PICK.cl === G.ED.id) G.PICK.cl = null; G.ED = null; closeModal(); toast('حُذفت القائمة'); break;
  }
});
document.addEventListener('change', async (e?: any) => {
  const sel = e.target.closest?.('[data-mrole]'); if (!sel || !can('users') || sel.dataset.mrole === ST.ME.id) return;
  const m = RAW.members.find((x?: any) => x.id === sel.dataset.mrole); if (m){ await save('members', m.id, { ...m, role: sel.value }); toast('حُفظ الدور'); }
});
document.addEventListener('keydown', (e?: any) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-act]')){ e.preventDefault(); e.target.click(); } });
document.addEventListener('keydown', (e?: any) => { if (e.key === 'Escape') closeModal(); });
G.lastW = innerWidth > 860;
addEventListener('resize', () => { const w = innerWidth > 860; if (w !== G.lastW){ G.lastW = w; renderNav(); } });
setInterval(() => { if (!$('#clock')) return; const d = today(); G.NOW = new Date(); tickClock(); if (today() !== d) fullRender(); else if (!$('#modalRoot').innerHTML) updateView(); }, 30000);
/* ================= extended quality suite: guest voice, NPS, sentiment, scheduling, documents, maintenance, audit log ================= */
LIBS.qr = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
LIB_SRI[LIBS.qr] = 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k';
document.addEventListener('toggle', (e?: any) => { const d = e.target; if (d.classList?.contains('src-dd')) d.open ? SRC_OPEN.add(d.dataset.id) : SRC_OPEN.delete(d.dataset.id); }, true);
document.addEventListener('click', (e?: any) => { document.querySelectorAll('.src-dd[open]').forEach((d?: any) => { if (!d.contains(e.target)) d.open = false; }); });
document.addEventListener('change', (e?: any) => { const d = e.target.closest?.('.src-dd'); if (d){ const v = srcRead(d.dataset.id); d.querySelector('summary').textContent = v ? srcName(v) : 'كل المصادر'; } });
G.GL = (() => { let v = ''; try { v = localStorage.getItem('qa-glang') || ''; } catch {} const l = (v || (navigator.language || 'ar').slice(0,2)).toLowerCase(); return GT[l] ? l : 'ar'; })();
G.GM_T = 0;
G.GM_ST = {};
G.WK_AUTO_TRIED = false;
// automatic monthly sending: done by the first quality manager who opens the platform after the month starts
G.MR_AUTO_TRIED = false;
new MutationObserver((ms?: any) => ms.forEach((m?: any) => m.addedNodes.forEach(pwEyes))).observe(document.body, { childList:true, subtree:true });
pwEyes(document.body);
if (WALKTOK){ walkReplyBoot(); startDmy(); }
else if (AVTOK) avBoot();
else if (GUEST) guestBoot();
else { tickClock(); bindAuth(); applyBranding(); renderPrefs(); startTranslator(); startDmy(); initStore(); }
addEventListener('hashchange', () => {});
/* [react-bridge] the read-only window React uses to reach this file's state and helpers.
   Getters, because most of these are reassigned (RAW/S collections, ROLE, cur, loaded…). */
window.HQI = Object.freeze({
  get V(){ return V; }, get S(){ return S; }, get RAW(){ return RAW; }, get VIEWS(){ return VIEWS; }, get IC(){ return IC; },
  get GLOSS(){ return GLOSS; }, get ROLE(){ return ST.ROLE; }, get ME(){ return ST.ME; }, get cur(){ return ST.cur; },
  get loaded(){ return ST.loaded; }, get DEMO(){ return ST.DEMO; }, get NOACCESS(){ return ST.NOACCESS; },
  get NOW(){ return G.NOW; }, get LD(){ return LD; },
  can, canAct, viewAllowed, hotels, hName, icon, esc, fDate, fDateY, fTime, dur, dayDiff, today, ymd, addDays,
  toast, find, scheduleUpdate, updateView, fullRender, header, photoSrc, countBy, glossify, trText,
  // suppliers
  SUP_CRIT, supAvg, supGrade, supForm, supEval,
  // approved reports
  PUB_AUD, pubMine, canPub,
  // maintenance work orders
  WV, woState,
  // observation walks
  W, walkOf, walkItems, walkStats, fState, canWalk, ownRounds,
  // training & SOP monthly report
  TRR, trrPaper, fitPapers, monthName, sopAudits,
  // round planning calendar
  PLAN, schState,
  // documents
  DV, get DEPTS(){ return DEPTS; },
  // compliance, licences, risks
  CMP, CMP_TYPES, cmpType, cmpNext, cmpState,
  // AI quality center
  AIC, AI_AGENTS, aiOn, aiCfg, aiPilot, agentOn, aicLog, pilotStats,
  // guest WhatsApp messages
  MV, IH, get MSG_WA(){ return G.MSG_WA; }, msgCheckWa, msgState, msgDue, msgPending, msgLangName, msgFmtN, msgReplySet,
  hotelOf, canDelC, ihCard, ihBind,
  // department SOP training reports
  SOPR, soprMine, soprOn, soprList, myDept, canSee, tpSent, tpState, tpIsDone, tpFold, drHtml,
  // employee training files
  TFL, trfMine, trnPeople, trnNorm, trfCerts, TRN_LV, inM, trnProfile,
  // corrective actions
  F, aState, capaOk, verifyDue, CAPA_SRC, capaSrc, capaBy, dueTxt, aiBox,
  // root cause analysis
  rcaState, rcaSource, WHY_Q, rcaDept,
  // courtesy calls + in-house guests
  CCV, CC_OPEN, ccRows, ccState, fLong, parseD, ihRows, ihCalls, ihJobs, ihLeft, ihFull, ihMiss,
  // incidents and lost & found
  get INC(){ return G.INC; }, LF_KEEP, sevCls,
  // my department
  DF, dfFolders, myDeptItems, myDeptComplaints, myDeptReviews, myDeptRca, deptRevItems, isNeg, scoreTxt, cState,
  // KPIs
  get KTAB(){ return G.KTAB; }, get KSEL(){ return G.KSEL; }, set KSEL(v: any){ G.KSEL = v; }, get kpiMonth(){ return G.kpiMonth; }, set kpiMonth(v: any){ G.kpiMonth = v; },
  KPIS, evalKpi, kpiMonths, kpiOn, shiftMonth, signed, r1, fmtV, deltaTxt, slaListHtml, pfBreakHtml,
  aicRender, optShell, optBind, optRender,
  // complaints
  C_OPEN, get C_ALLD(){ return G.C_ALLD; }, roomN, rcaRepeats, rcaAutoScan, overdueUnesc, cFiltered, cDept, guestNoCard, foCard, cTallyHtml,
  // external complaints
  XV, XC_AUTH, XC_OPEN, xcCfg, xcIsMgr, xcState, xcRows, xcOnTime, xcDeadline, xcAuth, fDT,
  // guest voice
  GV, SV_SRC, SRC_OPEN, SRC_KEYS, srcName, srcLbl, srcMatch, npsOf, svSrc, qrCodesHtml, paintQrs,
  // day close
  get prioDraft(){ return G.prioDraft; }, set prioDraft(v: any){ G.prioDraft = v; }, nextWorkday, overdueA, dayPlan,
  // SOP follow-up
  SOPF, sopRows, sopPct, SOP_TARGET, SOP_REDO, tpRows, tpItem,
  // reports
  REP, REP_HUB, AIR, MINE, get OTPCFG(){ return G.OTPCFG; }, weekSun, repHs, winAll, airTab,
  mrPapers, withRepHotels, weeklyHtml, weeklyData, monthlyHtml, monthlyData, mineHtml,
  // audit rounds
  AUR, aurSopOnly, aurCl, aurAudits, aurCapa, audrUse, hubOn, gradeCls, fPct, sopMatrixHtml,
  // training
  TRN, trnEng, improvement, trnPath, trnPathTable, trnDevHtml, trplanHtml, pad,
  // field rounds (checklist rounds); a round in progress stays a legacy page
  get RUN(){ return G.RUN; }, get PICK(){ return G.PICK; }, KIND_LBL, RM_PF, QC_TYPES, ROOMS_ONLY, formVisible, toReview, auditWaitingAfter,
  roundsResume, setAuShown: (l?: any) => { G.AU_SHOWN = l; },
  // «يومي»
  blocksFor, toMin, t12, openC, overdueC, unreplied, tFolded, focusCard, periodicCard, myTasksCard, myTasks, schedCard, aiTodayCard, paintReviewQueue,
  // «لوحتي»
  roleName, get MYHOTELS(){ return ST.MYHOTELS; }, homeGroups, sopLate, trnDPaths,
  // reviews
  PLATFORMS, rvWeeks, wkLabel, wkRange, fuTxt, byLine, sentimentCard, rgTabs, pfWeekCard, kudosHtml, repeatAlerts, badImpactAlerts, RVX, RVSEL,
  get LD_ALL(){ return G.LD_ALL; }, setPFW: (v?: any) => { G.PFW = v; },
  // settings (the forms and lists inside each section are still drawn by accStaticFill / accMainFill)
  ACC, ACC_SECTIONS, ACC_GROUPS, accTabs, railSettings, accHotelOf, accHotelName, inHotel, roleDefs, accTilesHtml, accStaticFill, accMainFill,
  get USAGE(){ return G.USAGE; }, usageEst,
  // shared cards of «يومي» and «لوحتي»
  MT, FREQ, mtState, mtDue, mtWhen, myScheds, periodicOn, perId, NAV_GROUPS, navHidden, homeStats, LOCALE: L, roundFollowUps, isQualityLead,
  // training plan, paths and profiles
  tpRep, tpTitle, drList, DR_CLS, trnPathOf, trnCfg, trnStages,
  // review cards
  get PFW(){ return G.PFW; }, get RGT(){ return G.RGT; }, cwSat, cwDay, pfPeriod, fmtCh, pctS, snapsOf, ratingGoals, rgCalc, PF_RULE, rvStat, effTxt, pfImpact, PF_TYPICAL,
  pfEtaTxt, fmtDays, sentOf, topicsOf, staffNames,
  // complaint, KPI and guest cards
  cTallyBase, shiftOf, C_TAL, cwRoomN, rcaProb, kSlaRows, get SLA_OPEN(){ return G.SLA_OPEN; }, setSlaOpen: (v?: any) => { G.SLA_OPEN = v; }, foSees, guestUrl, lockupSrc, defScale,
  // AI command center, AI settings, operations optimisation
  aicFacts, scoreCls, aiAutoOn, AIQ, get OPT(){ return G.OPT; }, optSave, optData, setOptLast: (d?: any) => { G.OPT_LAST = d; },
  // the field page of «يومي»
  FIELD, fieldNotes, capaAddPhotos,
  // report documents (the A4 pages): data and settings the React templates read
  mrData, grData, ccData, opsData, rgRows, impactRows, pctOf, BLDG_SVG, repLogo, appName, brandName, signTitle, GR_OK, pfEach,
  slaStats, trnPts, trnProg, AI_REPORTS, firstView, setCur: (k?: any) => { ST.cur = k; }, navCounts, mobMain, pendingHotels, get NAV_OPEN(){ return G.NAV_OPEN; }, get MEM_READY(){ return ST.MEM_READY; }, get mode(){ return ST.mode; }, WO_CATS, WO_PRI, WO_ST, DAY_BASE, MONTHS_AR, SUP_CATS, SOPR_PH, PIXEL, loadPhotoData, SOP_EVERY, sopCls, sopRoles, DOC_ST, INC_TYPES, INC_SEV, INC_ST, LF_ST, WALK_AREAS, WALK_TYPES, WALK_POS, VID, CC_SRC, CC_NOANS, CC_ON, CC_DEPT, bkRecords, bkAll, PF_CATS, MSG_MAX, MSG_PF, MSG_LANGS, msgTpls, hNums, snapAt, bossCfg, RV_FU, RV_DEF, reviewLinks, CAT_KW, TRN_METHODS, TRN_TEAM, trnMgr, lastSopAudit, photoUrl, TRF, save, newId, PHOTOS, capaCloseDay, capaPhotosHtml, trnFrom, sopUpdates, XC_SRC, XC_ST, SHIFTS, GUEST_SAT, RC_COMP, cCloseEst,
  // settings sections
  PERMS, PERM_GROUPS, ROLE_PILL, viewOf, rolePages, roleHides, rolesDoc, roundDayOf, roundNoteOf, WEEKDAYS, LOGV, loadLogs, LOG_COLS,
  delegIn, delegOut, actingDeleg, HOTEL_ROLES, adminCall, get MEMBER_ERR(){ return ST.MEMBER_ERR; }, get MEMBER(){ return ST.MEMBER; }, permsOf, isDark, isStandalone, isIOS, get INSTALL_EVT(){ return G.INSTALL_EVT; }, get LANG(){ return LANG; }, ROLE_DEF, tempPass,
  accStaticBind, get REQ_TYPES(){ return REQ_TYPES; }, kpiStart, loadUsage, checkWorker, fMB, dbProgGet, get DB(){ return ST.DB; }, get OTP_LOGIN(){ return G.OTP_LOGIN; },
  PW_RULES, brandLogo, get BRAND(){ return G.BRAND; }, BG_OPTS, demoCfg, demoOpen, mePrefsRows,
  // the open round
  curAudit, itemMap, calc, gradeLbl, scaleOf, resLabel, resCls, LSEP, DUE_OPTS, runCan, canAfter, saveFields, setItemDept, setItemDue,
  uploadPhoto, uploadVideo, capaAddVideo, patch, reportText
});
/* [react-bridge] React registers its screens here before the first render */
if (typeof window.__hqiReady === 'function') window.__hqiReady(window.HQI);

// for the browser console and the comparison tests: every function by name (see all.ts)
import('./all').then((m) => { (window as any).__hqiAll = m.all; });
