# S01 NestJS mode

The default build runs the real NestJS S01 client. See [S01 integration](docs/S01-INTEGRATION.md) for setup, session behavior, permissions and the explicitly isolated legacy/demo mode. The older Firebase-specific instructions below apply only when `VITE_APP_MODE=legacy`.

# HQI — الفرونت اند (React + TypeScript)

نسخة React + TypeScript من فرونت منصة HQI (emaar-quality)، بتشتغل زي الأصل بالظبط. كل الشاشات والنوافذ والإطار React، ومنطق التطبيق TypeScript في `src/core`. الملف القديم `app.legacy.js` اتمسح.

- **التقنيات:** Vite 5 و React 18 و TypeScript. Firebase 10.12.2 (نفس النسخة القديمة) بقى جوه الـ build بدل ما بيتحمّل من CDN.
- **الباك اند وقاعدة البيانات (الحالة الحقيقية):** **غير موجودين في هذه الحزمة ولا متاحين للمبرمج.** الكود ما زال مربوطاً بـ Firebase وبخدمة Cloudflare قديمة (`emaar-otp`)، ولا يُفترض الوصول لأيٍّ منهما. المطلوب بناء Backend جديد بـ Node.js وقاعدة بيانات جديدة حسب وثائق `docs/phase01a/` (ابدأ بـ `HANDOFF.md`). الواجهة تعمل الآن ببيانات تجريبية فقط عبر `?demo`.
- **المصدر:** النسخة الأحدث من الفرونت (`public.zip`، build `20261203-ai`).

## التشغيل

```bash
npm install
npm run dev        # http://localhost:5173  ·  للبيانات التجريبية:  http://localhost:5173/?demo
npm run build      # الناتج في dist/
npm run preview    # تجربة الـ build محلياً
```

إعدادات Firebase القديمة في `public/firebase-config.js` (مرجعية فقط، والربط الجديد موصوف في `docs/phase01a/PHASE01A_API_CONTRACT.md`).

## النشر

`dist/` موقع static عادي، فبيترفع على أي مكان:
- **Cloudflare Pages (الحالي):** Build command هو `npm run build`، و Output directory هو `dist`. ملف `_headers` بيتنسخ لوحده.
- **سيرفر عندنا:** Nginx بيقدّم `dist/`. خلّي `index.html` و `sw.js` و `firebase-config.js` بـ `Cache-Control: no-cache`، وملفات `/assets/*` بـ cache طويل لأن أسماءها فيها hash.

## إزاي المشروع شغال

```
index.html                  صفحة Vite (meta، الخطوط، الثيم قبل أول رسم)
public/                     أيقونات، صور البراند، manifest، sw.js، firebase-config.js، _headers
src/
  main.tsx                  Firebase + CSS + تشغيل React
  App.tsx                   بيرسم الإطار، وبيجهّز النوافذ والتقارير، وبعدين بيشغّل منطق التطبيق (src/core/main.ts)
  boot.ts                   رسائل التحميل والفشل
  shell/                    الإطار: الشاشات والدخول (Shell)، القائمة وأسفلها والتنبيهات (Rail)، الصفحة والتوجيه (Pages)
  views/                    الـ 32 شاشة + index.ts (المفتاح ← الشاشة)
  modals/                   كل النوافذ المنبثقة، والمنطق بيفتحها بالاسم (window.__hqiModal.open)
  reports/                  صفحات التقارير A4 (React ← HTML ثابت للطباعة والـ PDF والـ Word والإيميلات)
  components/               الأجزاء المشتركة بين الشاشات
  data/                     طبقة البيانات: واجهة قاعدة البيانات (types.ts)، D1، الديمو، المجموعات، حالة الجلسة
  core/                     منطق التطبيق: الجلسة والمزامنة، الصلاحيات، الدخول، تنفيذ الأزرار، الحسابات والتقارير
    main.ts                 بداية التشغيل: القيم الأولى، مستمعات الصفحة (أزرار data-act)، اختيار الصفحة، الجسر window.HQI
    state.ts                المتغيرات المشتركة (G.<الاسم>)
  bridge/
    hqi.ts                  أنواع الجسر اللي الشاشات بتقرا منه المنطق + useLegacyTick()
    reactViews.tsx          بيربط مفاتيح الشاشات (V[key]) بالـ PageHost
  legacy/legacy.css         الـ CSS الأصلي من غير أي تعديل
docs/MIGRATION.md           حالة كل شاشة ونافذة وجزء من الإطار، ودفعات المرحلة 4
docs/phase01a/              وثائق تسليم Phase 01A للمبرمج (النطاق، العقود، قاعدة البيانات، المهام، الاختبارات)
tools/                      أدوات النقل والمقارنة (شوف تحت)
```

**إزاي الأجزاء بتتكلم مع بعض:**
- **المنطق (`src/core`)** بيقرر: مين داخل، ودوره إيه، وأنهي صفحة مفتوحة، وإيه اللي اتحفظ. ولما حاجة تتغيّر بينادي `fullRender()` أو `updateView()`.
- **الشاشات** بتترسم في `PageHost` جوه `#view`. كل شاشة متسجّلة في `src/views/index.ts` بمفتاحها (`#suppliers` مثلاً). `shell()` بيرسمها من الأول، و `update()` بيعيد رسمها مع البيانات.
- **الشاشات بتقرا المنطق من الجسر** `hqi()` (`src/bridge/hqi.ts`)، مش import مباشر، عشان المنطق يتنظّم من غير ما الشاشات تتأثر.
- **الأزرار** اللي بتحفظ أو بتصدّر أو بتفتح فورم عليها `data-act`، ومستمع واحد في `core/main.ts` بينفّذها. بتتعمل في الشاشات بـ `<Act act="wo-edit" id={w.id} icon="edit" label="…" />`، وبتظهر بس لو صلاحية المستخدم تسمح.
- **النوافذ** المنطق بيفتحها بالاسم: `window.__hqiModal.open('wo', {...})`. والدالة اللي فتحتها بتربط الحفظ على طول بعدها.
- **الرسم بيحصل فوراً** (`flushSync`)، لأن المنطق بيكمّل بعد `shell()` و `update()` على طول ومستني الصفحة تكون موجودة.

## الكتابة في `src/core`

الكود ده اتنقل من الملف القديم بأدوات، من غير ما منطقه يتغيّر، فأنواعه لسه واسعة:
- بيتفحص بإعدادات أخف (`tsconfig.core.json`، و `core-env.d.ts`): الـ parameters `any`، والبحث في الـ DOM بيرجع `any`.
- كل `as any` مكان محتاج نوع حقيقي.
- الأنواع بتتحسّن ملف ملف. أول ما ملف يبقى نظيف، يتنقل للإعدادات الصارمة.

`npm run typecheck` (أو `tsc -b`) بيفحص التلت أجزاء: البيانات والتطبيق بالإعدادات الصارمة، و `src/core` بالإعدادات الأخف.

**أداة المقارنة** `tools/cmp_visual.py`: بتشغّل نفس الخطوات (364 حالة) على نسختين شغالين من الواجهة وبتقارن النص والخانات. مفيدة للتأكد إن الربط بالخادم ما غيّرش سلوك الشاشات.

**أدوات النقل** القديمة (`carve`، `relink`…) و`tools/strcheck.py` و`tools/ref/` مش جوه حزمة التسليم دي (اتعملت لمرحلة النقل لـ React وخلصت).

**القواعد اللي لسه سارية في الشاشات:**
- **المصطلحات المنقّطة** (SLA و SOP و KPI…): كل `return` في الشاشات بيعدّي على `gloss()`. ده بيطلّع نفس الـ markup اللي بيطلّعه `glossify()`.
- **نص واحد = نص واحد.** لو الأصل بيطلّع جملة في حتة واحدة، زي `فندق · تاريخ · اسم`، اكتبها template string واحد مش أجزاء JSX. السبب إن مترجم الواجهة الإنجليزية بيترجم كل حتة نص لوحدها.
- **النصوص العربية** لازم تتنسخ من الأصل بالظبط. `python3 tools/strcheck.py` بيقارن بالتطبيق الأصلي (`tools/ref/original-index.html`) وبـ `src/core`. ولو النص اتقسم على أكتر من حتة عشان يتطابق مع الأصل، استخدم `<Runs>` (للأرقام) أو `<Mix>` (لأي عنصر).
- **مستندات التقارير (`src/reports/`):** صفحات A4، بتترسم React وبتتحول لـ HTML ثابت بـ `renderToStaticMarkup`. الدوال محتفظة بالأسماء القديمة (`weeklyHtml` و `mrPapers`…)، و `src/core` بينادي عليها.

## ملاحظات

- **`ccRows`:** الملف الأصلي كان فيه دالتين بنفس الاسم، والتانية كانت بتلغي الأولى. النتيجة إن ورقة «مكالمات المجاملة» في تصدير التقرير الأسبوعي والشهري كانت بتطلع بيانات غلط. الأولى بقى اسمها `ccSumRows` (معلّمة بـ `[fix]`).
- **`sw.js`** اتعدّل ليناسب ملفات Vite اللي فيها hash. شلنا منه روابط Firebase بتاعة الـ CDN، لأنها بقت جوه الـ build.

S02 complaint and QR usage: [S02 guide](docs/S02-COMPLAINTS.md).
