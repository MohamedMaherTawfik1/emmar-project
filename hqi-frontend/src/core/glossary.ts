/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The glossary of terms and the dotted terms in the pages.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

/* ---------- glossary ---------- */
export const GLOSS: any[] = [
  { k:'SLA', full:'اتفاقية مستوى الخدمة · Service Level Agreement', src:'SLA', go:'complaints',
    def:'أقصى وقت متفق عليه للاستجابة لشكوى أو طلب وحلّه. لكل نوع شكوى مدة محددة بالدقائق.',
    ex:'شكوى «المكيف لا يبرد» في الغرفة 412 مدتها 60 دقيقة: إذا أصلح الفني المكيف خلال ساعة فهي ضمن SLA، وإذا تأخر فهي متأخرة وتُصعَّد.' },
  { k:'SOP', full:'إجراء التشغيل القياسي · Standard Operating Procedure', src:'SOPs?', go:'rounds',
    def:'الخطوات المكتوبة والمعتمدة لأداء مهمة بالطريقة نفسها في كل مرة، أياً كان الموظف.',
    ex:'SOP تسجيل الدخول: الترحيب بالضيف، التحقق من الهوية، تأكيد الحجز، عرض الترقية، ثم تسليم المفتاح، وكل ذلك خلال 5 دقائق.' },
  { k:'CAPA', full:'الإجراء التصحيحي والوقائي · Corrective and Preventive Action', src:'CAPA', go:'capa',
    def:'إجراء يُفتح لكل ملاحظة لعلاجها ومنع تكرارها، وله مسؤول وموعد إغلاق.',
    ex:'في جولة فندق جراند لم تُسجَّل حرارة ثلاجة البوفيه، فيُفتح إجراء لرئيس الطهاة: تثبيت السجل على باب الثلاجة وتدريب الوردية المسائية خلال أسبوع.' },
  { k:'KPI', full:'مؤشر الأداء الرئيسي · Key Performance Indicator', src:'KPIs?', go:'kpi',
    def:'رقم يقيس مدى تحقيق هدف مهم، ويُقارن بهدف محدد بشكل دوري.',
    ex:'هدف «حل الشكاوى ضمن SLA» هو 90%: إذا حُلّت 18 شكوى من 20 في وقتها فالنسبة 90% والمؤشر محقق.' },
  { k:'السبب الجذري', full:'Root Cause', src:'السبب الجذري', go:'rca',
    def:'السبب الأعمق للمشكلة، وإذا عولج لا تتكرر. يختلف عن العَرَض الظاهر.',
    ex:'العَرَض: حمّامات غير نظيفة عند وصول الضيوف. السبب الجذري: جدول المناوبات لا يراعي نسبة الإشغال، فتُكلَّف المنظفة بغرف أكثر من طاقتها.' },
  { k:'عدم المطابقة', full:'Non-conformity', src:'عدم المطابقة|غير مطابقة?', go:'rounds',
    def:'أي بند لا يلتزم بالمعيار أو بالإجراء المكتوب عند التدقيق، وكل حالة منه تحتاج إجراءً تصحيحياً.',
    ex:'في فحص الغرفة 316 وُجدت رائحة رطوبة في الحمام، فالبند «لا تسرب مياه ولا روائح» غير مطابق.' },
  { k:'خط الأساس', full:'Baseline', src:'خط الأساس', go:'training',
    def:'القيمة التي تُقاس أول مرة قبل أي تحسين، ويُقارن بها التقدم بعد ذلك.',
    ex:'نسبة الالتزام بـ SOP فحص الغرفة كانت 66% قبل التدريب، وهذا هو خط الأساس. بعد التدريب أصبحت 90%، أي تحسن 24 نقطة.' }
];
export const GLOSS_RE = new RegExp(GLOSS.map((g?: any) => g.src).join('|'), 'g');
export const glossOf = (t?: any) => GLOSS.find((g?: any) => new RegExp('^(' + g.src + ')$').test(t));
export const GLOSS_SKIP = 'textarea,input,select,option,script,style,.term,.tip,.seg,.paper,[contenteditable],.toast,.gl-card,svg,.mail,.hchip,.clc';
/* [react-bridge] React screens mark their own terms (src/components/gloss.tsx); only legacy islands inside them are glossified here */
export const glossSkip = (el?: any) => !!el?.closest(GLOSS_SKIP) || (!!el?.closest('[data-react-view]') && !el.closest('[data-legacy-island]'));
export function glossify(root?: any){
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n?: any) => {
    if (!n.nodeValue || !GLOSS_RE.test(n.nodeValue)) { GLOSS_RE.lastIndex = 0; return NodeFilter.FILTER_REJECT; }
    GLOSS_RE.lastIndex = 0;
    return glossSkip(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
  const nodes: any[] = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach((n?: any) => {
    const frag = document.createDocumentFragment(), txt = n.nodeValue; let last = 0;
    txt.replace(GLOSS_RE, (m?: any, ...a: any[]) => {
      const i = a[a.length - 2], g = glossOf(m);
      if (i > last) frag.appendChild(document.createTextNode(txt.slice(last, i)));
      const ab = document.createElement('abbr'); ab.className = 'term'; ab.tabIndex = 0; ab.textContent = m;
      ab.dataset.tip = `${g.k} · ${g.full}\n${g.def}\nمثال: ${g.ex}`;
      frag.appendChild(ab); last = i + m.length; return m;
    });
    if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
    // one wrapper keeps the sentence in one piece inside flex/grid labels (otherwise «(SOP)» splits over three lines)
    const wrap = document.createElement('span'); wrap.className = 'gl-w'; wrap.appendChild(frag); n.parentNode.replaceChild(wrap, n);
  });
}
