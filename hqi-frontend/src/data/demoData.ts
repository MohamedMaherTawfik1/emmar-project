/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The demo's records (legacy demoData): three hotels and six weeks of complaints, reviews, rounds, corrective
 * actions, training, messages and AI results, drawn from a fixed seed so every visit shows the same data. Dates are
 * relative to today. The helpers it needs (date formats, the app's lists) come from src/core through `ctx`.
 */

export interface DemoCtx {
  ymd(d: Date): string; NOW: any; addDays(d: Date, n: number): Date; PLATFORMS: any; r1(n: number): number; BUILTIN_FORMS: any;
  DEPTS: string[]; msgTpl(id: string): any; today(): string; msgFillL(...a: any[]): any; WO_PRI: any; ihCcSrc(...a: any[]): any;
  dayDiff(a: string, b: string): number; pad(n: number): string; XC_SRC: any; trnNorm(s: string): string;
}

const DEMO_SOP: string[][] = [['dsop-k', 'إجراءات تشغيل المطبخ', 'الأغذية والمشروبات', 'الطاهي'], ['dsop-f', 'إجراءات المكتب الأمامي', 'المكتب الأمامي', 'موظف الاستقبال'], ['dsop-h', 'إجراءات تجهيز الغرف', 'الإشراف الداخلي', 'عامل الغرف']];

export function demoData(ctx: DemoCtx): Record<string, any[]> {
  const { ymd, NOW, addDays, PLATFORMS, r1, BUILTIN_FORMS, DEPTS, msgTpl, today, msgFillL, WO_PRI, ihCcSrc, dayDiff, pad, XC_SRC, trnNorm } = ctx;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a?: any) => a[Math.floor(rnd() * a.length)], int = (a?: any, b?: any) => a + Math.floor(rnd() * (b - a + 1));
  const H = [{ id:'demo1', name:'فندق جراند', order:1, email:'gm.grand@hotel.demo', aliases:'Grand Hotel، جراند', waFrom:'+966535337793', roundDay:0 },
    { id:'demo2', name:'فندق الخليل', order:2, email:'gm.khalil@hotel.demo', aliases:'Al Khalil Hotel', roundDay:2 },
    { id:'demo3', name:'فندق الروضة', order:3, email:'gm.rawda@hotel.demo', aliases:'Al Rawda Hotel', roundDay:3 }];
  const D: Record<string, any[]> = { hotels:H, compliance:[], ailog:[], pubreports:[], complaints:[], reviews:[], reviewLog:[], capa:[], walks:[], audits:[], surveys:[], courtesy:[], msgjobs:[], trainings:[], extcomplaints:[], rca:[], checklists:[], settings:[] };
  const DAYS = 42, iso = (d?: any, h?: any, m?: any) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
  const loc = (x?: any) => `${ymd(x)}T${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
  const CMP = [['نظافة','الإشراف الداخلي','الحمام يحتاج تنظيف','تم تنظيف الغرفة وتبديل المناشف'], ['صيانة','الهندسة والصيانة','تسريب في مغسلة الحمام','تم إصلاح التسريب'],
    ['تكييف','الهندسة والصيانة','المكيف لا يبرد','تم ضبط المكيف وتنظيف الفلتر'], ['إفطار','الأغذية والمشروبات','تأخر تجهيز الإفطار','تم تعويض النزيل وتنبيه الفريق'],
    ['تسجيل دخول','المكتب الأمامي','تأخر تسليم الغرفة','تمت ترقية الغرفة واعتذار المكتب الأمامي'], ['ضوضاء','الأمن والسلامة','إزعاج من الغرفة المجاورة','تم التنبيه ونقل النزيل'],
    ['إنترنت','الهندسة والصيانة','الإنترنت ضعيف في الغرفة','تمت إعادة تشغيل نقطة الاتصال'], ['أمتعة','المكتب الأمامي','تأخر توصيل الأمتعة','تم التوصيل والاعتذار']];
  const GUESTS = ['Ahmed Ali','Sara Khan','Omar Hassan','Fatima Noor','Yusuf Malik','Aisha Rahman','Mohammed Saleh','Huda Kareem','Bilal Ahmad','Mariam Idris'];
  const STAFF = ['نورة','ريم','عبدالله','خالد','منى'];
  const POS = ['الموقع ممتاز وقريب من الحرم','الاستقبال رائع والغرفة نظيفة','خدمة سريعة وموظفون متعاونون','الإفطار متنوع ولذيذ'];
  const NEG = ['الغرفة صغيرة والتكييف ضعيف','تأخر تسليم الغرفة ساعة','الحمام يحتاج صيانة','الإنترنت بطيء'];
  let capaNo = 0; const room = () => String(int(2, 14)) + String(int(1, 20)).padStart(2, '0');
  const addCapa = (h?: any, dt?: any, dept?: any, obs?: any, src?: any, extra: any = {}) => { const late = rnd() < .05, open = (NOW - dt) < 864e5 && rnd() < .5;
    const due = new Date(dt.getTime() + 864e5), closed = new Date(dt.getTime() + (late ? 2.5 : .4 + rnd() * .5) * 864e5);
    D.capa.push({ id:'dc' + (++capaNo), no:capaNo, hotel:h, dept, observation:obs, source:src, owner:pick(STAFF), due:ymd(due), dueAt:due.toISOString(), dueK:'1d',
      status:open ? 'مفتوحة' : 'مغلقة', closedAt:open ? '' : closed.toISOString(), createdAt:dt.toISOString(), inspector:'demo', inspectorName:pick(['نورة','ريم','عبدالله']), ...extra }); };
  for (let k = DAYS; k >= 0; k--){
    const day = addDays(NOW, -k);
    H.forEach((h, hi) => {
      // guest complaints: solved the same day, a few late
      for (let i = 0, n = int(0, hi ? 2 : 3); i < n; i++){
        const [cat, dept, desc, act] = pick(CMP), t = iso(day, int(8, 22), pick([0, 10, 20, 30, 40, 50])); if (t > NOW) continue;
        const mins = rnd() < .04 ? int(90, 240) : int(15, 55), open = k === 0 && rnd() < .5, ct = new Date(t.getTime() + mins * 6e4);
        D.complaints.push({ id:`dk${k}${hi}${i}`, hotel:h.id, datetime:loc(t), room:room(), category:cat, dept, description:desc, action:open ? '' : act, sla:60,
          status:open ? 'مفتوحة' : 'مغلقة', closedAt:open ? '' : ct.toISOString(), escalated:mins > 120, createdAt:t.toISOString() });
        if (rnd() < .35) addCapa(h.id, t, dept, desc, 'شكوى');
      }
      // online reviews entered by the team
      for (let i = 0, n = int(1, 3); i < n; i++){
        const pf = pick(PLATFORMS), good = rnd() < .8, max = pf === 'Booking' ? 10 : 5;
        const score = max === 10 ? (good ? int(8, 10) : int(4, 6)) : (good ? int(4, 5) : int(1, 3));
        D.reviews.push({ id:`dr${k}${hi}${i}`, hotel:h.id, platform:pf, date:ymd(day), enteredOn:ymd(day), score, scoreMax:max, stars:max === 10 ? Math.round(score / 2) : score,
          note:good ? pick(POS) : pick(NEG), item:good ? '' : pick(['النظافة','الصيانة','المكتب الأمامي']), replied:k > 1 || rnd() < .5, responder:'فريق الجودة' });
      }
      // daily ratings snapshot (Booking out of 10, Google out of 5)
      const bs = [[10, int(1, 3)], [9, int(0, 2)], [8, int(0, 1)]].concat(rnd() < .15 ? [[int(3, 6), 1]] : []).filter(x => x[1]);
      const gs = [[5, int(1, 4)], [4, int(0, 2)]].concat(rnd() < .1 ? [[2, 1]] : []).filter(x => x[1]);
      const last = k === 0;
      D.reviewLog.push({ id:`snap_${ymd(day)}_${h.id}`, kind:'snap', date:ymd(day), hotel:h.id, by:'demo', at:day.toISOString(), pf:{
        Booking:{ score:last ? [7.6, 8.1, 8.4][hi] : r1([7.6, 8.1, 8.4][hi] - (k > 14 ? .1 : 0)), count:[1730, 980, 640][hi] - k * 2, today:bs.reduce((a, x) => a + x[1], 0), scores:bs.map(([s, n]: any) => ({ s, n })), cats:last ? { 'النظافة':7.8, 'الموقع':8.9, 'طاقم العمل':8.3 } : {} },
        Google:{ score:[4.2, 4.4, 4.5][hi], count:[2260, 1450, 910][hi] - k * 3, today:gs.reduce((a, x) => a + x[1], 0), scores:gs.map(([s, n]: any) => ({ s, n })), cats:{} } } });
      // guest surveys
      for (let i = 0, n = int(0, 3); i < n; i++){ const ov = rnd() < .85 ? int(4, 5) : int(2, 3);
        D.surveys.push({ id:`ds${k}${hi}${i}`, hotel:h.id, nps:ov >= 4 ? int(8, 10) : int(3, 6), overall:ov, clean:Math.max(1, ov - int(0, 1)), staff:ov, food:int(3, 5), value:int(3, 5), room:room(),
          comment:ov >= 4 ? pick(POS) : pick(NEG), lang:pick(['ar','en']), at:iso(day, int(9, 21), 0).toISOString(), src:pick(['ota','ota','ota','corp','direct','walkin']) }); }
      // courtesy calls
      for (let i = 0, n = k <= 31 ? int(3, 6) : 0; i < n; i++){ const na = rnd() < .2, req = !na && rnd() < .25;
        D.courtesy.push({ id:`dq${k}${hi}${i}`, hotel:h.id, date:ymd(day), time:`${int(10, 20)}:${pick(['00','15','30','45'])}`, resId:String(int(4100000, 4999999)) + String(int(100, 999)), room:room(), guest:pick(GUESTS), source:pick(['BOOKING','AGODA','DIRECT','EXPEDIA']),
          comments:na ? '' : req ? 'يحتاج مناشف إضافية' : 'كل شيء ممتاز، شكراً', noAnswer:na, action:na ? 'تم إرسال رسالة عبر الواتساب' : req ? 'تم إرسال الطلب للقسم' : '', reqDept:req ? 'الإشراف الداخلي' : '',
          sat:na ? '' : rnd() < .9 ? 'راضٍ' : 'غير راضٍ', score:na ? '' : int(4, 5), online:na ? '' : 'جيد', staff:pick(STAFF), by:'demo', createdAt:day.toISOString() }); }
      // room checks and SOP audits
      if (k % 2 === 0){ const f = pick(BUILTIN_FORMS.filter((x?: any) => x.kind === 'room')), tot = 20, fail = int(0, 3), t = iso(day, int(9, 16), 0);
        D.audits.push({ id:`da${k}${hi}`, hotel:h.id, checklistId:f.id, title:f.title, dept:f.dept, kind:'room', room:room(), bookingNo:String(int(4000000, 4999999)), pfRoom:rnd() < .45 ? pick(['Booking', 'Booking', 'Agoda', 'Expedia']) : '', role:f.owner,
          date:ymd(day), startedAt:t.toISOString(), finishedAt:new Date(t.getTime() + 25 * 6e4).toISOString(), status:'مكتملة', pass:tot - fail, fail, na:0, total:tot, pct:Math.round((tot - fail) / tot * 1000) / 10, owner:'demo', items:[] });
        if (fail) addCapa(h.id, t, f.dept, 'ملاحظة فحص غرفة: ' + pick(['بقع على السجاد','إضاءة لا تعمل','نقص في أدوات الضيافة']), 'جولة', { auditId:`da${k}${hi}`, auto:true }); }
      if (k % 4 === 1){ const [cid, title, dept, role] = pick(DEMO_SOP);
        const f = { id:cid, title }, tot = 40, fail = rnd() < .7 ? int(0, 2) : int(3, 5), t = iso(day, 11, 0);
        D.audits.push({ id:`dsop${k}${hi}`, hotel:h.id, checklistId:f.id, title:f.title, dept, kind:'sop', room:'', role, date:ymd(day), startedAt:t.toISOString(),
          finishedAt:new Date(t.getTime() + 50 * 6e4).toISOString(), status:'مكتملة', pass:tot - fail, fail, na:0, total:tot, pct:Math.round((tot - fail) / tot * 1000) / 10, owner:'demo', items:[] }); }
      // weekly field walk with findings
      if (k % 7 === 1){ const wid = `dw${k}${hi}`, t = iso(day, 10, 0);
        D.walks.push({ id:wid, hotel:h.id, title:'جولة ميدانية أسبوعية', date:ymd(day), by:'demo', byName:'قسم الجودة', status:k ? 'مكتملة' : 'جارية', createdAt:t.toISOString() });
        for (let i = 0; i < 3; i++) addCapa(h.id, t, pick(DEPTS), pick(['طلاء جدار الممر يحتاج إصلاح','سجادة المصعد متسخة','لوحة الإرشاد غير واضحة','إنارة الدرج ضعيفة']), 'جولة', { walkId:wid, room:room(), deptStatus:rnd() < .7 ? 'تم' : '' }); }
    });
  }
  D.trainings = H.flatMap((h, i) => [{ id:'dt1' + i, hotel:h.id, date:ymd(addDays(NOW, -20)), dept:'الإشراف الداخلي', sop:'معايير تجهيز الغرفة', attendees:12, duration:90, before:58, after:86 },
    { id:'dt2' + i, hotel:h.id, date:ymd(addDays(NOW, -6)), dept:'المكتب الأمامي', sop:'التعامل مع شكاوى النزلاء', attendees:9, duration:60, before:64, after:90 }]);
  D.extcomplaints = [{ id:'dx1', no:'C-1041', hotel:'demo1', recvDate:ymd(addDays(NOW, -9)), recvTime:'09:30', authority:'وزارة السياحة', complainant:'نزيل', subject:'تأخر استرداد مبلغ', hours:48, replyAt:ymd(addDays(NOW, -8)) + 'T11:00', status:'تم الرد' }];
  const rc = (id?: any, h?: any, ago?: any, src?: any, problem?: any, whys?: any, root?: any, solution?: any, owner?: any, fu?: any, st?: any) => ({ id, hotel:h, date:ymd(addDays(NOW, -ago)), sourceType:src, problem, whys, root, solution, owner,
    followUp:fu == null ? '' : ymd(addDays(NOW, fu)), status:st });
  D.rca = [
    rc('drca1', 'demo1', 24, 'شكوى', 'تكرار شكاوى التكييف في الدور التاسع', ['المكيف لا يبرد','الفلاتر مسدودة بالغبار','لا يوجد جدول تنظيف دوري للفلاتر'], 'غياب الصيانة الوقائية للفلاتر', 'جدول تنظيف شهري للفلاتر وفحص أسبوعي للأدوار العليا', 'خالد', -4, 'مغلق'),
    rc('drca2', 'demo1', 15, 'شكوى', 'تأخر تسليم الغرف وقت الذروة', ['النزيل انتظر أكثر من ساعة','الغرف لم تُجهز في الوقت','فريق التنظيف ناقص بعد الظهر','الورديات لا تتناسب مع وقت المغادرة'], 'توزيع ورديات الإشراف الداخلي لا يتوافق مع ذروة المغادرة', 'تعديل الورديات وإضافة موظفين من 12 إلى 4 مساءً', 'ريم', 3, 'مفتوح'),
    rc('drca3', 'demo2', 12, 'ملاحظة', 'بقع متكررة على سجاد الممرات', ['السجاد متسخ رغم التنظيف اليومي','التنظيف بالمكنسة فقط','لا يوجد تنظيف عميق مجدول','الآلة معطلة منذ شهر'], 'تعطل آلة التنظيف العميق وعدم وجود بديل', 'إصلاح الآلة وجدولة تنظيف عميق كل أسبوعين', 'عبدالله', 4, 'مفتوح'),
    rc('drca4', 'demo2', 9, 'شكوى', 'تأخر تجهيز الإفطار في عطلة نهاية الأسبوع', ['الإفطار يتأخر 20 دقيقة','المطبخ يبدأ متأخراً','الطلبية تصل صباح نفس اليوم'], 'مواعيد استلام المورد لا تناسب الإشغال المرتفع', 'استلام الطلبية مساء اليوم السابق في أيام الذروة', 'منى', 1, 'مفتوح'),
    rc('drca5', 'demo1', 7, 'شكوى', 'ضعف الإنترنت في غرف الجناح الشرقي', ['النزلاء لا يستطيعون الاتصال','الإشارة ضعيفة في نهاية الممر','نقطة اتصال واحدة لكل 12 غرفة'], 'عدد نقاط الاتصال غير كافٍ لتوزيع الغرف', 'إضافة نقطتي اتصال في الجناح الشرقي', 'خالد', 6, 'مفتوح'),
    rc('drca6', 'demo2', 30, 'ملاحظة', 'نقص أدوات الضيافة في الغرف عند الفحص', ['الغرف ينقصها ماء وقهوة','عربة التجهيز غير مكتملة','لا توجد قائمة تحقق للعربة'], 'غياب قائمة تحقق موحدة لتجهيز عربة التدبير', 'قائمة تحقق للعربة يوقعها المشرف كل صباح', 'ريم', -10, 'مغلق'),
  ];
  D.msgjobs = [{ id:'dm1', hotel:'demo1', tpl:'checkout', tplName:'يوم المغادرة', lang:'en', text:msgTpl('checkout')?.texts?.en || '', bookDate:today(), sendAt:new Date(NOW.getTime() + 3 * 36e5).toISOString(),
    numbers:[{ n:'966500000001', st:'pending' }, { n:'447700900123', st:'pending' }], status:'scheduled', by:'demo', byName:'نورة', createdAt:NOW.toISOString() }];
  const SOPI = { 'الطاهي':['غسل اليدين قبل التحضير','فصل النيء عن المطبوخ','تسجيل حرارة الثلاجات'], 'موظف الاستقبال':['الترحيب خلال 30 ثانية','شرح خدمات الفندق','تأكيد بيانات الحجز'], 'عامل الغرف':['تبديل المناشف والمفارش','تعقيم الحمام','إكمال أدوات الضيافة'] };
  const sopCl = DEMO_SOP.map(([id, title, dept, role]: any, i) => ({ id, title, dept, owner:'قسم الجودة', kind:'sop', scale:'', hotel:'', order:50 + i, items:(SOPI as any)[role].map((t?: any) => ({ t, g:role, m:'', h:'' })) }));
  D.checklists = sopCl.concat(BUILTIN_FORMS.map((f?: any) => ({ id:f.id, title:f.title, dept:f.dept, owner:f.owner === 'مدير الجودة' ? 'قسم الجودة' : f.owner, kind:f.kind, scale:f.scale, hotel:'', order:f.order, items:f.items.map(([g, t]: any) => ({ t, g, m:'', h:'' })) })));
  const since = ymd(addDays(NOW, -20));
  D.settings = [{ id:'lists', kpiStart:ymd(addDays(NOW, -DAYS)).slice(0, 7), ratingGoals:{ demo1:{ Booking:{ cur:7.6, n:1730, target:8.0, since }, Google:{ cur:4.2, n:2260, target:4.4, since } },
    demo2:{ Booking:{ cur:8.1, n:980, target:8.5, since }, Google:{ cur:4.4, n:1450, target:4.6, since } },
    demo3:{ Booking:{ cur:8.4, n:640, target:8.6, since }, Google:{ cur:4.5, n:910, target:4.6, since } } },
    sopPlan:H.flatMap(h => DEMO_SOP.map(([cl, , , role]: any, i) => ({ id:`spl${h.id}${i}`, hotel:h.id, cl, role, every:['w', 'm', 'w'][i] }))) }];
  // ---------- richer demo for presentations: every page has realistic content ----------
  const at = (dAgo?: any, h = 10, m = 0) => { const x = addDays(NOW, -dAgo); x.setHours(h, m, 0, 0); return x; };
  const AT = (dAgo?: any, h?: any, m?: any) => at(dAgo, h, m).toISOString(), LOC = (dAgo?: any, h?: any, m = 0) => loc(at(dAgo, h, m));
  const HN = Object.fromEntries(H.map(h => [h.id, h.name]));
  // team
  D.members = [
    { id:'demo', name:'حساب تجريبي', email:'demo@hqi', role:'quality', hotels:[], active:true, phone:'+966500000010', addedAt:AT(60) },
    { id:'dmA', name:'م. خالد العتيبي', email:'gm.grand@hotel.demo', role:'manager', hotels:['demo1'], active:true, addedAt:AT(55) },
    { id:'dmB', name:'أ. سارة الحربي', email:'gm.khalil@hotel.demo', role:'manager', hotels:['demo2'], active:true, addedAt:AT(55) },
    { id:'dmC', name:'أ. فهد الزهراني', email:'gm.rawda@hotel.demo', role:'manager', hotels:['demo3'], active:true, addedAt:AT(40) },
    { id:'dmD', name:'م. ياسر القحطاني', email:'maint@hotel.demo', role:'maintlead', dept:'الهندسة والصيانة', hotels:['demo1'], active:true, addedAt:AT(30) },
    { id:'dmE', name:'أ. منى الشهري', email:'hk@hotel.demo', role:'hklead', dept:'الإشراف الداخلي', hotels:['demo1'], active:true, addedAt:AT(30) },
    { id:'dmF', name:'نورة السبيعي', email:'fo.grand@hotel.demo', role:'reception', hotels:['demo1'], active:true, addedAt:AT(28) },
    { id:'dmG', name:'ريم الغامدي', email:'inspector@hotel.demo', role:'inspector', hotels:[], active:true, addedAt:AT(25) },
    { id:'dmH', name:'أ. عبدالله المطيري', email:'training@hotel.demo', role:'trainer', hotels:[], active:true, addedAt:AT(20) }];
  // ministry & authorities complaints: by email (auto / waiting review), replied, late, closed
  const lg = (...a: any[]) => a.map(([d, h, by, act]: any) => ({ at:AT(d, h), by, act }));
  const ML = (gid?: any, from?: any, subj?: any, dAgo?: any, h?: any, text?: any, atts: any[] = []) => ({ gid, msgId:`<${gid}@mt.gov.sa>`, from, to:'hr@company.demo', subject:subj, date:AT(dAgo, h), text, atts });
  D.extcomplaints = [
    { id:'dx1', no:'C-1041', hotel:'demo1', recvDate:ymd(addDays(NOW, -9)), recvTime:'09:30', authority:'وزارة السياحة', complainant:'محمد الأحمد', nationality:'سعودي', bookingNo:'BK-558201', bookingSource:'Booking.com', room:'712',
      subject:'تأخر استرداد مبلغ الحجز', summary:'يطلب النزيل استرداد مبلغ ليلة لم يقمها بعد تعديل الحجز، وتأخر الاسترداد أكثر من أسبوعين.', hours:48, owner:'المكتب الأمامي – نورة', reply:'تم استرداد المبلغ كاملاً بتاريخ اليوم والتواصل مع النزيل والاعتذار له.', replyAt:ymd(addDays(NOW, -8)) + 'T11:00', status:'تم الرد',
      source:'email', review:'auto', aiHotel:'demo1', aiConf:96, fwdTo:['gm.grand@hotel.demo'], fwdAt:AT(9, 9), fwdBy:'تلقائي', mail:ML('dx1', 'Mtcomplaints1@mt.gov.sa', 'شكوى رقم C-1041 – فندق جراند', 9, 9, 'السادة / فندق جراند\nنحيطكم علماً بورود شكوى من النزيل محمد الأحمد بخصوص تأخر استرداد مبلغ الحجز رقم BK-558201...\nنأمل الرد خلال 48 ساعة.', ['شكوى C-1041.pdf']),
      hotelReplies:[{ from:'gm.grand@hotel.demo', at:AT(8, 10), text:'تم التواصل مع النزيل وتحويل المبلغ، ومرفق إيصال التحويل.', atts:['إيصال.pdf'] }], hotelReplyAt:AT(8, 10),
      log:lg([9, 9, 'البريد', 'استُلم الإيميل من Mtcomplaints1@mt.gov.sa'], [9, 9, 'الذكاء الاصطناعي', 'الفندق: فندق جراند (ثقة 96%) — ذُكر اسم الفندق ورقم الحجز'], [9, 9, 'تلقائي', 'حُوّلت إلى فندق جراند: gm.grand@hotel.demo'], [8, 10, 'البريد', 'وصل رد من gm.grand@hotel.demo'], [8, 11, 'حساب تجريبي', 'سُجّل الرد للجهة، الحالة: تم الرد']) },
    { id:'dx2', no:'C-215977', hotel:'', recvDate:ymd(addDays(NOW, -1)), recvTime:'17:19', authority:'وزارة السياحة', complainant:'ماجد بخاري', bookingNo:'719899899', phone:'966551465155',
      subject:'طلب استرداد قيمة حجز بعد إلغاء الرحلة', summary:'يشكو السائح من رفض الفندق استرداد قيمة الحجز بعد أن اضطر لإلغاء رحلته بسبب الظروف الأمنية، ويطالب باسترداد المبلغ (717.52).', hours:72, status:'قيد المعالجة',
      source:'email', review:'pending', reviewWhy:'الثقة بالفندق 62% أقل من الحد', aiHotel:'demo3', aiConf:62, aiNote:'ورد اسم «الروضة» دون تحديد المدينة، ويحتمل أكثر من منشأة', mail:ML('dx2', 'Mtcomplaints1@mt.gov.sa', 'Fw: ماجد بخاري - C-215977', 1, 17, 'الموضوع: شكوى رقم C-215977\nاسم المنشأة: فندق الروضة\nاسم الشاكي: ماجد بخاري\nرقم الحجز: 719899899\n...'),
      log:lg([1, 17, 'البريد', 'استُلم الإيميل من hr@company.demo'], [1, 17, 'الذكاء الاصطناعي', 'الفندق المقترح: فندق الروضة (ثقة 62%) — لم يُحوَّل تلقائياً']) },
    { id:'dx3', no:'C-216140', hotel:'demo2', recvDate:ymd(addDays(NOW, -3)), recvTime:'10:05', authority:'وزارة السياحة', complainant:'Ahmed Khan', nationality:'باكستاني', bookingNo:'AG-77120', bookingSource:'Agoda', room:'508',
      subject:'الغرفة غير مطابقة للحجز', summary:'حجز النزيل غرفة بإطلالة وأُعطي غرفة داخلية، ولم يُعرض عليه بديل.', hours:48, owner:'مدير الفندق', status:'قيد المعالجة',
      source:'email', review:'auto', aiHotel:'demo2', aiConf:94, fwdTo:['gm.khalil@hotel.demo'], fwdAt:AT(3, 10), fwdBy:'تلقائي', mail:ML('dx3', 'Mtcomplaints1@mt.gov.sa', 'شكوى C-216140 – فندق الخليل', 3, 10, 'Complaint regarding room type at Al Khalil Hotel...'),
      lateMailAt:AT(1, 10), log:lg([3, 10, 'البريد', 'استُلم الإيميل'], [3, 10, 'تلقائي', 'حُوّلت إلى فندق الخليل'], [1, 4, 'النظام', 'تذكير قبل انتهاء المهلة أُرسل'], [1, 10, 'النظام', 'تنبيه تأخر أُرسل إلى gm.khalil@hotel.demo']) },
    { id:'dx4', no:'C-216388', hotel:'demo1', recvDate:ymd(addDays(NOW, 0)), recvTime:'08:40', authority:'وزارة السياحة', complainant:'سلمى العمري', nationality:'سعودية', bookingNo:'DR-3321', bookingSource:'حجز مباشر', room:'1104',
      subject:'ضعف النظافة في الغرفة', summary:'وجدت النزيلة شعراً في الحمام ومناشف غير نظيفة عند الوصول.', hours:48, owner:'الإشراف الداخلي – منى', status:'قيد المعالجة',
      source:'email', review:'auto', aiHotel:'demo1', aiConf:91, fwdTo:['gm.grand@hotel.demo'], fwdAt:AT(0, 8, 45), fwdBy:'تلقائي', mail:ML('dx4', 'Mtcomplaints1@mt.gov.sa', 'شكوى C-216388', 0, 8, 'شكوى نظافة غرفة 1104 فندق جراند...'),
      hotelReplies:[{ from:'hk@hotel.demo', at:AT(0, 11), text:'تم تغيير الغرفة فوراً وتقديم وجبة إفطار مجانية، وجارٍ التحقيق مع وردية التنظيف.' }], hotelReplyAt:AT(0, 11),
      log:lg([0, 8, 'البريد', 'استُلم الإيميل'], [0, 8, 'تلقائي', 'حُوّلت إلى فندق جراند'], [0, 11, 'البريد', 'وصل رد من hk@hotel.demo']) },
    { id:'dx5', no:'B-4410', hotel:'demo2', recvDate:ymd(addDays(NOW, -20)), recvTime:'13:00', authority:'البلدية (الأمانة)', complainant:'زيارة رقابية', subject:'ملاحظات اشتراطات المطبخ', summary:'رصدت الزيارة عدم تغطية حاويات النفايات في المطبخ.', hours:72,
      owner:'الأغذية والمشروبات', reply:'تم توفير حاويات بأغطية وتدريب الفريق.', replyAt:ymd(addDays(NOW, -18)) + 'T09:00', status:'مغلقة من الجهة', log:lg([20, 13, 'حساب تجريبي', 'سُجّلت يدوياً'], [18, 9, 'حساب تجريبي', 'سُجّل الرد للجهة'], [15, 9, 'حساب تجريبي', 'الحالة: مغلقة من الجهة']) },
    { id:'dx6', no:'C-213002', hotel:'demo3', recvDate:ymd(addDays(NOW, -14)), recvTime:'11:20', authority:'وزارة السياحة', complainant:'Fatima Noor', nationality:'إندونيسية', bookingNo:'EX-99812', bookingSource:'Expedia', room:'305',
      subject:'تعطل التكييف ليلاً', summary:'تعطل التكييف طوال الليل ولم يُصلح إلا صباحاً.', hours:24, owner:'الهندسة والصيانة', reply:'تم استبدال الضاغط وتعويض النزيلة بليلة مجانية.', replyAt:ymd(addDays(NOW, -12)) + 'T16:00', status:'تم الرد',
      source:'email', review:'done', aiHotel:'demo3', aiConf:88, fwdTo:['gm.rawda@hotel.demo'], fwdAt:AT(14, 12), fwdBy:'حساب تجريبي', mail:ML('dx6', 'Mtcomplaints1@mt.gov.sa', 'Complaint C-213002', 14, 11, 'Air conditioning failure room 305 Al Rawda Hotel...'),
      log:lg([14, 11, 'البريد', 'استُلم الإيميل'], [14, 12, 'حساب تجريبي', 'حُوّلت إلى فندق الروضة'], [12, 16, 'حساب تجريبي', 'سُجّل الرد للجهة — بعد انتهاء المهلة']) },
    { id:'dx7', no:'M-NEWS', hotel:'', recvDate:ymd(addDays(NOW, -5)), recvTime:'09:00', authority:'وزارة السياحة', complainant:'—', subject:'تعميم: تحديث اشتراطات تصنيف مرافق الضيافة', summary:'تعميم عام لجميع المنشآت، وليس شكوى.', status:'قيد المعالجة',
      source:'email', review:'dismissed', notComplaint:true, mail:ML('dx7', 'circulars@mt.gov.sa', 'تعميم رقم 77', 5, 9, 'تعميم لجميع مرافق الضيافة...'), log:lg([5, 9, 'البريد', 'استُلم الإيميل'], [5, 10, 'حساب تجريبي', 'صُنّفت «ليست شكوى»']) }];
  // guest WhatsApp messages: arrival list, replies, both languages, a failed number
  const MJ = (id?: any, hid?: any, tpl?: any, lang?: any, dAgo?: any, h?: any, nums?: any, extra: any = {}) => { const t = msgTpl(tpl) || {}, sAt = at(dAgo, h).toISOString(), done = new Date(sAt) < NOW;
    return { id, hotel:hid, tpl, tplName:t.name || tpl, waName:t.waName || '', lang, text:msgFillL(t, lang, { name:extra.guestName || '', title:'', hotel:HN[hid] }), bookDate:ymd(at(dAgo, h)), sendAt:sAt,
      numbers:nums.map((x?: any) => ({ st:done ? 'sent' : 'pending', ...(done ? { at:sAt } : {}), ...x })), status:done ? 'done' : 'scheduled', sentN:done ? nums.filter((x?: any) => x.st !== 'failed').length : 0, failN:nums.filter((x?: any) => x.st === 'failed').length,
      by:'demo', byName:'نورة السبيعي', createdAt:at(dAgo + 1, 9).toISOString(), ...extra }; };
  D.msgjobs = [
    MJ('dm1', 'demo1', 'checkout', 'en', -0.2, 12, [{ n:'447700900123' }], { guestName:'John Smith', source:'arrivals' }),
    MJ('dm2', 'demo1', 'checkin', 'ar', 0, 9, [{ n:'966551234567', reply:'yes', replyText:'شكراً لكم الغرفة ممتازة 🌷', replyAt:AT(0, 9, 20), replyBy:'واتساب (تلقائي)' }], { guestName:'رهف العتيبي', source:'arrivals' }),
    MJ('dm3', 'demo1', 'checkin', 'both', 1, 18, [{ n:'971501112233', reply:'yes', replyText:'The AC is noisy, please check', replyAt:AT(1, 18, 40), replyBy:'واتساب (تلقائي)' }], { guestName:'Omar Haddad' }),
    MJ('dm4', 'demo2', 'arrival', 'ar', 1, 8, [{ n:'966504445566' }, { n:'966509998877', reply:'yes', replyText:'نوصل الساعة 6 مساءً إن شاء الله', replyAt:AT(1, 9), replyBy:'واتساب (تلقائي)' }]),
    MJ('dm5', 'demo2', 'noanswer', 'ar', 2, 15, [{ n:'966533221100' }], { guestName:'عبدالرحمن' }),
    MJ('dm6', 'demo3', 'badreview', 'ar', 3, 12, [{ n:'966560001122', reply:'yes', replyText:'تم التواصل وتعديل التقييم', replyAt:AT(3, 14), replyBy:'نورة' }]),
    MJ('dm7', 'demo3', 'arrival', 'en', 2, 8, [{ n:'628123450000', st:'failed', err:'الرقم غير مسجل في واتساب' }]),
    MJ('dm8', 'demo1', 'arrival', 'both', -1, 8, [{ n:'966555000111' }, { n:'201001234567' }], { source:'arrivals' })];
  // maintenance orders
  let wo = 0; const W = (hid?: any, dAgo?: any, h?: any, location?: any, issue?: any, category?: any, priority?: any, status?: any, assignee?: any, extra: any = {}) => { const c = at(dAgo, h), due = new Date(c.getTime() + WO_PRI[priority] * 36e5);
    return { id:'dwo' + (++wo), no:wo, hotel:hid, location, issue, category, priority, assignee, status, source:extra.source || 'يدوي', createdAt:c.toISOString(), dueAt:due.toISOString(),
      doneAt: status === 'مكتمل' ? new Date(c.getTime() + WO_PRI[priority] * 36e5 * .6).toISOString() : '', doneNote:status === 'مكتمل' ? (extra.note || 'تم الإصلاح والتأكد من التشغيل') : '', before:[], after:[], by:'demo', byName:'حساب تجريبي', ...extra }; };
  D.workorders = [
    W('demo1', 0, 9, 'غرفة 905', 'تسريب مياه من خلاط الحمام', 'سباكة', 'عاجل', 'قيد التنفيذ', 'فني السباكة', { source:'شكوى' }),
    W('demo1', 0, 7, 'الدور 9 – الممر', 'إنارة الممر لا تعمل', 'كهرباء', 'عالي', 'جديد', 'فني الكهرباء', { source:'جولة' }),
    W('demo1', 2, 14, 'غرفة 712', 'المكيف لا يبرد', 'تكييف', 'عاجل', 'مكتمل', 'فني التكييف', { note:'تنظيف الفلاتر وتعبئة الغاز' }),
    W('demo2', 1, 11, 'المطعم', 'ثلاجة العرض حرارتها مرتفعة', 'أجهزة', 'عالي', 'قيد التنفيذ', 'شركة التبريد'),
    W('demo2', 5, 10, 'غرفة 508', 'باب الخزانة مكسور', 'نجارة', 'عادي', 'مكتمل', 'النجار'),
    W('demo2', 4, 16, 'اللوبي', 'تقشر دهان الجدار خلف الاستقبال', 'دهان', 'عادي', 'جديد', '', { dueAt:at(1, 16).toISOString() }),
    W('demo3', 3, 22, 'غرفة 305', 'تعطل ضاغط المكيف', 'تكييف', 'عاجل', 'مكتمل', 'فني التكييف', { source:'شكوى', note:'استبدال الضاغط' }),
    W('demo3', 0, 12, 'المصعد 2', 'صوت غير طبيعي أثناء الحركة', 'أجهزة', 'عالي', 'جديد', 'شركة المصاعد')];
  // incidents, lost & found
  D.incidents = [
    { id:'din1', hotel:'demo1', datetime:LOC(6, 21, 15), type:'حالة طبية', severity:'متوسطة', location:'غرفة 1203', people:'نزيل – غرفة 1203', description:'شعر النزيل بدوار وضيق تنفس.', actions:'استدعاء الإسعاف ومرافقة النزيل للمستشفى والتواصل مع عائلته.', status:'مغلقة', authorities:true, reportedByName:'نورة السبيعي', createdAt:AT(6, 21), closedAt:AT(5, 10) },
    { id:'din2', hotel:'demo2', datetime:LOC(2, 14, 30), type:'تسرب أو ضرر بالممتلكات', severity:'منخفضة', location:'الدور 5', people:'—', description:'تسرب مياه من السقف المستعار في الممر.', actions:'إغلاق المحبس وفتح أمر صيانة.', status:'قيد المعالجة', authorities:false, reportedByName:'أ. سارة الحربي', createdAt:AT(2, 14) },
    { id:'din3', hotel:'demo3', datetime:LOC(12, 3, 0), type:'حريق أو إنذار', severity:'عالية', location:'المطبخ', people:'—', description:'انطلاق إنذار الحريق بسبب دخان من الفرن.', actions:'إخلاء المطبخ وفحص النظام، لا إصابات.', status:'مغلقة', authorities:true, reportedByName:'أ. فهد الزهراني', createdAt:AT(12, 3), closedAt:AT(12, 9) },
    { id:'din4', hotel:'demo1', datetime:LOC(0, 10, 0), type:'إصابة موظف', severity:'منخفضة', location:'المغسلة', people:'موظف المغسلة', description:'جرح بسيط في اليد أثناء نقل العربة.', actions:'إسعافات أولية وتسجيل الحادثة.', status:'مفتوحة', authorities:false, reportedByName:'أ. منى الشهري', createdAt:AT(0, 10) }];
  D.lostfound = [
    { id:'dlf1', hotel:'demo1', date:ymd(addDays(NOW, -3)), item:'ساعة يد', place:'غرفة 805', description:'ساعة فضية بسوار جلد بني', foundBy:'عاملة الغرف', storedAt:'خزنة المكتب الأمامي', status:'أُرسل للنزيل', owner:'النزيل أحمد – شحن', closedAt:ymd(addDays(NOW, -1)) },
    { id:'dlf2', hotel:'demo1', date:ymd(NOW), item:'شاحن جوال', place:'اللوبي', description:'شاحن أبيض', foundBy:'الأمن', storedAt:'المكتب الأمامي', status:'محفوظ', owner:'' },
    { id:'dlf3', hotel:'demo2', date:ymd(addDays(NOW, -8)), item:'نظارة طبية', place:'المطعم', description:'إطار أسود', foundBy:'مضيف المطعم', storedAt:'المكتب الأمامي', status:'سُلِّم للنزيل', owner:'غرفة 402', closedAt:ymd(addDays(NOW, -7)) },
    { id:'dlf4', hotel:'demo3', date:ymd(addDays(NOW, -40)), item:'مظلة', place:'المدخل', description:'مظلة زرقاء', foundBy:'البواب', storedAt:'المخزن', status:'تُصرّف فيه', owner:'', closedAt:ymd(addDays(NOW, -10)) }];
  // suppliers with quarterly evaluations
  const EV = (dAgo?: any, q?: any, t?: any, p?: any, r?: any, h2?: any, note = '') => ({ date:ymd(addDays(NOW, -dAgo)), hotel:'', q, t, p, r, h:h2, note, byName:'حساب تجريبي' });
  D.suppliers = [
    { id:'dsp1', name:'شركة النقاء لمواد التنظيف', category:'مواد تنظيف', contact:'أ. ماجد – 0550001111', evals:[EV(95, 4, 3, 4, 4, 5), EV(5, 5, 4, 4, 5, 5, 'تحسن الالتزام بالمواعيد')] },
    { id:'dsp2', name:'مغسلة الريم', category:'مغسلة', contact:'0550002222', evals:[EV(90, 3, 2, 4, 3, 4, 'تأخر التوريد مرتين'), EV(10, 3, 3, 4, 3, 4)] },
    { id:'dsp3', name:'مؤسسة الواحة للأغذية', category:'أغذية ومشروبات', contact:'0550003333', evals:[EV(20, 5, 5, 3, 4, 5)] },
    { id:'dsp4', name:'التقنية للتكييف والتبريد', category:'صيانة ومقاولات', contact:'0550004444', evals:[EV(30, 4, 4, 3, 5, 4)] },
    { id:'dsp5', name:'الأمان للحراسات', category:'أمن وحراسة', contact:'0550005555', evals:[] }];
  // documents
  const DOC = (id?: any, code?: any, title?: any, dept?: any, ver?: any, eff?: any, rev?: any, st = 'ساري') => ({ id, code, title, dept, hotel:'', version:ver, effective:ymd(addDays(NOW, -eff)), review:ymd(addDays(NOW, rev)), status:st, url:'https://example.com/' + code,
    history:[{ version:ver, effective:ymd(addDays(NOW, -eff)), at:AT(eff), byName:'حساب تجريبي', note:'الإصدار المعتمد' }] });
  D.docs = [DOC('ddc1', 'SOP-FO-001', 'إجراءات تسجيل الدخول والخروج', 'المكتب الأمامي', '2.1', 60, 300), DOC('ddc2', 'SOP-HK-003', 'معايير تجهيز الغرفة', 'الإشراف الداخلي', '1.4', 120, 20),
    DOC('ddc3', 'SOP-FB-002', 'سلامة الغذاء ودرجات الحرارة', 'الأغذية والمشروبات', '3.0', 30, 330), DOC('ddc4', 'SOP-EN-005', 'الصيانة الوقائية للتكييف', 'الهندسة والصيانة', '1.0', 200, -5),
    DOC('ddc5', 'POL-QA-001', 'سياسة التعامل مع شكاوى النزلاء', 'الجودة', '1.2', 90, 270), DOC('ddc6', 'SOP-SEC-002', 'إجراءات الإخلاء عند الطوارئ', 'الأمن والسلامة', '0.9', 5, 360, 'مسودة')];
  // scheduled rounds (upcoming)
  const firstRoom = BUILTIN_FORMS.find((x?: any) => x.kind === 'room') || BUILTIN_FORMS[0];
  D.schedules = H.flatMap((h, i) => [1, 4, 8].map((dd, k) => ({ id:`dsc${i}${k}`, hotel:h.id, checklistId:k === 1 ? DEMO_SOP[i % 3][0] : firstRoom.id, title:k === 1 ? DEMO_SOP[i % 3][1] : firstRoom.title,
    assignee:k ? 'dmG' : 'demo', assigneeName:k ? 'ريم الغامدي' : 'حساب تجريبي', date:ymd(addDays(NOW, dd + i)), notes:k === 2 ? 'التركيز على الغرف المطلة' : '', createdBy:'demo' })));
  // today's priorities
  D.priorities = ['متابعة شكوى الوزارة C-215977 وتحويلها للفندق', 'مراجعة تقرير جولة فندق الخليل', 'اعتماد خطة الصيانة الوقائية للتكييف'].map((t, i) => ({ id:`dpr${i}`, date:today(), task:t, rank:i + 1, writtenOn:ymd(addDays(NOW, -1)) }));
  // root cause analyses: prevention, follow-up log, closure, one opened automatically
  D.rca.forEach((r, i) => { r.prevention = ['جدول صيانة وقائية شهري للفلاتر مع قائمة تحقق','مراجعة الورديات أسبوعياً حسب تقرير المغادرة','عقد صيانة دورية لآلات التنظيف','اتفاقية توريد مسائي مع المورد','مسح دوري لتغطية الشبكة كل ربع سنة','قائمة تحقق موحدة لعربة التدبير'][i] || '';
    r.log = [{ at:AT(Math.max(1, 20 - i * 3)), by:'حساب تجريبي', note:'تم تنفيذ الإجراء التصحيحي الأول ومتابعة النتائج' }, ...(i % 2 ? [{ at:AT(Math.max(0, 10 - i)), by:'م. ياسر القحطاني', note:'لا تكرار للمشكلة خلال أسبوع المتابعة' }] : [])];
    if (r.status === 'مغلق' || r.status === 'مغلقة') r.closedAt = AT(2); });
  D.rca.push({ id:'drca7', hotel:'demo1', date:today(), sourceType:'شكوى', problem:'تكرار شكوى تسريب الخلاط في غرفة 905', whys:['تسريب من الخلاط','الحشوة تالفة','تُستبدل القطعة دون فحص الضغط','لا يوجد فحص بعد الإصلاح'], root:'غياب الفحص بعد الإصلاح', solution:'فحص الضغط بعد كل إصلاح سباكة',
    prevention:'إضافة خطوة «اختبار بعد الإصلاح» لأوامر الصيانة', owner:'الهندسة والصيانة', followUp:ymd(addDays(NOW, 7)), status:'مفتوح', auto:true, autoRoom:'905', autoProb:'تسريب مياه', autoWhy:'تكررت شكوى «سباكة» على الغرفة 905 مرتين خلال 30 يوماً', log:[] });
  // repeated problems on a room already analysed: one open, one closed before the problem stopped
  D.rca.push({ id:'drca8', hotel:'demo3', date:ymd(addDays(NOW, -4)), sourceType:'شكوى', problem:'تكرار «التكييف» على الغرفة 305: المكيف صوته عالٍ', whys:['صوت عالٍ من المكيف','مروحة الوحدة غير متزنة','لم تُفحص منذ التركيب'], root:'غياب الفحص الدوري لوحدات التكييف',
      solution:'موازنة المروحة وتغيير القواعد المطاطية', prevention:'فحص اهتزاز الوحدات كل ربع سنة', owner:'الهندسة والصيانة', followUp:ymd(addDays(NOW, 3)), status:'مفتوح', auto:true, autoRoom:'305', autoProb:'التكييف والمحركات الخارجية',
      autoWhy:'«التكييف» تكرر على الغرفة 305: شكويان خلال 30 يوماً', createdAt:AT(4), log:[{ at:AT(2), by:'م. ياسر القحطاني', note:'تم تغيير القواعد المطاطية، بانتظار متابعة النزيل' }] },
    { id:'drca9', hotel:'demo1', date:ymd(addDays(NOW, -25)), sourceType:'شكوى', problem:'تكرار «التكييف» على الغرفة 712: المكيف لا يبرد', whys:['المكيف لا يبرد','نقص الغاز','تسريب في الوصلة'], root:'تسريب في وصلة الوحدة',
      solution:'لحام الوصلة وتعبئة الغاز', prevention:'فحص الوصلات مع الصيانة الوقائية', owner:'الهندسة والصيانة', followUp:ymd(addDays(NOW, -18)), status:'مغلق', closedAt:AT(18), auto:true, autoRoom:'712', autoProb:'التكييف والمحركات الخارجية',
      autoWhy:'«التكييف» تكرر على الغرفة 712: 3 شكاوى خلال 30 يوماً', createdAt:AT(25), log:[{ at:AT(18), by:'حساب تجريبي', note:'لا تكرار بعد الإصلاح، أُغلق التحليل' }] });
  // reviews: negative ones contacted with results
  D.reviews.filter(r => r.stars <= 3).forEach((r, i) => { if (i % 3 === 2) return; r.contacted = true; r.responder = pick(['نورة السبيعي', 'أ. سارة الحربي']); r.contactOn = r.date; r.fuResult = pick(['اعتذر النزيل وشكر', 'غيّر تقييمه', 'لم يرد']); if (r.fuResult === 'غيّر تقييمه') r.newStars = 4; r.fuNote = 'تم الاتصال وتقديم الاعتذار'; });
  // courtesy requests followed up
  D.courtesy.filter(x => x.reqDept).forEach((x, i) => { if (i % 4 !== 3){ x.fuTime = '18:30'; x.fuNotes = 'تم توصيل المناشف والتأكد من رضا النزيل'; } });
  // corrective actions still running: on time, due soon, late, done by the department awaiting verification
  [['demo1', 0, 'الهندسة والصيانة', 'تسريب خلاط غرفة 905 – تكرر مرتين', 'شكوى', 1, ''], ['demo1', 1, 'الإشراف الداخلي', 'بقع على سجاد ممر الدور 11', 'جولة', 0, 'تم'],
   ['demo1', 3, 'المكتب الأمامي', 'تأخر تسليم الغرف بعد الساعة 4', 'شكوى', -1, ''], ['demo2', 2, 'الأغذية والمشروبات', 'نقص أصناف الإفطار بعد 10 صباحاً', 'جولة', -1, ''],
   ['demo2', 0, 'الهندسة والصيانة', 'ثلاجة العرض في المطعم حرارتها مرتفعة', 'جولة', 2, ''], ['demo3', 1, 'الأمن والسلامة', 'طفاية حريق منتهية في الدور 3', 'جولة', 0, 'تم'],
   ['demo3', 4, 'الإشراف الداخلي', 'نقص أدوات الضيافة في 4 غرف', 'جولة', -2, ''], ['demo1', 0, 'الهندسة والصيانة', 'إنارة ممر الدور 9 لا تعمل', 'جولة', 1, '']].forEach(([hid, ago, dept, obs, src, dueIn, ds]: any, i) => {
    const c = at(ago, 10 + i % 6), due = addDays(NOW, dueIn);
    D.capa.push({ id:'dco' + i, no:++capaNo, hotel:hid, dept, observation:obs, source:src, owner:pick(STAFF), due:ymd(due), dueAt:due.toISOString(), dueK:'1d', status:'مفتوحة', closedAt:'', deptStatus:ds, deptNote:ds ? 'تم الإصلاح، بانتظار تحقق الجودة' : '',
      createdAt:c.toISOString(), inspector:'demo', inspectorName:'ريم الغامدي', room:obs.match(/\d{3,4}/)?.[0] || '', ...(src === 'جولة' ? { walkId:D.walks.find(w => w.hotel === hid)?.id || '' } : {}) }); });
  // repeated complaints on the same rooms (feeds «الشكاوى المتكررة» and the automatic root cause analysis)
  [['demo1', '905', 'سباكة', 'الهندسة والصيانة', 'تسريب من خلاط الحمام', [9, 2]], ['demo1', '712', 'تكييف', 'الهندسة والصيانة', 'المكيف لا يبرد', [33, 30, 26]], ['demo2', '508', 'نظافة', 'الإشراف الداخلي', 'الحمام يحتاج تنظيف', [36, 31]], ['demo3', '305', 'تكييف', 'الهندسة والصيانة', 'المكيف صوته عالٍ', [14, 5]]]
    .forEach(([hid, rm, cat, dept, desc, ds]: any, j) => ds.forEach((ago?: any, k?: any) => { const t = at(ago, 20, 10 * k);
      D.complaints.push({ id:`dkr${j}${k}`, hotel:hid, datetime:loc(t), room:rm, category:cat, dept, description:desc, action:'تم الإصلاح', sla:60, status:'مغلقة', closedAt:new Date(t.getTime() + 40 * 6e4).toISOString(), createdAt:t.toISOString() }); }));
  // in-house guests from the reception's list (courtesy calls + messages by dates)
  const IHN = [['محمد الشهري', 'ar'], ['Sarah Ahmed', 'en'], ['عبدالله القرني', 'ar'], ['Omar Haddad', 'en'], ['نورة العتيبي', 'ar'], ['Fatima Noor', 'en'], ['خالد المالكي', 'ar'], ['ريم الزهراني', 'ar'], ['John Smith', 'en']];
  D.inhouse = H.flatMap((h, hi) => IHN.map(([g, lg]: any, i) => { const a = -2 + ((i + hi) % 6) - (i % 3 === 0 ? 1 : 0), len = 1 + ((i * 2 + hi) % 5);
    return { id:`dih${hi}${i}`, hotel:h.id, guest:g, lang:lg, room:String(300 + hi * 400 + i * 17), phone:'', n:i % 4 === 3 ? '' : `9665${hi}${String(1000000 + i * 137 + hi * 11).slice(-7)}`.slice(0, 12), source:pick(['Booking.com', 'Agoda', 'Expedia', 'مباشر', 'شركة']),
      ad:ymd(addDays(NOW, a)), at:'15:00', dd:ymd(addDays(NOW, a + len)), dt:'12:00', file:'قائمة النزلاء.xlsx', createdAt:AT(1), by:'demo', byName:'نورة السبيعي' }; }));
  D.inhouse.filter((x, i) => i % 3 === 1 && x.ad <= today()).forEach((x, i) => D.courtesy.push({ id:`dqih${i}`, hotel:x.hotel, date:today(), time:'11:30', room:x.room, guest:x.guest, source:ihCcSrc(x.source), depart:x.dd, stayId:x.id,
    comments:i % 2 ? 'كل شيء ممتاز، شكراً' : 'نحتاج وسادة إضافية', noAnswer:false, reqDept:i % 2 ? '' : 'H/K', action:i % 2 ? '' : 'تم إرسال الطلب للتدبير', fuTime:i % 2 ? '' : '12:10', fuNotes:i % 2 ? '' : 'تم التوصيل',
    sat:'راضٍ', score:5, online:'جيد', staff:'نورة السبيعي', by:'demo', createdAt:AT(0, 11) }));
  // demo: the compliance register (licences, periodic inspections, a standard, risks)
  const CM = (id?: any, o?: any) => D.compliance.push({ id, by:'demo', createdAt:AT(20, 9), ...o });
  CM('dcm1', { type:'licence', hotel:H[0].id, title:'رخصة الدفاع المدني', authority:'المديرية العامة للدفاع المدني', ref:'DC-44120', issue:ymd(addDays(NOW, -340)), expiry:ymd(addDays(NOW, 21)), owner:'مدير الفندق', dept:'الأمن والسلامة' });
  CM('dcm2', { type:'licence', hotel:H[1].id, title:'ترخيص وزارة السياحة', authority:'وزارة السياحة', ref:'MT-7731', issue:ymd(addDays(NOW, -200)), expiry:ymd(addDays(NOW, 165)), owner:'مدير الفندق' });
  CM('dcm3', { type:'cert', hotel:H[2].id, title:'شهادة سلامة الغذاء للمطبخ', authority:'البلدية', expiry:ymd(addDays(NOW, -4)), owner:'الشيف التنفيذي', dept:'المطبخ' });
  CM('dcm4', { type:'periodic', hotel:H[0].id, title:'فحص نظام إنذار وإطفاء الحريق', freq:90, lastDone:ymd(addDays(NOW, -84)), owner:'مشرف الصيانة', dept:'الهندسة والصيانة' });
  CM('dcm5', { type:'periodic', hotel:H[1].id, title:'تنظيف وتعقيم خزانات المياه', freq:180, lastDone:ymd(addDays(NOW, -40)), owner:'مشرف الصيانة', dept:'الهندسة والصيانة' });
  CM('dcm6', { type:'contract', hotel:H[0].id, title:'عقد صيانة المصاعد', authority:'شركة المصاعد', expiry:ymd(addDays(NOW, 75)), owner:'مدير الصيانة', dept:'الهندسة والصيانة' });
  CM('dcm7', { type:'standard', hotel:'', title:'تجهيز الغرفة قبل التسليم', ref:'STD-HK-01', note:'تُفحص كل غرفة قبل تسليمها للنزيل: النظافة، المستلزمات، التكييف، الإضاءة، ولا تُسلَّم غرفة بها بند حرج.', dept:'الإشراف الداخلي' });
  CM('dcm8', { type:'risk', hotel:H[0].id, title:'تعطل المصعد 2 في أوقات الذروة', likelihood:4, impact:4, mitigation:'صيانة وقائية أسبوعية وخطة توجيه النزلاء للمصعد البديل', status:'مفتوح', dept:'الهندسة والصيانة' });
  CM('dcm9', { type:'risk', hotel:H[2].id, title:'نقص موظفي الاستقبال في الشفت الليلي', likelihood:3, impact:3, mitigation:'جدول احتياط', status:'مفتوح', dept:'المكتب الأمامي' });
  // demo: some bad reviews carry the booking number of a guest who also had a courtesy call, so the review shows who it was
  H.forEach(h => { const cc = D.courtesy.filter(x => x.hotel === h.id && x.resId); D.reviews.filter(r => r.hotel === h.id && Number(r.stars) <= 3).slice(0, 12).forEach((r, j) => { const c = cc[j * 3 % Math.max(1, cc.length)]; if (c){ r.bookingNo = c.resId; r.guest = c.guest; r.room = c.room; } }); });
  // demo: a complaint on the same booking as a reviewed, called guest (so «ملف الحجز» shows the whole story), and one preventive work order
  H.forEach(h => { const used = new Set(); D.reviews.filter(r => r.hotel === h.id && r.bookingNo).slice(0, 4).forEach(r => { const c = D.complaints.find(c => c.hotel === h.id && !c.bookingNo && !used.has(c.id)); if (c){ used.add(c.id); c.bookingNo = r.bookingNo; c.room = r.room || c.room; c.guestName = r.guest || c.guestName; } }); });
  { const g = D.complaints.find(c => c.hotel === H[0].id && c.room); if (g && D.workorders) D.workorders.push({ id:'dwopm1', no:(D.workorders.length || 0) + 1, hotel:H[0].id, location:`غرفة ${g.room}`, issue:`صيانة وقائية: تكررت مشكلة «التكييف والمحركات الخارجية» 3 مرات خلال 30 يوماً — فحص شامل ومعالجة السبب`, category:'تكييف', priority:'عالي', assignee:'', status:'جديد', source:'وقائي', pmKey:`${H[0].id}|${g.room}|التكييف`, before:[], after:[], createdAt:AT(1, 9), dueAt:AT(0, 9), by:'demo', byName:'تلقائي (صيانة وقائية)' }); }
  D.inhouse.filter((x, i) => x.n && i % 2 === 0 && x.dd >= today()).forEach((x, i) => D.msgjobs.push(MJ(`dmih${i}`, x.hotel, 'checkout', x.lang, -dayDiff(x.dd, today()), 9, [{ n:x.n, guest:x.guest }], { guestName:x.guest, room:x.room, stayId:x.id, source:'arrivals' })));
  const AR = (id?: any, hid?: any, pf?: any, ago?: any, st?: any, note?: any, orig?: any, item?: any, extra: any = {}) => ({ id, hotel:hid, platform:pf, date:ymd(addDays(NOW, -ago)), enteredOn:ymd(addDays(NOW, -ago)), score:st, scoreMax:5, stars:st, note, original:orig, item, guest:'', replied:false, responder:'',
    source:'', enteredBy:'demo', enteredByName:'نورة السبيعي', createdAt:AT(ago, 7), ...extra });
  D.reviews.push(AR('drg1', 'demo1', 'Google', 0, 5, 'إقامة رائعة وموقع قريب جداً من الحرم، والموظفون متعاونون.', 'Amazing stay, very close to the Haram and helpful staff.', ''),
    AR('drg2', 'demo1', 'Google', 0, 2, 'الغرفة لم تكن نظيفة عند الوصول وتأخر التبديل.', 'الغرفة ما كانت نظيفة عند الوصول وتأخروا في التبديل', 'نظافة الغرف'),
    AR('drt1', 'demo1', 'Tripadvisor', 1, 3, 'الإزعاج من الممر ليلاً أثّر على النوم.', 'Noisy — loud corridor at night', 'الهدوء والإزعاج', { contacted:true, responder:'نورة السبيعي', contactOn:today(), fuResult:'اعتذر النزيل وشكر', fuNote:'نقلناه لغرفة هادئة' }),
    AR('drg3', 'demo2', 'Google', 1, 4, 'فطور جيد ونظافة ممتازة.', 'Good breakfast and very clean', ''), AR('drt2', 'demo2', 'Tripadvisor', 0, 5, 'خدمة استقبال رائعة.', 'Great front desk service', ''));
  // ---------- a full month of everything (last 31 days) ----------
  const M = 31, SRCS = ['Booking.com', 'Agoda', 'Expedia', 'مباشر', 'شركة'], GN = [['محمد','ar'],['Sarah','en'],['عبدالله','ar'],['Omar','en'],['نورة','ar'],['Fatima','en'],['خالد','ar'],['ريم','ar'],['John','en'],['هند','ar'],['Ali','en'],['سلمان','ar']];
  // in-house guests: about three arrivals a day per hotel, each with its stay; past stays stay in the list
  H.forEach((h, hi) => { for (let k = M; k >= 1; k--){ for (let i = 0, n = int(2, 4); i < n; i++){ const len = int(1, 5), [g, lg] = pick(GN), ad = ymd(addDays(NOW, -k)), dd = ymd(addDays(NOW, -k + len)), id = `dihm${hi}${k}${i}`;
    if (dd >= today()) continue;
    D.inhouse.push({ id, hotel:h.id, guest:g + ' ' + pick(['الحربي','العتيبي','Khan','Haddad','الزهراني','Smith','القرني']), lang:lg, room:String(int(2, 14)) + String(int(1, 20)).padStart(2, '0'), phone:'', n: rnd() < .85 ? `9665${int(10000000, 99999999)}` : '',
      source:pick(SRCS), ad, at:'15:00', dd, dt:'12:00', file:`قائمة النزلاء ${ad}.xlsx`, createdAt:AT(k, 8), by:'demo', byName:'نورة السبيعي' });
    const st = D.inhouse.at(-1); if (st.n && rnd() < .7){ D.msgjobs.push(MJ(`dmm${hi}${k}${i}a`, h.id, 'checkin', lg, k, 17, [{ n:st.n, guest:st.guest, ...(rnd() < .35 ? { reply:'yes', replyText:pick(['شكراً لكم 🌷', 'Thank you, all good', 'الغرفة ممتازة', 'Can we get late checkout?', 'التكييف صوته عالي']), replyAt:AT(k, 18), replyBy:'واتساب (تلقائي)' } : {}) }], { guestName:st.guest, room:st.room, stayId:id, source:'arrivals' }));
      D.msgjobs.push(MJ(`dmm${hi}${k}${i}b`, h.id, 'checkout', lg, k - len, 9, [{ n:st.n, guest:st.guest, ...(rnd() < .08 ? { st:'failed', err:'الرقم غير مسجل في واتساب' } : {}) }], { guestName:st.guest, room:st.room, stayId:id, source:'arrivals' })); } } } });
  // maintenance orders through the month
  const WI = [['غرفة', 'تسريب من خلاط الحمام', 'سباكة'], ['غرفة', 'المكيف لا يبرد', 'تكييف'], ['الممر', 'إنارة لا تعمل', 'كهرباء'], ['غرفة', 'قفل الباب لا يعمل', 'نجارة'], ['غرفة', 'التلفاز لا يعمل', 'أجهزة'], ['غرفة', 'تقشر دهان الجدار', 'دهان'], ['المطعم', 'ثلاجة العرض حرارتها مرتفعة', 'أجهزة']];
  H.forEach((h) => { for (let k = M; k >= 1; k -= int(1, 3)){ const [loc0, iss, cat] = pick(WI), pr = pick(['عاجل', 'عالي', 'عادي', 'عادي']), late = rnd() < .12;
    D.workorders.push(W(h.id, k, int(8, 20), loc0 === 'غرفة' ? `غرفة ${int(2, 14)}${String(int(1, 20)).padStart(2, '0')}` : loc0, iss, cat, pr, late && k < 3 ? 'قيد التنفيذ' : 'مكتمل', pick(['فني السباكة', 'فني التكييف', 'فني الكهرباء', 'النجار', 'شركة الصيانة']), { source:pick(['يدوي', 'شكوى', 'جولة']) })); } });
  // incidents and lost & found every week
  const IT = [['حالة طبية', 'متوسطة', 'شعر نزيل بدوار في اللوبي', 'إسعافات أولية واستدعاء الطبيب'], ['تسرب أو ضرر بالممتلكات', 'منخفضة', 'تسرب مياه من السقف المستعار', 'إغلاق المحبس وفتح أمر صيانة'], ['شجار أو إزعاج', 'منخفضة', 'إزعاج من غرفة مجاورة ليلاً', 'تنبيه النزلاء ونقل المتضرر'], ['إصابة موظف', 'منخفضة', 'جرح بسيط في اليد بالمغسلة', 'إسعافات أولية وتسجيل الحادثة'], ['سرقة أو فقدان مقتنيات', 'متوسطة', 'بلاغ فقدان محفظة في المطعم', 'مراجعة الكاميرات وإبلاغ الأمن']];
  const LF = [['شاحن جوال', 'اللوبي'], ['نظارة شمسية', 'المسبح'], ['ساعة يد', 'غرفة'], ['محفظة', 'المطعم'], ['سجادة صلاة', 'المصلى'], ['مفاتيح سيارة', 'المدخل']];
  H.forEach((h, hi) => { for (let k = M; k >= 2; k -= int(5, 9)){ const [t, sv, ds, ac] = pick(IT);
      D.incidents.push({ id:`dinm${hi}${k}`, hotel:h.id, datetime:LOC(k, int(8, 23)), type:t, severity:sv, location:pick(['اللوبي', 'الدور 5', 'المطعم', 'المسبح', 'المغسلة']), people:'—', description:ds, actions:ac, status:'مغلقة', authorities:sv !== 'منخفضة' && rnd() < .5, reportedByName:pick(['نورة السبيعي', 'أ. منى الشهري', 'الأمن']), createdAt:AT(k, 9), closedAt:AT(k - 1, 12) }); }
    for (let k = M; k >= 1; k -= int(2, 5)){ const [it, pl] = pick(LF), st = k > 20 ? pick(['سُلِّم للنزيل', 'أُرسل للنزيل', 'تُصرّف فيه']) : k > 3 ? pick(['سُلِّم للنزيل', 'محفوظ']) : 'محفوظ';
      D.lostfound.push({ id:`dlfm${hi}${k}`, hotel:h.id, date:ymd(addDays(NOW, -k)), item:it, place:pl === 'غرفة' ? `غرفة ${int(2, 14)}0${int(1, 9)}` : pl, description:'—', foundBy:pick(['عاملة الغرف', 'الأمن', 'مضيف المطعم']), storedAt:'خزنة المكتب الأمامي', status:st, owner:st === 'محفوظ' ? '' : 'النزيل – تم التواصل', ...(st !== 'محفوظ' ? { closedAt:ymd(addDays(NOW, -k + 1)) } : {}) }); } });
  // authorities' complaints through the month (most replied in time)
  const XS = [['تأخر تسجيل الدخول', 'انتظر النزيل ساعتين لاستلام الغرفة'], ['اختلاف السعر عن الحجز', 'خُصم مبلغ أعلى من سعر الحجز'], ['ضعف النظافة', 'الغرفة غير نظيفة عند الوصول'], ['إلغاء الحجز دون إبلاغ', 'لم يجد النزيل حجزه عند الوصول'], ['سوء تعامل موظف', 'تعامل غير لائق من موظف الاستقبال']];
  for (let k = M - 1, i = 0; k >= 10; k -= int(2, 4), i++){ const h = H[i % H.length], [sj, sm] = pick(XS), hrs = pick([24, 48, 72]), late = rnd() < .15, rd = addDays(NOW, -k + (late ? 4 : 1));
    D.extcomplaints.push({ id:`dxm${i}`, no:`C-21${String(1000 + i * 37).slice(-4)}`, hotel:h.id, recvDate:ymd(addDays(NOW, -k)), recvTime:`${pad(int(8, 16))}:00`, authority:i % 5 === 4 ? 'البلدية (الأمانة)' : 'وزارة السياحة', complainant:pick(['محمد', 'Ahmed Khan', 'سلمى', 'Fatima Noor', 'خالد']), bookingNo:`BK-${int(100000, 999999)}`, bookingSource:pick(XC_SRC), room:String(int(201, 1420)),
      subject:sj, summary:sm, hours:hrs, owner:pick(['المكتب الأمامي', 'مدير الفندق', 'الإشراف الداخلي']), reply:'تم التواصل مع النزيل ومعالجة الشكوى وتعويضه.', replyAt:`${ymd(rd)}T${pad(int(9, 18))}:00`, status:k > 18 ? 'مغلقة من الجهة' : 'تم الرد',
      source:'email', review:'auto', aiHotel:h.id, aiConf:int(85, 98), fwdTo:[h.email], fwdAt:AT(k, 10), fwdBy:'تلقائي', hotelReplies:[{ from:h.email, at:AT(k - 1, 12), text:'تمت المعالجة ومرفق الإجراء.' }], hotelReplyAt:AT(k - 1, 12),
      log:lg([k, 10, 'البريد', 'استُلم الإيميل'], [k, 10, 'تلقائي', 'حُوّلت إلى ' + h.name], [k - 1, 12, 'البريد', 'وصل رد الفندق'], [k - 1, 13, 'حساب تجريبي', 'سُجّل الرد للجهة']) }); }
  // trainings, automatic reviews and day closes through the month
  [['الإشراف الداخلي', 'معايير تجهيز الغرفة'], ['المكتب الأمامي', 'التعامل مع شكاوى النزلاء'], ['الأغذية والمشروبات', 'سلامة الغذاء'], ['الهندسة والصيانة', 'الصيانة الوقائية للتكييف'], ['الأمن والسلامة', 'خطة الإخلاء']].forEach(([dp, sop]: any, i) => H.forEach((h, hi) =>
    D.trainings.push({ id:`dtm${i}${hi}`, hotel:h.id, date:ymd(addDays(NOW, -(3 + i * 6 + hi))), dept:dp, sop, attendees:int(6, 15), duration:pick([45, 60, 90]), before:int(50, 68), after:int(80, 95), trainer:'رازي أبو حمدان', method:pick(['نظري', 'عملي']),
      people:['خالد العتيبي', 'سارة الحربي', 'محمد القرني', 'ريم اللهيبي', 'أدهم الريس', 'ولاء السيد'].slice(0, int(3, 6)).map(n => ({ n, d:'', e:pick([5, 4, 4, 3, 2]), tm:pick(['متعاون', 'متعاون', 'محايد', 'يحتاج تحسين']), q:pick([95, 88, 76, 60, '']) })) })));
  ['البرنامج التعريفي', 'الخدمة الرائعة'].forEach((sop, k) => H.slice(0, 2).forEach((h, hi) => D.trainings.push({ id:`dtp${k}${hi}`, hotel:h.id, date:ymd(addDays(NOW, -(20 - k * 7))), dept:'المكتب الأمامي', sop, trainer:'رازي أبو حمدان', method:'نظري', duration:180, before:'', after:'', attendees:3,
    people:['خالد العتيبي', 'سارة الحربي', 'محمد القرني'].map(n => ({ n, d:'', e:pick([5, 4, 4]), tm:'متعاون', q:pick([90, 85, 70]) })) })));
  // monthly training schedule and one development path with progress
  D.trplan = [['التعامل مع شكاوى النزلاء', 'المكتب الأمامي', -6, 'منفذة'], ['معايير تجهيز الغرف', 'الإشراف الداخلي', -2, 'منفذة'], ['سلامة الغذاء', 'المطبخ', 1, 'مجدولة'], ['الإخلاء والسلامة', 'الأمن والسلامة', 3, 'مجدولة'],
    ['الخدمة الرائعة', 'المكتب الأمامي', 6, 'مجدولة'], ['الصيانة الوقائية للمكيفات', 'الهندسة والصيانة', 9, 'مجدولة']].map(([topic, dept, d, status]: any, i) => ({ id:`dtp_${i}`, hotel:H[i % 2].id, dept, topic, date:ymd(addDays(NOW, d)), time:pick(['09:00', '10:30', '14:00']), duration:60, trainer:'رازي أبو حمدان', place:'قاعة التدريب', note:'', status }));
  D.settings.push({ id:'training', dpaths:[{ id:'dp1', t:'من موظف استقبال إلى مشرف استقبال', dept:'المكتب الأمامي', desc:'مسار ترقية لموظفي الاستقبال المتميزين', stages:[{ t:'مهارات القيادة', d:30 }, { t:'إدارة الوردية', d:45 }, { t:'التعامل مع الشكاوى المعقدة', d:30 }, { t:'تقييم الأداء والتقارير', d:30 }] }],
    prog:{ dp1:{ [trnNorm('خالد العتيبي') + '|' + H[0].id]:{ name:'خالد العتيبي', hotel:H[0].id, dept:'المكتب الأمامي', start:ymd(addDays(NOW, -40)), st:{ 0:{ done:ymd(addDays(NOW, -20)), note:'أداء ممتاز في قيادة الفريق' }, 1:{ note:'يحتاج تدريباً على جدولة الورديات' } } } },
      new:{ [trnNorm('سارة الحربي') + '|' + H[0].id]:{ name:'سارة الحربي', hotel:H[0].id, dept:'المكتب الأمامي', st:{ 2:{ note:'تحتاج متابعة في مهارات التواصل مع الضيف' } } } } } });
  const GP = ['موقع ممتاز والخدمة سريعة.', 'الغرفة نظيفة والإفطار جيد.', 'الموظفون متعاونون جداً.', 'Great location near the Haram.', 'Very clean and quiet room.'], GNg = ['التكييف ضعيف في الغرفة.', 'تأخر تسليم الغرفة.', 'الإنترنت بطيء جداً.'];
  H.forEach((h, hi) => { for (let k = M; k >= 1; k -= int(1, 3)){ const neg = rnd() < .18, pf = rnd() < .4 ? 'Tripadvisor' : 'Google', st = neg ? int(1, 3) : int(4, 5), note = neg ? pick(GNg) : pick(GP);
    D.reviews.push(AR(`drgm${hi}${k}`, h.id, pf, k, st, note, note, neg ? (note.includes('التكييف') ? 'التكييف' : note.includes('الإنترنت') ? 'الإنترنت' : 'الاستقبال وتسجيل الدخول') : '', neg && k > 2 ? { contacted:true, responder:'نورة السبيعي', contactOn:ymd(addDays(NOW, -k + 1)), fuResult:pick(['اعتذر النزيل وشكر', 'غيّر تقييمه', 'لم يرد']), fuNote:'تم الاتصال وتقديم الاعتذار' } : {})); } });
  D.dayclose = Array.from({ length:M }, (_, i) => { const d = ymd(addDays(NOW, -(i + 1))); return { id:d, date:d, closed:true, closedAt:AT(i + 1, 23), checks:{} }; });
  D.settings.push({ id:'ministry', auto:false, minConf:0.8, hours:48, notifyTo:[], cc:[], alertsOff:false });
  // demo: the AI layer — settings with the Grand pilot, suggestions on recent records, the operations log, approved plans
  D.settings.push({ id:'ai', on:true, agents:{}, auto:{ onEvent:true, daily:true, weekly:true, monthly:true, remind:true }, hour:21, to:['quality@demo.hqi'], pilot:{ hotels:[H[0].id], since:ymd(addDays(NOW, -9)) }, secReviewAt:AT(3, 10) });
  const aiAt = (dAgo?: any, h?: any) => AT(dAgo, h, 15), SEVS = ['متوسطة', 'عالية', 'منخفضة', 'متوسطة'];
  D.complaints.filter(c => c.hotel === H[0].id && (c.datetime || '') >= ymd(addDays(NOW, -9))).slice(0, 14).forEach((c, i) => { c.ai = { category:i % 5 === 3 ? 'صيانة' : c.category, dept:i % 6 === 4 ? 'الهندسة والصيانة' : c.dept, severity:SEVS[i % 4],
    rootCause:['ضعف الصيانة الوقائية', 'نقص في المستلزمات عند التجهيز', 'تأخر التسليم بين الشفتات', 'ضغط الإشغال'][i % 4], action:['فحص وإصلاح فوري ثم اتصال بالنزيل', 'استكمال المستلزمات ومراجعة قائمة التجهيز', 'إبلاغ المشرف المناوب ومتابعة الإغلاق'][i % 3], prevent:'إضافة البند لقائمة الفحص اليومية', at:aiAt(i % 9, 11), ...(i % 3 ? { fb:i % 7 === 0 ? 'bad' : 'ok', fbBy:'حساب تجريبي' } : {}) }; });
  D.capa.filter(a => a.hotel === H[0].id && a.status !== 'مغلقة').slice(0, 6).forEach((a, i) => { a.ai = { severity:SEVS[i % 4], standard:'تجهيز الغرفة قبل التسليم (STD-HK-01)', action:'معالجة الملاحظة والتحقق بصورة بعد الإصلاح', prevent:'تدريب قصير للفريق على البند', days:[1, 3, 7][i % 3], dept:a.dept, photo:i % 2 ? 'بقعة واضحة على السجادة بجانب السرير' : '', at:aiAt(i, 12), ...(i % 2 ? { fb:'ok' } : {}) };
    if (i < 3) a.aiClose = { verdict:i === 1 ? 'recheck' : 'accept', reason:i === 1 ? 'صورة بعد لا تُظهر نفس الموقع بوضوح، يُفضّل إعادة الفحص' : 'صورة بعد تُظهر أن الملاحظة عولجت', confidence:i === 1 ? 'متوسطة' : 'عالية', before:1, after:1, at:aiAt(i, 15) }; });
  D.audits.filter(a => a.hotel === H[0].id && a.status === 'مكتملة').slice(0, 4).forEach((a, i) => { a.ai = { summary:['نتيجة جيدة، الملاحظات تتركز في الحمام', 'بند حرج في المستلزمات يحتاج متابعة اليوم', 'جولة ممتازة مع ملاحظة إنارة واحدة', 'ملاحظات نظافة متكررة في نفس الطابق'][i], severity:SEVS[i], patterns:['النظافة في الحمام', 'نقص المستلزمات'].slice(0, 1 + i % 2), actions:[{ t:'مراجعة قائمة تجهيز الغرف مع المشرفين', dept:'الإشراف الداخلي', days:3 }], at:aiAt(i, 14) }; });
  const L = (id?: any, o?: any) => D.ailog.push({ id, by:'demo', byName:o.auto ? 'تلقائي' : 'حساب تجريبي', scope:o.scope || H[0].name, hotel:o.hotel ?? H[0].id, findings:[], recommendations:[], ...o });
  for (let k = 1; k <= 6; k++) L(`dai-d${k}`, { agent:'exec', agentName:'مدير التقارير التنفيذية الذكي', auto:true, kind:'daily', question:'التقرير اليومي للجودة', scope:H[0].name, from:ymd(addDays(NOW, -k)), to:ymd(addDays(NOW, -k)),
    summary:`يوم ${k % 2 ? 'هادئ' : 'مزدحم'} في ${H[0].name}: ${3 + k} شكاوى أُغلقت ${k % 3 ? 'كلها' : 'عدا واحدة'} ضمن الوقت، و${k % 2} إجراء تصحيحي يستحق غداً.`, findings:['أكثر الشكاوى صيانة التكييف', 'رضا مكالمات المجاملة فوق 90%'], at:aiAt(k, 21) });
  L('dai-w1', { agent:'exec', agentName:'مدير التقارير التنفيذية الذكي', auto:true, kind:'weekly', question:'مقارنة الفنادق الأسبوعية', scope:'كل الفنادق', hotel:'', summary:`${H[0].name} الأول هذا الأسبوع بدرجة 93، و${H[2].name} الأقل بسبب تأخر إجراءين تصحيحيين.`, at:aiAt(3, 21) });
  L('dai-q1', { agent:'qm', agentName:'مدير الجودة الذكي', question:'ما الفندق الأقل في مستوى الجودة ولماذا؟', scope:'كل الفنادق', hotel:'', summary:`${H[2].name} الأقل (درجة 92) بسبب إجراءات تصحيحية متأخرة ونسبة رضا أقل في الاستبيانات.`, findings:['إجراءان تصحيحيان متأخران في الصيانة', 'رضا الاستبيانات 81%'],
    recommendations:[{ title:`خطة لإغلاق الإجراءات المتأخرة في ${H[2].name} خلال أسبوع`, hotel:H[2].name, dept:'الهندسة والصيانة', why:'إجراءان متأخران', priority:'عاجل', days:7, st:'ok', decidedBy:'حساب تجريبي', decidedAt:AT(4, 10) },
      { title:'مراجعة جدول الصيانة الوقائية للمكيفات قبل الصيف', hotel:'كل الفنادق', dept:'الهندسة والصيانة', why:'الصيانة أكثر قسم بالملاحظات', priority:'مهم', days:14, st:'pending' },
      { title:'إرسال رابط التقييم للنزلاء الراضين في مكالمات المجاملة', hotel:H[0].name, dept:'المكتب الأمامي', why:'رضا المكالمات مرتفع ومتوسط Google 4.2', priority:'متابعة', days:7, st:'pending' }], at:aiAt(4, 9) });
  L('dai-g1', { agent:'gx', agentName:'محلل تجربة النزلاء والشكاوى', question:'', summary:'أكثر أسباب عدم الرضا: النظافة والإفطار. الرد على شكاوى الجهات الرسمية في المهلة 70%.', recommendations:[{ title:'تحسين تنوع الإفطار في عطلة نهاية الأسبوع', hotel:H[1].name, dept:'الأغذية والمشروبات', why:'تكرر في 4 تقييمات سلبية', priority:'مهم', days:14, st:'no', decidedBy:'حساب تجريبي', decidedAt:AT(2, 11) }], at:aiAt(2, 10) });
  ['تحليل شكوى جديدة', 'مراجعة دليل إغلاق', 'تحليل ملاحظة جديدة', 'تحليل جولة مكتملة'].forEach((q, i) => L(`dai-e${i}`, { agent:['gx', 'capa', 'aud', 'aud'][i], agentName:['محلل تجربة النزلاء والشكاوى', 'مدير الإجراءات التصحيحية الذكي', 'مدقق الجودة الذكي', 'مدقق الجودة الذكي'][i], auto:true, kind:['complaint', 'close', 'finding', 'audit'][i], question:q,
    summary:['الخطورة: عالية — فحص المكيف واستبدال الفلتر', 'مقترح: قبول الإغلاق — صورة بعد تُظهر المعالجة', 'الخطورة: متوسطة — إعادة التنظيف والتحقق', 'نتيجة جيدة، الملاحظات تتركز في الحمام'][i], at:AT(0, 9 + i, 20) }));
  const ap = D.capa.find(a => a.hotel === H[2].id && a.status !== 'مغلقة'); if (ap) ap.aiRef = 'dai-q1';
  return D;
}