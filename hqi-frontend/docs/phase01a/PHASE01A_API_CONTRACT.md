# HQI — Phase 01A · API Contract & Frontend Integration

> عقود الربط المطلوبة لهذه الدفعة **فقط**.
> - كل عقد عليه علامة **[موجود]**: الفرونت يستدعيه اليوم بهذا الشكل حرفياً. المصدر مذكور بالملف والدالة.
> - أو علامة **[جديد مقترح]**: غير موجود في الكود، ويحتاج تعديلاً في طبقة الربط أو اعتماداً.
>
> لا تنفّذ أي Endpoint غير وارد هنا. Endpoints النظام القديم المؤجلة مسرودة في القسم 6.

---

## 1. أساسيات مشتركة

### 1.1 عنوان الخادم
- الفرونت يقرأ رابط الخدمة اليوم من أكثر من مكان: `SVC_URL` في `src/data/backend.ts`، و`localStorage.hqi_otp`، و`settings/public.otpUrl`.
- **المطلوب:** رابط واحد للخادم الجديد، يُضبط بأحد طريقين:
  - `src/data/backend.ts` (`SVC_URL` و`DB_BACKEND='d1'`).
  - ملف إعداد عام يُقرأ قبل الإقلاع، بنفس نمط `public/firebase-config.js` (اقتراح تقني: `window.HQI_API_URL`).
- كل المسارات أدناه نسبية لهذا الرابط، مثلاً `https://api.example/` + `db`.

### 1.2 المصادقة والجلسات
- كل طلب لمستخدم مسجّل يحمل `Authorization: Bearer <accessToken>`. هذا ما يفعله الفرونت بالفعل عبر `currentUser.getIdToken()` في `d1.ts` و`worker()` و`fileRawPut()`.
- **اقتراح تقني:**
  - `accessToken` من نوع JWT، صالح 15–60 دقيقة.
  - `refreshToken` في HttpOnly cookie أو يُخزَّن في الـ Adapter.
  - `getIdToken()` في الـ Adapter يجدّد التوكن تلقائياً.
- `members.active == false` أو `removed == true` يعني رفض كل الطلبات (401 أو 403).
- `mustChange == true`: يسمح الخادم فقط بـ `/auth/me` و`/auth/password` وقراءة الإعدادات العامة، حتى تتغير كلمة المرور.

### 1.3 شكل الأخطاء (يجب الالتزام به)

الفرونت يقرأ `{ ok:false, code, message }`، أو حالة HTTP غير ناجحة مع نفس الجسم (`d1.ts` → `call()`، و`messaging.ts` → `worker()`).

| HTTP | `code` | متى | سلوك الفرونت |
|---|---|---|---|
| 400 | `invalid-argument` | بيانات غير صالحة | رسالة خطأ |
| 401 | `unauthenticated` | توكن مفقود أو منتهٍ | الـ Adapter يجدّد التوكن أو يُخرج المستخدم |
| 403 | `permission-denied` | صلاحية أو فندق أو قسم غير مسموح | تظهر رسالة «لا تملكين صلاحية…» (`save()` و`del()` في `session.ts`) |
| 403 | `not-enabled` | مجموعة أو وظيفة مؤجلة في 01A | — |
| 404 | `not-found` | — | — |
| 409 | `already-exists` / `conflict` / `closed` | تكرار، أو تعارض نسخة، أو إجراء مغلق | — |
| 410 | `expired` | رابط منتهٍ | — |
| 413 | `too-large` | ملف كبير | — |
| 429 | `rate-limited` / `too-many` | — | — |
| 503 | `unavailable` | الخادم غير متاح | `d1.ts` يرمي `unavailable` عند فشل الشبكة |

### 1.4 وقت الخادم
- الحقول `createdAt` و`updatedAt` و`closedAt` (عند الإغلاق) و`escalated*` و`guestConfirmAt` و`deptAt` و`afterAt` و`enteredOn`/`enteredBy`: **الخادم يكتبها أو يعيد كتابتها**، ولا يثق بقيمة المتصفح.
- **استثناء:** `complaints.datetime`، وهو وقت الشكوى الفعلي الذي يدخله الموظف. يُقبل بشرط ألا يكون في المستقبل بأكثر من 5 دقائق.
- **كل حساب SLA على الخادم:**
  ```
  datetime (Asia/Riyadh) + sla*60s  مقارنةً بـ  now(UTC)
  ```

---

## 2. البوابة الرئيسية: `POST /db` [موجود]

**المصدر:** `src/data/d1.ts` (`createD1Db` و`call` و`listen` و`poll` و`write`).

**الحالة:** REQUIRED، وتُنفّذ كبوابة مقيّدة، **وليست** Generic Database API.

### 2.1 القيود الإلزامية على البوابة
1. **قائمة مجموعات 01A فقط:**
   - `hotels`، `members`، `settings`، `prefs`.
   - `complaints`، `checklists`، `audits`، `auditItems`، `capa`، `walks`، `reviews`، `photos`.
   - `tasks`، `priorities`، `dayclose`: تعتمد على صلاحية `day` («يومي»)، وتصنيفها NEEDS CONFIRMATION.
   - `mytasks`.
   - أي مجموعة أخرى من `COLS`: يعيد `list` و`changes` قائمة فارغة، و`write` يرجع `403 not-enabled`.
2. **فلترة القراءة على الخادم** بغض النظر عن `where` المرسل:
   - بالفندق: `SCOPED` في `collections.ts`، مع `photos` و`auditItems`.
   - بالعضوية: `readable()` في `session.ts`.
   - بالقسم: لعضويات `reply`.
   - شكاوى `fo`: يحسبها الخادم كما في `scoped()` و`foOut()`.
3. **قواعد كتابة** لكل (مجموعة، عضوية، حقول متغيرة). المرجع في القسم 4.
4. **التحقق من البيانات:**
   - الأنواع والأطوال (القسم 5).
   - الفندق موجود وضمن نطاق المستخدم، قبل التعديل وبعده.
5. **معاملة واحدة لكل `write`:** كل `writes[]` تنجح كلها أو تفشل كلها.
6. **سجل عمليات** على الخادم لكل كتابة (القسم 7).

### 2.2 `op: "get"`
```json
// Request
{ "op": "get", "col": "complaints", "id": "c_8f2k1" }
// Response 200
{ "now": 1764930000000, "doc": { "id": "c_8f2k1", "d": { "hotel": "grand", "room": "A-1616", "status": "مفتوحة" } } }
// غير موجود أو غير مسموح بقراءته
{ "now": 1764930000000, "doc": null }
```
- `now`: طابع زمني (ms) يستخدمه الفرونت كـ `since` في `changes`.
- السجل المحذوف منطقياً يمكن إرجاعه بـ `"del": true`.

### 2.3 `op: "list"`
```json
// Request (أمثلة فعلية من subscribeData في session.ts)
{ "op": "list", "col": "complaints",
  "where": [["hotel","in",["grand","khalil"]], ["datetime",">=","2026-09-05"]],
  "order": null, "limit": 0 }
{ "op": "list", "col": "auditItems", "where": [["auditId","==","au_x1"],["hotel","in",["grand"]]] }
{ "op": "list", "col": "mytasks", "where": [["owner","==","uid_1"]] }
// Response 200
{ "now": 1764930000000, "docs": [ { "id": "c_1", "d": { "hotel": "grand", "datetime": "2026-12-05T09:40" } } ] }
```
- **العوامل المدعومة:** `==`، `>=`، `<=`، `in`. الحقول قد تكون متداخلة (`a.b`)، و`__id` للمعرّف (`match()` في `d1.ts`).
- **مهم:** الخادم **يضيف** فلتر النطاق دائماً. `where` من المتصفح يضيّق النتائج فقط ولا يوسّعها.
- **النافذة الزمنية:** الفرونت يرسل `>=` على `WIN_FIELDS`، مثلاً الشكاوى آخر 92 يوماً. «تحميل كل السجلات» يرسل بدونها.

### 2.4 `op: "write"`
```json
// Request (مثال: إنشاء إجراء آلي + حفظ بند جولة في طلب واحد)
{ "op": "write", "writes": [
  { "type": "set", "col": "auditItems", "id": "au_x1_12", "merge": false,
    "data": { "auditId": "au_x1", "hotel": "grand", "idx": 12, "item": "باب الغرفة", "result": "غير مطابق", "label": "غير نظيف", "dept": "الإشراف الداخلي", "dueK": "1d", "capaId": "a_k2", "photos": [] } },
  { "type": "set", "col": "capa", "id": "a_k2",
    "data": { "no": 184, "hotel": "grand", "dept": "الإشراف الداخلي", "observation": "غرفة A-1616: باب الغرفة (غير نظيف)", "source": "جولة", "owner": "مدير الإشراف الداخلي", "due": "2026-12-06", "dueAt": "", "dueK": "1d", "status": "مفتوحة", "closedAt": "", "auto": true, "auditId": "au_x1", "auditItem": "au_x1_12", "inspector": "uid_7", "inspectorName": "ريم" } }
]}
// Response 200
{ "ok": true }
// رفض
{ "ok": false, "code": "permission-denied", "message": "..." }
```
- **أنواع العمليات:**
  - `set` يستبدل السجل، أو يدمجه إذا `merge:true`.
  - `update` يدمج.
  - `delete` يحذف.
- **القيم الخاصة:** `{ "__op":"inc","n":1 }` و`{ "__op":"del" }`، ووقت الخادم يُرسل كنص ISO (`useD1FieldValues()`).
- **ملاحظة مهمة:** `patch()` في `session.ts` يرسل **السجل كاملاً** بعد الدمج، بنوع `set` بدون `merge`. لذلك قواعد «الحقول المسموح تغييرها» تُطبّق على **الفرق** بين النسخة المخزنة والجديدة، وليس على مفاتيح الطلب. هذا نفس منطق `diff().affectedKeys()` في الخادم القديم.
- **طلب بدون توكن:** يُقبل فقط لـ `set` جديد على `complaints` بقيود بلاغ QR (القسم 3.2).

### 2.5 `op: "changes"`
```json
// Request (يرسله الفرونت كل 45 ثانية وعند رجوع الصفحة للظهور)
{ "op": "changes", "cols": ["complaints","capa","audits"], "since": 1764930000000 }
// Response 200
{ "now": 1764930045000,
  "cols": { "complaints": [ { "id": "c_9", "d": { "status": "مغلقة" } }, { "id": "c_3", "del": true } ] } }
```
- يعيد ما تغيّر **منذ** `since`، بعد فلترة النطاق.
- السجل الذي خرج من نطاق المستخدم يُعاد كـ `del:true`.
- **اقتراح تقني:** عمود `updated_at` مفهرس، وجدول حذف منطقي (tombstones) لكل مجموعة.

---

## 3. Endpoints مخصصة

### 3.1 الدخول والحسابات — [جديد مقترح] — Sprint 01

تحل محل Firebase Auth. يستدعيها Adapter الدخول (`ST.AUTH`) في `src/core/session.ts`.

| المسار | Method | Auth | الطلب | الرد | ملاحظات |
|---|---|---|---|---|---|
| `/auth/login` | POST | عام | `{ "email":"a@b.c", "password":"..." }` | `{ "ok":true, "accessToken":"...", "user":{ "uid":"u1", "email":"a@b.c", "name":"...", "mustChange":false } }` | Rate limit لكل IP وبريد. `normPw()` في `accounts.ts` يحوّل الأرقام العربية، والخادم يقبل الصيغتين كما يفعل `signInPw()` |
| `/auth/refresh` | POST | refresh | — | `{ "ok":true, "accessToken":"..." }` | — |
| `/auth/logout` | POST | Bearer | — | `{ "ok":true }` | — |
| `/auth/me` | GET | Bearer | — | `{ "uid", "email", "member": {...members/uid} }` | — |
| `/auth/password` | POST | Bearer | `{ "current":"...", "next":"..." }` | `{ "ok":true }` | يمسح `mustChange`. قواعد القوة `PW_RULES` في `accounts.ts` |
| `/auth/password/reset-request` | POST | عام | `{ "email":"..." }` | `{ "ok":true }` دائماً | يحتاج بريداً: **NEEDS CONFIRMATION**. البديل الموجود: مسؤول النظام يضع كلمة مؤقتة (`adminSetPassword`) |

> الدخول برمز OTP (`/otp/send` و`/otp/verify` و`/otp/email/send` و`/otp/email/verify` في `src/core/signin.ts`): **NEEDS CONFIRMATION**، لأنه يحتاج مزود SMS أو واتساب أو بريد.

### 3.2 بلاغ النزيل عبر QR — [موجود] عبر `/db` — Sprint 02

**المصدر:** `paintGuest()` في `src/core/reviews.ts` يكتب مباشرة:
```js
DB.collection('complaints').doc(cid).set({...})
```
بدون توكن. قاعدة الخادم القديم (المرجع) تسمح بهذه الكتابة المجهولة فقط إذا:
- المفاتيح بالضبط ⊆ `datetime, hotel, room, category, description, dept, sla, status, action, source, guestName, guestPhone, lang, createdAt, gtok`.
- `source == 'qr'`، و`status == 'مفتوحة'`، و`sla == 60`.
- `hotel` نص < 60، و`description` ≤ 600، و`room` ≤ 10، و`guestName` ≤ 60، و`guestPhone` ≤ 20، و`category` ≤ 40، و`dept` ≤ 60، و`action` ≤ 10، و`datetime` ≤ 25.

```json
// Request (بدون Authorization)
{ "op": "write", "writes": [ { "type": "set", "col": "complaints", "id": "c_q7", "data": {
  "datetime": "2026-12-05T21:14", "hotel": "khalil", "room": "512", "category": "تكييف",
  "description": "المكيف لا يبرد", "dept": "الهندسة والصيانة", "sla": 60, "status": "مفتوحة", "action": "",
  "source": "qr", "guestName": "", "guestPhone": "", "lang": "ar", "createdAt": "2026-12-05T18:14:05.120Z",
  "gtok": "9f2a0c41d7b3e6a85c1f0e22" } } ] }
// Response
{ "ok": true }
```

**إضافات خادمية مطلوبة:**
- التحقق أن `hotel` موجود وغير مؤرشف ومن فنادق التشغيل.
- `id` جديد، فلا يجوز استبدال سجل موجود.
- `createdAt` = وقت الخادم.
- Rate limit لكل IP وفندق (اقتراح: 10 في الساعة لكل IP).
- لا يُعاد أي بيانات.
- CAPTCHA: NEEDS CONFIRMATION.

> بديل [جديد مقترح]: `POST /guest/complaints` بنفس الجسم. يحتاج تعديل `paintGuest()`، لذلك الطريقة الحالية مفضّلة.

### 3.3 تأكيد النزيل `POST /guest/c` — [موجود] — Sprint 02

**المصدر:** `gMineFetch()` في `src/core/reviews.ts`، ويُستدعى كل 20 ثانية أثناء فتح الصفحة.
```json
// قراءة الحالة
{ "id": "c_q7", "k": "9f2a0c41d7b3e6a85c1f0e22" }
// الرد بعد الإغلاق
{ "id": "c_q7", "k": "9f2a0c41d7b3e6a85c1f0e22", "ans": "no" }
// Response 200
{ "ok": true, "room": "512", "category": "تكييف", "closed": false, "confirm": "no" }
```
- **التحقق:** `id` يطابق `^[A-Za-z0-9_-]{4,60}$`، و`k` يطابق `^[a-f0-9]{16,40}$` ويساوي `gtok`. وإلا `404 not-found`.
- **Rate limit:** 120 في الساعة لكل شكوى، وإلا `429`.
- **الحالات:**
  - `ans` يُقبل فقط إذا `status=='مغلقة'` و`guestConfirm` فارغ.
  - `yes` → `{ guestConfirm:'yes', guestConfirmAt:now }`.
  - `no` → في معاملة واحدة:
    ```
    { guestConfirm:'no', guestConfirmAt:now, status:'مفتوحة', closedAt:'',
      guestNo:+1, guestNoAt:now, guestNoBy:closedByName, guestNoById:closedBy,
      guestNoLog:[...,{at,by,uid}] (آخر 20) }
    ```
- **ما بعد `no`:** إبلاغ الجودة (القسم 3.8).

### 3.4 روابط القسم — [موجود] — Sprint 03

| المسار | Method | Auth | الطلب | الرد | المصدر |
|---|---|---|---|---|---|
| `/walk/link` | POST | Bearer: `admin`، `quality`، `manager` (وفندق الجولة ضمن نطاقه) | `{ "walkId":"wk_1", "dept":"الهندسة والصيانة" }` | `{ "ok":true, "token":"<32 hex>" }` | `walkLinkFor()` في `rounds.ts` |
| `/walk/view?t=<token>` | GET | Token | — | `{ ok, app, dept, walk:{title,date,hotel}, items:[{id,wn,desc,loc,area,due,closed,deptStatus,deptNote,deptEta,photos[≤3],afterPhotos[≤3],videos[≤3]}] }` | `walkReplyBoot()` |
| `/walk/photo?t=&id=` | GET | Token | — | `{ "ok":true, "data":"data:image/..." }` | `wrPhoto()` و`wrPart()` |
| `/walk/reply` | POST | Token | `{ "t":"...", "id":"a_5", "status":"done"\|"progress", "note":"≤300", "eta":"YYYY-MM-DD", "name":"≤60", "photo":"data:image/jpeg;base64,..." }` | `{ "ok":true }` | `wrForm()` (`rounds.ts` السطر 1060 تقريباً) |

**قواعد الروابط:**
- **الـ Token:** 16 بايت عشوائية، تُخزَّن في `walk_links` بالشكل `{walkId, dept, hotel, by, at, exp = now + 45 يوماً}`.
- **الأخطاء:**
  - رابط غير صحيح: `404`.
  - رابط منتهٍ: `410 expired`.
  - إجراء لا يخص (جولة الرابط، قسم الرابط): `404`.
  - إجراء مغلق: `409 closed` مع الرسالة «أُغلقت هذه الملاحظة من فريق الجودة».
- **الرد:**
  - `status` يتحول إلى `deptStatus`: `done` = `تم`، و`progress` = `جاري` (و`eta` إلزامي مع `progress`).
  - الصورة: `^data:image/(jpeg|png|webp);base64,` وأقل من 900 ألف حرف. تُحفظ كـ `photos` بـ `kind:'after'`، وتضاف إلى `afterPhotos`.
- **Rate limits:**
  - `/walk/link`: 200 في اليوم لكل مستخدم.
  - العرض: 400 في الساعة.
  - الصور: 1500 في الساعة.
  - الردود: 400 في اليوم لكل رابط.

> **رابط القسم لجولات «فحص الغرف»:** إجراءات الجولات الميدانية (`auditId`) لا تُرسل برابط في الكود الحالي. القسم يراها في «ملاحظات قسمي»، ويرسل منفّذ الجولة النص (`sendToDept()`). الروابط الحالية خاصة بـ «جولات الملاحظات» فقط. لا تُضف روابط للجولات الميدانية دون اعتماد.

### 3.5 الملفات — [موجود] — Sprint 01

**المصدر:** `src/core/session.ts` (`filesOn()`، `fileRawPut()`، `fileGet()`، `fileNext()`، `fileDel()`، `save()`).

| المسار | Method | Auth | الطلب | الرد |
|---|---|---|---|---|
| `/health` | GET | عام | — | `{ "ok":true, "dbMain":true, "files":true, "mail":false, "wa":false }`. `dbMain:true` يجعل الفرونت يختار مسار `/db`. `files:true` يفعّل مخزن الملفات |
| `/file/raw?id=<photoId>&hotel=<hotelId>` | POST | Bearer | جسم نصي `Content-Type: text/plain` = Data URL | `200 {ok:true}` |
| `/file/raw?id=<photoId>` | GET | Bearer | — | جسم نصي = Data URL. `403` أو `404` بلا جسم |
| `/file/get` | POST | Bearer | `{ "ids":["ph_1"] }` | `{ "ok":true, "files":{ "ph_1":"data:..." } }`. مسار احتياطي يستخدمه الفرونت إذا فشل `/file/raw` |
| `/file/del` | POST | Bearer | `{ "id":"ph_1" }` | `{ "ok":true }` |

**القواعد:**
- **الكتابة:** المستخدم يملك صلاحية كتابة على سجل الأب (`capa` أو `auditItems` أو `walks`). الصلاحيات المقبولة كما في قاعدة `photos` القديمة: `rounds` أو `capa` أو `reply`. و`hotel` ضمن نطاقه.
- **القراءة:** `hotel` السجل ضمن نطاق القارئ.
- **الأنواع والأحجام:**
  - صور `jpeg` أو `png` أو `webp`، والفرونت يضغطها.
  - أجزاء الفيديو بحجم ~700KB لكل جزء.
  - حد أقصى مقترح: 2MB للطلب الواحد.
- **التخزين:** المحتوى يُخزّن خارج قاعدة البيانات. سجل `photos` يحمل `r2:true, sz`.
- **الحذف:** `/file/del` يحذف المحتوى بعد التحقق من الصلاحية، بينما سجل `photos` يُحذف عبر `/db`.

### 3.6 استيراد التقييمات من Excel — [جديد مقترح] — Sprint 04

**الحالة:** متطلب جديد محدود من إدارة المشروع، ولا يوجد في الفرونت. التعديل الأدنى في الواجهة موصوف في `PHASE01A_IMPLEMENTATION_AR.md` قسم 7.2. الملف يُقرأ في المتصفح بـ XLSX الموجود، ويُرسل كصفوف JSON.

```http
POST /api/reviews/import?mode=preview|commit
Authorization: Bearer <token>
Content-Type: application/json
```
```json
{ "file": "reviews-dec.xlsx", "rows": [
  { "row": 5, "hotel": "إعمار جراند", "date": "2026-12-01", "platform": "Booking", "score": 6.4, "scoreMax": 10, "note": "الغرفة غير نظيفة", "bookingNo": "4412339", "guest": "M. Ali", "room": "A-1610" },
  { "row": 6, "hotel": "إعمار الخليل", "date": "2026-13-01", "platform": "Google", "stars": 5 }
]}
```
```json
// Response 200
{ "ok": true, "mode": "preview",
  "summary": { "total": 2, "valid": 1, "duplicates": 0, "invalid": 1 },
  "results": [
    { "row": 5, "status": "valid", "id": null, "computed": { "stars": 3, "item": "النظافة", "hotel": "grand" } },
    { "row": 6, "status": "invalid", "errors": [ { "field": "date", "code": "invalid-date" } ] } ] }
```

**القواعد:**
- **الصلاحية:** `reviews`، والفندق ضمن النطاق.
- **حجم الدفعة:** ≤ 2000 صف في الطلب.
- **التحقق:** حسب جدول القالب في الوثيقة الأساسية.
- **الحساب:**
  - `stars = starsFrom(score, scoreMax)` إذا لم تُعطَ.
  - `item = guessItem(note)` بلا AI.
  - `enteredOn/By/ByName` من الخادم، و`source:'excel'`.
- **التكرار:**
  - داخل الملف وفي قاعدة البيانات، بالمفتاح المقترح (NEEDS CONFIRMATION).
  - `duplicate` لا يُحفظ.
- **`commit`:**
  - يحفظ الصالح فقط في معاملة واحدة.
  - يعيد `id` لكل صف محفوظ.
  - يُسجّل دفعة الاستيراد في `import_batches`.
- **الأخطاء:**
  - `400 invalid-argument` إذا تجاوز الحجم.
  - `403` إذا كان الفندق خارج النطاق، ويُعامل الصف كـ `invalid` (`hotel-forbidden`).

### 3.7 إدارة المستخدمين — [موجود] عبر `/admin/*`، وجزء [جديد مقترح] — Sprint 01

**المصدر:** `adminCall(name, data)` → `POST /admin/<name>` مع Bearer (`src/core/messaging.ts`).

| المسار | الطلب | الرد | الصلاحية |
|---|---|---|---|
| `/admin/adminPing` | `{}` | `{ "ok":true }` | `users` |
| `/admin/adminSetPassword` | `{ "uid":"u1", "password":"Abcd2345" }` | `{ "ok":true }`، ويضبط `mustChange:true` | `users` |
| `/admin/adminUpdateUser` | `{ "uid":"u1", "email":"x@y.z", "displayName":"...", "disabled":false }` | `{ "ok":true }` | `users` |
| `/admin/adminDeleteUser` | `{ "uid":"u1" }` | `{ "ok":true }`. الحذف منطقي، ولا يحذف المستخدم نفسه | `users` |
| `/admin/adminRestoreUser` | `{ "email","name","role","hotels":[],"password","phone","dept" }` | `{ "ok":true }` | `users` |
| `/admin/adminCreateUser` **[جديد مقترح]** | `{ "name","email","phone","role","hotels":[],"dept","password","sendMail":false }` | `{ "ok":true, "uid":"u9" }` | `users` |

- `adminCreateUser` يحل محل `createUser()` الذي ينشئ المستخدم بتطبيق Firebase ثانوي ثم يحفظ `members/{uid}`.
- **قاعدة الخادم القديم (`members`):** المستخدم لا يعدّل عضويته ولا يحذف نفسه، ولا يمنح صلاحيات أعلى. مسؤول النظام فقط يدير الحسابات.

### 3.8 التصعيد والتنبيهات — [جديد مقترح] — Sprint 02

**ليس Endpoint للفرونت.** هو Job في الخادم (اقتراح: كل 5–10 دقائق). يحاكي سلوك النظام القديم: Cron كل ساعة يرسل بريداً مرة واحدة لكل شكوى متأخرة، ويكتب `escMailAt`. مع الفرق المطلوب من العميل: مستويان.

- **الاختيار:**
  - `complaints` حيث `status ∈ {مفتوحة, متأخرة}`.
  - و`datetime(KSA) + sla < now`.
  - ولم يُصعَّد للمستوى المعني.
- **المستوى 1:** عضوية `afom` لفندق الشكوى. يكتب `escL1At` (حقل جديد، والفرونت يتجاهله).
- **المستوى 2:** عضوية `quality`. يكتب `escL2At` بعد **مدة X** من المستوى 1 (**NEEDS CONFIRMATION**).
- **التوافق مع الفرونت:** يكتب أيضاً `escalated:true` و`escalatedAt` عند أول مستوى، فتظهر الشكوى «مصعّدة» (`overdueUnesc()`).
- **إعادة الفتح بـ «لم يُحل»:** إبلاغ الجودة بنفس القناة.
- **القناة:**
  - لا يوجد مركز تنبيهات في الواجهة. البطاقات تُحدَّث عبر `changes`.
  - البريد: **NEEDS CONFIRMATION**، لأنه يحتاج مزود بريد. الإعدادات الموجودة في `settings/notify`: `escalateOn`، `escalateManagers`، `escalateTo[]`.
- **تصعيد الإجراءات المتأخرة:** `capa.due < today` مرة واحدة، وكتابة `escMailAt`. **NEEDS CONFIRMATION** لهذه الدفعة.

---

## 4. Authorization Matrix (يُطبَّق على الخادم)

**المرجع:**
- قواعد Firestore في النظام القديم: `firestore.rules`، غير مضمّن في الحزمة، ومستخرج هنا.
- خريطة الأزرار `ACT_PERM` في `src/core/accounts.ts`.
- `permsOf(role)` = `settings/roles[role]` إن وُجد، وإلا الافتراضي من `ROLE_DEF`. صلاحيات `admin` كلها.
- `hotelOk(h)` = `members.hotels` فارغة **أو** `h ∈ members.hotels`.
- التفويض المؤقت (`deleg`): **DEFERRED**.

| المجموعة | قراءة | إنشاء | تعديل | حذف |
|---|---|---|---|---|
| `hotels` | أي عضو نشط | `hotels` | `hotels` | — (أرشفة `archived`) |
| `members` | نفسه، أو `users` | `users` | `users` (لا يعدّل نفسه) + المستخدم يمسح `mustChange` لنفسه عبر `/auth/password` | `users` (ليس نفسه) |
| `settings/{id}` | `public`: عام. البقية: أي عضو، عدا `owner` | — | `users`. أو `lists` و`notify` بصلاحية `checklists` | — |
| `prefs/{uid}` | نفسه | نفسه | نفسه | نفسه |
| `checklists` | أي عضو | `checklists` | `checklists` | `checklists` (NEEDS CONFIRMATION في 01A) |
| `complaints` | عضو و`hotelOk` + فلتر `fo` | `complaints` و`hotelOk` (+ بلاغ QR المجهول) | `complaints` و`hotelOk` قبل وبعد. الإغلاق: نفس الصلاحية (حصره في الاستقبال NEEDS CONFIRMATION) | `complaints` |
| `audits` | `hotelOk` | `rounds` | `rounds` | `rounds` |
| `auditItems` | `hotelOk` | `rounds` | `rounds` | `rounds` |
| `capa` | `hotelOk` (+ قسم لعضويات `reply`) | `capa` أو `auditor` (`rounds`) | انظر الجدول التالي | `capa`. أو `rounds` لإجراء `auto` مفتوح |
| `walks` | `hotelOk` | `capa` | `capa` | `capa` |
| `reviews` | `hotelOk` | `reviews` | `reviews` | `reviews` (الحذف الجماعي `quality` و`admin` فقط، `rv-delsel`) |
| `photos` | `hotelOk` | `rounds` أو `capa` أو `reply` | نفسه | نفسه |
| `logs` | `users` | الخادم فقط | — | — |
| `tasks` و`priorities` و`dayclose` | `day` | `day` | `day` | `day` |
| `mytasks` | المالك | المالك | المالك | المالك |

**تعديل `capa`: قواعد بحسب الحقول** (الفرق بين القديم والجديد):

| من | الشرط | الحقول المسموح تغييرها |
|---|---|---|
| صاحب `capa` | `hotelOk` | الكل |
| منفّذ جولات (`rounds`) | — | `afterPhotos`، `afterVideos`، `afterAt`، `afterBy`، `afterByName`، `observation`، `dept`، `owner` |
| منفّذ الجولة نفسه | `auto==true` و`status!='مغلقة'` والجديد `status=='مغلقة'` و(`afterPhotos` أو `afterVideos` غير فارغة) و`audits[auditId].by == uid` | السابق + `status`، `closedAt`، `closedBy`، `verifiedByName`، `closedHow` |
| `reply` (قسمي) | `status!='مغلقة'` و`dept == myDept` | `deptStatus`، `deptNote`، `deptEta`، `deptAt`، `deptBy`، `afterPhotos`، `afterVideos`، `afterAt`، `afterBy`، `afterByName` |

> `myDept` = `members.dept`، وإلا `ROLE_DEF[role].dept` (`myDept()` في `src/core/dept.ts`).

---

## 5. قواعد التحقق الأساسية

| المجموعة | الحقل | القاعدة |
|---|---|---|
| `complaints` | `room` | إلزامي (يدوي)، ≤10 |
| `complaints` | `category` | من `settings/lists.types[].n`، أو تصنيفات QR |
| `complaints` | `dept` | من `settings/lists.depts` |
| `complaints` | `sla` | عدد صحيح > 0 |
| `complaints` | `description` | إلزامي، ≤1000 يدوي، ≤600 QR |
| `complaints` | `datetime` | `YYYY-MM-DDTHH:mm` |
| `complaints` | `status` | `مفتوحة`، `متأخرة`، `مغلقة` |
| `complaints` | `closedAt` | ≥ `datetime` |
| `complaints` | `guestSat` | `راضٍ`، `محايد`، `غير راضٍ`، `غير مسجل` |
| `complaints` | `score` | 1–5 أو فارغ |
| `audits` | `checklistId` | موجود |
| `audits` | `room` | إلزامي إذا `kind=='room'` |
| `audits` | `status` | `جارية` أو `مكتملة` |
| `audits` | `items` | ثابتة بعد الإنشاء (NEEDS CONFIRMATION لتعديل البنود أثناء الجولة: `run-edit`) |
| `auditItems` | `id` | `= ${auditId}_${idx}` |
| `auditItems` | `result` | `مطابق`، `غير مطابق`، `لا ينطبق`، فارغ |
| `capa` | `no` | فريد |
| `capa` | `due` | تاريخ |
| `capa` | `dueAt` | ISO أو فارغ |
| `capa` | `status` | `مفتوحة` أو `مغلقة` |
| `capa` | `deptStatus` | `تم` أو `جاري` أو فارغ |
| `capa` | `deptEta` | إلزامي مع `جاري` |
| `reviews` | `stars` | 1–5 |
| `reviews` | `platform` | من `PLATFORMS` |
| `reviews` | `score` | 0..`scoreMax` |
| كل المجموعات | `hotel` | موجود ومسموح |

---

## 6. Endpoints النظام القديم (مصنّفة، لا تنفّذ المؤجل)

| المسار (من الكود) | الحالة | السبب |
|---|---|---|
| `/health` | REQUIRED | الإقلاع والملفات |
| `/db` | REQUIRED | البوابة الرئيسية |
| `/file/raw`، `/file/get`، `/file/del` | REQUIRED | الأدلة |
| `/file/migrate` | NEEDS CONFIRMATION | نقل صور قديمة |
| `/guest/c` | REQUIRED | تأكيد النزيل |
| `/walk/link`، `/walk/view`، `/walk/photo`، `/walk/reply` | REQUIRED | رابط القسم |
| `/admin/*` | REQUIRED | الحسابات |
| `/otp/*` | NEEDS CONFIRMATION | يحتاج مزود رسائل |
| `/av/link`، `/av/view`، `/av/part` | NEEDS CONFIRMATION | روابط فيديو داخل PDF الجولة |
| `/mail/send` | NEEDS CONFIRMATION | إرسال تقرير جولة الملاحظات للأقسام (`walk-send-go`)، و`cw-send`، و`rep-email`، و`aud-email` |
| `/automail/test`، `/msg/poke`، `/wa/templates`، `/notify/trainer`، `/xc/forward`، `/ai/rewrite`، `/deleg/*`، `/diag` | DEFERRED | — |
| `/db/status`، `/db/cols`، `/db/export`، `/db/import`، `/db/switch` | DEFERRED (أدوات النظام القديم) | نقل البيانات له مسار منفصل |

---

## 7. سجل العمليات (Audit Log)

- لكل `write` ناجح: `{ id, at(server), actorUid, actorName, col, docId, action:create|update|delete, changedFields[], hotel, ip, userAgent }`.
- الفرونت يكتب `logs` من المتصفح (`logAct()`) لبعض المجموعات. **يرفض الخادم كتابة `logs` من المتصفح، أو يتجاهلها**، ويعتمد سجله الخاص.
- القراءة: `users`. الشاشة الحالية «سجل العمليات» (`loadLogs()` في `accounts.ts`: آخر 300 مرتبة بـ `at`) تقرأ `logs`، ويعيد الخادم سجله بنفس الشكل: `{col, docId, action, summary, hotel, by, byName, at}`.

---

## 8. معالجة أخطاء الاتصال (السلوك الحالي)

- فشل الشبكة يعني `unavailable`، وتظهر رسالة «تعذّر الحفظ، حاولي مرة أخرى».
- **لا توجد طوابير Offline في مسار `/db`:** `enablePersistence` لا يفعل شيئاً هنا، والكتابة الفاشلة لا تُحفظ. لذلك:
  - يجب أن يكون الخادم **idempotent** لنفس `id`. الكتابة المكررة بنفس المعرف تستبدل ولا تكرر.
  - مهلة الطلب مقترحة 30 ثانية.
- رفع الصور يتم ملفاً ملفاً، بحد أقصى 6 متوازية (`fileNext()`).
