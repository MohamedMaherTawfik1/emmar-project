# HQI — Phase 01A · نموذج البيانات وERD

> نموذج منطقي للموديولات المطلوبة **فقط**: M00–M05.
>
> - **مصدر الحقول:** عمليات الكتابة الفعلية في الكود (`save` و`patch` في `src/core`)، و`src/data/demoData.ts` كمرجع للأشكال فقط، وقواعد الخادم القديم.
> - **بيانات Demo ليست قاعدة بيانات جاهزة**، ولا تُستورد للإنتاج.
> - **أسماء الحقول بالإنجليزية كما يحفظها الفرونت حرفياً.** تغييرها يكسر الشاشات.

---

## 1. القرار التصميمي (اقتراح تقني)

الفرونت يتعامل مع **مستندات** بشكل Firestore: `collection/doc` مع حقول حرة. لذلك المقترح قاعدة PostgreSQL **هجينة**:

- **جدول لكل مجموعة** فيه:
  - `id TEXT PK`: المعرّف الذي يولّده الفرونت (`newId(prefix)`).
  - **أعمدة مفتاحية مكتوبة الأنواع** للحقول المستخدمة في العزل والفلترة والقيود والفهارس والـ Jobs: `hotel_id`، `status`، `datetime`، `due`…
  - `data JSONB`: المستند كاملاً كما أرسله الفرونت، ليُعاد له كما هو.
  - `created_at` و`updated_at` و`deleted_at`: وقت الخادم، و`updated_at` يغذّي `op:"changes"`.
- **الأعمدة المفتاحية تُستخرج من `data` على الخادم** عند كل كتابة. هي المصدر الموثوق للقيود والعزل.

> **بديل:** تطبيع كامل لكل الحقول. ممكن، لكنه يتطلب ترجمة ثنائية الاتجاه لكل مستند، ولا يضيف قيمة في هذه الدفعة.

---

## 2. ERD

```mermaid
erDiagram
  USERS ||--|| MEMBERS : "uid"
  MEMBERS ||--o{ MEMBER_HOTELS : "يُسند"
  HOTELS ||--o{ MEMBER_HOTELS : ""
  USERS ||--o{ SESSIONS : ""
  HOTELS ||--o{ COMPLAINTS : "hotel"
  HOTELS ||--o{ AUDITS : "hotel"
  CHECKLISTS ||--o{ AUDITS : "checklistId"
  AUDITS ||--o{ AUDIT_ITEMS : "auditId"
  AUDIT_ITEMS |o--o| CAPA : "capaId / auditItem"
  AUDITS ||--o{ CAPA : "auditId"
  HOTELS ||--o{ WALKS : "hotel"
  WALKS ||--o{ CAPA : "walkId"
  WALKS ||--o{ WALK_LINKS : "walkId + dept"
  CAPA |o--o| CAPA : "reopenOf"
  HOTELS ||--o{ REVIEWS : "hotel"
  IMPORT_BATCHES ||--o{ REVIEWS : "importBatch"
  PHOTOS }o--|| HOTELS : "hotel"
  PHOTOS }o--o| CAPA : "capaId"
  PHOTOS }o--o| WALKS : "walkId"
  PHOTOS }o--o| AUDITS : "auditId"
  PHOTOS }o--o| REVIEWS : "reviewId"
  SETTINGS ||..|| HOTELS : "lists.depts / types"
  AUDIT_LOG }o--|| USERS : "actor"
```

---

## 3. الجداول

**الرموز المستخدمة:**
- (PK) مفتاح أساسي، (FK) مفتاح خارجي، (U) فريد، (I) فهرس، (R) إلزامي.
- «مرجع الفرونت»: الملف والدالة التي تكتب الحقل.

### 3.1 `users` — حسابات الدخول — M00 — S01 — [جديد]

| الحقل | النوع | قيود | ملاحظات |
|---|---|---|---|
| `id` | TEXT | PK | = uid، ويُستخدم كـ `members.id` |
| `email` | CITEXT | U, R | — |
| `password_hash` | TEXT | R | argon2id أو bcrypt |
| `disabled` | BOOL | default false | يقابل `adminUpdateUser.disabled` |
| `created_at`، `last_login_at`، `password_changed_at` | TIMESTAMPTZ | — | — |

يحل محل Firebase Auth. لا يُعاد للفرونت.

### 3.2 `sessions` — S01 — [جديد]

`id PK`، `user_id FK users (R, I)`، `refresh_hash`، `expires_at (I)`، `revoked_at`، `ip`، `ua`.

### 3.3 `members` — العضوية والملف — M00 — S01

**مرجع الفرونت:**
- `createUser()` و`memberForm()` في `messaging.ts`.
- `members` في `accounts.ts`.
- `demoData.ts` الأسطر 117–125.

| الحقل (`data`) | النوع | قيود | ملاحظات |
|---|---|---|---|
| `id` | TEXT | PK, FK users | — |
| `name`، `email` | TEXT | R | — |
| `phone` | TEXT | — | — |
| `role` | TEXT | R, I | `ROLE_DEF` أو دور مخصص `r_*` |
| `hotels` | TEXT[] | — | فارغ = كل الفنادق. يُزامَن مع `member_hotels` |
| `dept` | TEXT | — | قسم عضويات `reply` |
| `active` | BOOL | default true | — |
| `removed` | BOOL | — | — |
| `mustChange` | BOOL | — | — |
| `addedAt`، `addedBy`، `restoredAt` | — | — | — |
| `deleg`، `delegOut` | JSON | — | **DEFERRED** |

**الحالات:** نشط ← `active:false` ← `removed:true`.

### 3.4 `member_hotels` — العزل — S01 — [جديد]

`member_id FK`، `hotel_id FK`، `PK(member_id, hotel_id)`. فهرس على `hotel_id`. صف واحد لكل فندق مسند، ولا صفوف = كل الفنادق.

### 3.5 `hotels` — M00 — S01

**مرجع الفرونت:** `hotel-new` و`hotel-edit` و`hotel-toggle`، و`setupWizard()` في `nav.ts`.

| الحقل | النوع | قيود | ملاحظات |
|---|---|---|---|
| `id` | TEXT | PK | **Seed:** `grand` (إعمار جراند) و`khalil` (إعمار الخليل)، وهما المعرفان في `ROUND_FB` (`domain.ts`). يُستخدمان في روابط QR (`?h=`) |
| `name` | TEXT | R | — |
| `order` | INT | — | — |
| `archived` | BOOL | — | — |
| `roundDay` | INT (0–6) أو null | — | — |
| `roundNote` | TEXT | — | — |

### 3.6 `settings` — M00 — S01

**مرجع الفرونت:** `subscribeData()` في `session.ts`، و`listsRead()` و`applyLists()`، و`perm-*`.

| `id` | المحتوى المستخدم في 01A | من يكتب |
|---|---|---|
| `roles` | `{ [role]: perms[], view:{}, hide:{}, custom:{}, names:{}, hidden:[], sopv, pv6, pv7, formsv1, formsv3, setupDone }` | `users` |
| `lists` | `{ depts:[], types:[{n,d,s}], targets:{}, kpiStart, deptEmails:{}, staff:[] }` | `users` أو `checklists` |
| `notify` | `{ escalateOn, escalateManagers, escalateTo:[], digest*: … }` | `users` أو `checklists` |
| `public` | `{ otpUrl, demoOn, demoUntil, … }`. **مقروء علناً** | `users` |
| `branding` | `{ name, logo, app, title }` | `users` |

`id TEXT PK`، `data JSONB`. الإعدادات `training` و`ministry` و`ai`: **DEFERRED**، والخادم يعيدها فارغة.

**الأقسام:** قائمة نصية في `lists.depts`. الافتراضي `DEPTS` من `training.ts`:
- المكتب الأمامي، الإشراف الداخلي، الأغذية والمشروبات، المطبخ، الهندسة والصيانة، الأمن والسلامة.

**أنواع الطلبات وSLA:** في `lists.types`، والافتراضي `REQ_TYPES`.

> **الغرف:** لا يوجد كيان غرف في الفرونت. **NEEDS CONFIRMATION.**

### 3.7 `prefs` — S01

`id = uid`، `data = { plan:{days,blocks} }`. يُقرأ ويُكتب للمستخدم نفسه فقط (`loadPrefs()` و`planForm()`).

### 3.8 `checklists` — M02 — S03

**مرجع الفرونت:** `BUILTIN_FORMS` و`seedForms()` في `accounts.ts`، و`cl-edit` و`ed-*`.

| الحقل | النوع | قيود | ملاحظات |
|---|---|---|---|
| `id` | TEXT | PK | **Seed 01A:** `f-room-check` (67)، و`f-room-detailed` (144) |
| `title`، `dept`، `owner` | TEXT | R | — |
| `kind` | TEXT | R | `room` في 01A |
| `scale` | TEXT | — | `cd` أو `cond` |
| `hotel` | TEXT | — | فارغ = كل الفنادق |
| `order` | NUM | — | — |
| `items` | JSONB | R | **مصفوفة `[group, question]` في الـ Seed**، بالترتيب نفسه. فهرس البند (`idx`) هو موضعه، **لا تُعِد ترتيبه** |
| `restricted`، `needRoom`، `archived` | BOOL | — | — |

### 3.9 `complaints` — M01 — S02

**مرجع الفرونت:**
- `complaintForm()` و`closeComplaint()` و`escalateComplaint()` في `guests.ts`.
- `paintGuest()` في `reviews.ts`.
- `foSend()` في `session.ts`.
- `ciNorm()` في `complaints.ts` للاستيراد (NEEDS CONFIRMATION).

| الحقل | النوع | قيود | ملاحظات |
|---|---|---|---|
| `id` | TEXT | PK | `c_*` |
| `hotel` → `hotel_id` | TEXT | FK, R, I | — |
| `datetime` | TEXT `YYYY-MM-DDTHH:mm` (KSA) | R, I | عمود مشتق `occurred_at TIMESTAMPTZ` (`datetime` على أنها Asia/Riyadh) لحساب SLA |
| `shift` | TEXT | — | `صباحي`، `مسائي`، `ليلي` (`shiftOf()`) |
| `room` | TEXT ≤10 | R | — |
| `ticketNo`، `bookingNo` | TEXT | — | — |
| `category` | TEXT | R | من `lists.types` |
| `dept` | TEXT | R, I | — |
| `sla` | INT دقائق | R | — |
| `description` | TEXT | R | — |
| `action` | TEXT | — | — |
| `status` | TEXT | R, I | `مفتوحة`، `متأخرة`، `مغلقة` |
| `guestSat` | TEXT | — | — |
| `score` | INT 1–5 | — | — |
| `receivedBy` | TEXT | — | — |
| `rcApology`، `rcCall` | BOOL | — | استرضاء النزيل |
| `rcComp`، `rcNote`، `rcSat` | TEXT | — | استرضاء النزيل |
| `needsInfo` | BOOL | — | — |
| `enteredOn`، `enteredBy`، `enteredByName` | — | — | الخادم |
| `fo` | BOOL | I | شكوى الاستقبال |
| `foSentAt`، `foSentBy`، `foSentByName` | — | — | — |
| `closedAt` | TIMESTAMPTZ | — | — |
| `closedEst` | BOOL | — | — |
| `closedBy`، `closedByName` | — | — | — |
| `source` | TEXT | — | `qr`، `import`، فارغ |
| `guestName`، `guestPhone`، `lang` | TEXT | — | QR |
| `gtok` | TEXT | — | سري. **لا يُعاد في `list` إلا لمن يملك `complaints`** (اقتراح: لا يُعاد أبداً) |
| `guestConfirm` | TEXT | — | `yes`، `no`، فارغ |
| `guestConfirmAt` | — | — | — |
| `guestNo` | INT | — | — |
| `guestNoAt`، `guestNoBy`، `guestNoById` | — | — | — |
| `guestNoLog` | JSONB | — | آخر 20 |
| `escalated` | BOOL | — | — |
| `escalatedAt`، `escMailAt` | — | — | — |
| `escL1At`، `escL2At` | TIMESTAMPTZ | — | **[جديد مقترح]** |
| `createdAt` | TIMESTAMPTZ | — | الخادم |

**الفهارس:** `(hotel_id, occurred_at)`، `(status, occurred_at)` لـ Job التصعيد، `(hotel_id, dept)`.

### 3.10 `audits` — الجولات — M02 — S03

**مرجع الفرونت:** `startAudit()`، `queueSummary()`، `finishAudit()`، `aud-reviewed` في `rounds.ts` و`main.ts`.

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `au_*` | PK |
| `hotel` | FK | R, I |
| `checklistId` | FK checklists | R |
| `title`، `dept`، `owner` | TEXT | — |
| `kind` | `room` | — |
| `scale` | TEXT | — |
| `role` | TEXT | — |
| `room` | TEXT | R إذا room |
| `qcType`، `complaintRef`، `bookingNo` (≤30)، `pfRoom` | TEXT | — |
| `by`، `byName` | — | R |
| `date` | DATE | I |
| `items` | JSONB `[{t,g,m,h,c?}]` | R، لقطة من القائمة وقت البدء |
| `status` | `جارية` أو `مكتملة` | R, I |
| `pct` | NUM | — |
| `pass`، `fail`، `na`، `total`، `critFail` | INT | — |
| `startedAt`، `finishedAt`، `updatedAt` | — | — |
| `reviewedAt`، `reviewedBy`، `reviewedByName` | — | — |
| `sentToDeptAt` | — | — |

### 3.11 `audit_items` (المجموعة `auditItems`) — M02 — S03

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `${auditId}_${idx}` | PK |
| `auditId` | FK audits | R, I |
| `hotel` | — | R, I |
| `idx` | INT | R، و(`auditId`, `idx`) U |
| `item`، `group` | TEXT | — |
| `result` | `مطابق`، `غير مطابق`، `لا ينطبق`، فارغ | — |
| `label` | TEXT | خيارات متعددة مفصولة بـ « · » |
| `note`، `value` | TEXT | — |
| `dept` | TEXT | — |
| `dueK` | TEXT | — |
| `photos` | TEXT[] | photo ids |
| `videos` | JSONB | — |
| `capaId` | FK capa | — |
| `updatedAt` | — | — |

### 3.12 `capa` — الإجراءات التصحيحية وملاحظات الجولات — M02/M03 — S03

**مرجع الفرونت:** `answer()`، `walkSave()`، `capaForm()`، `capaAddPhotos()`، `capaAddVideo()`، `deptReplySave()`، `cp-eff`، `wf-close`، `wf-reopen`، `close-a`، `escalateCapa()`، `/walk/reply`.

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `a_*` | PK |
| `no` | INT | R، **U** (نطاق الترقيم: NEEDS CONFIRMATION) |
| `hotel` | FK | R, I |
| `dept` | TEXT | R, I |
| `owner` | TEXT | — |
| `observation` | TEXT | R |
| `source` | TEXT | R: `جولة`، `جولة ملاحظات`، `شكوى`، `تقييم`، `متابعة` |
| `due` | DATE | I |
| `dueAt` | TIMESTAMPTZ أو فارغ | — |
| `dueK` | TEXT | — |
| `status` | `مفتوحة` أو `مغلقة` | R, I |
| `createdAt` | — | — |
| `closedAt` | — | — |
| `closedBy` | — | — |
| `closedHow` | TEXT | — |
| `verifiedByName` | — | — |
| `auto` | BOOL | — |
| `auditId` | FK audits | I |
| `auditItem` | FK audit_items | — |
| `inspector`، `inspectorName` | — | — |
| `walkId` | FK walks | I |
| `wn` | INT | — |
| `desc`، `loc`، `room`، `pos`، `place`، `area`، `ftype` | TEXT | — |
| `photos` | TEXT[] | — |
| `videos` | JSONB | — |
| `by`، `date` | — | — |
| `afterPhotos` | TEXT[] | — |
| `afterVideos` | JSONB | — |
| `afterAt`، `afterBy`، `afterByName` | — | — |
| `deptStatus` | `تم` أو `جاري` | — |
| `deptNote` (≤300)، `deptEta`، `deptAt`، `deptBy` | — | — |
| `verifiedAt`، `verifiedBy`، `effective` | — | — |
| `reopenOf` | FK capa | — |
| `escalatedAt`، `escMailAt` | — | — |

**القيود والفهارس:**
- `CHECK (deptStatus <> 'جاري' OR deptEta IS NOT NULL)`.
- فهارس `(hotel_id, status, due)` و`(hotel_id, dept, status)`.

> حقول مؤجلة قد تصل من الكود القديم، تُحفظ في `data` ولا يُعتمد عليها: `observationPro` (AI)، `rcaLinked`، `sopUpd`، `aiRef`.

### 3.13 `walks` — جولات الملاحظات — M02/M03 — S03

**مرجع الفرونت:** `walkNewForm()`، و`walkSendGo()` لحقل `sent`، و`walk-del`.

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `wk_*` | PK |
| `hotel` | — | R, I |
| `title`، `date` | — | R |
| `by`، `byName` | — | R |
| `status` | `جارية` أو `مكتملة` | — |
| `createdAt` | — | — |
| `sent` | JSONB `{ [dept]: {at,to} }` | — |

### 3.14 `walk_links` — رابط القسم — S03 — [جديد، كان `walkLinks`]

| الحقل | النوع | قيود |
|---|---|---|
| `token` | CHAR(32) hex | PK |
| `walk_id` | FK | R |
| `dept` | — | R |
| `hotel_id` | — | R |
| `created_by` | — | — |
| `created_at` | — | — |
| `expires_at` | = +45 يوماً | R, I |
| `revoked_at` | — | — |

### 3.15 `reviews` — M04 — S04

**مرجع الفرونت:** `reviewForm()` في `guests.ts`، و`reply-r`، و`rv-delsel`، و`rvXlsx()`.

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `r_*` | PK |
| `hotel` | FK | R, I |
| `platform` | TEXT | R |
| `date` | DATE | R, I |
| `stars` | INT 1–5 | R |
| `score`، `scoreMax` | NUM | — |
| `note`، `item` | TEXT | — |
| `bookingNo`، `guest`، `room` | TEXT | — |
| `replied`، `contacted` | BOOL | — |
| `contactOn` | DATE | — |
| `responder`، `fuResult`، `fuNote` | TEXT | — |
| `newStars` | INT | — |
| `fuPhotos` | TEXT[] | NEEDS CONFIRMATION |
| `enteredOn`، `enteredBy`، `enteredByName` | — | — |
| `source` | `excel` أو فارغ | — |
| `importBatch` | FK import_batches | [جديد] |
| `dupKey` | TEXT | **I** [جديد]، لكشف التكرار |

### 3.16 `import_batches` — S04 — [جديد]

| الحقل | قيود |
|---|---|
| `id` | PK |
| `kind` | `reviews` |
| `file_name` | — |
| `by` | — |
| `at` | — |
| `total`، `saved`، `duplicates`، `invalid` | — |
| `report` | JSONB (نتيجة كل صف) |

### 3.17 `photos` — الأدلة — M00 — S01

**مرجع الفرونت:** `save()` في `session.ts` (مخزن الملفات)، و`vidStore()` في `rounds.ts`.

| الحقل | النوع | قيود |
|---|---|---|
| `id` | `ph_*`، `vd_*_k` | PK |
| `hotel` | — | R, I |
| `kind` | — | `before`، `after`، `guest-reply`، `vchunk`، `vposter`، فارغ (صورة بند جولة) |
| `capaId`، `walkId`، `auditId`، `reviewId` | — | I |
| `vid`، `i` | — | لأجزاء الفيديو |
| `r2` | BOOL | — |
| `sz` | INT | — |
| `storage_key` | TEXT | [جديد] |
| `createdAt`، `by` | — | — |

المحتوى نفسه في مخزن الملفات، وليس في قاعدة البيانات.

### 3.18 `audit_log` — M00 — S01 — [جديد، يحل محل `logs`]

| الحقل | قيود |
|---|---|
| `id` | PK |
| `at` | I |
| `actor_uid` | I |
| `actor_name` | — |
| `col` | — |
| `doc_id` | I |
| `action` | — |
| `changed_fields` | TEXT[] |
| `hotel_id` | — |
| `ip`، `ua` | — |
| `summary` | — |

يُعرض للفرونت بشكل `logs`.

### 3.19 مجموعات صفحة «يومي» — NEEDS CONFIRMATION

| المجموعة | الشكل | مرجع الفرونت |
|---|---|---|
| `tasks` | `{date, key, done, by}` | — |
| `priorities` | — | — |
| `dayclose` | `{date, …}` | `close-day` |
| `mytasks` | `{owner, …}` | — |

مستند حر لكل مجموعة. صلاحية `day`، و`mytasks` للمالك فقط.

### 3.20 تقنية (بدون واجهة)

| الجدول | الحقول | الغرض |
|---|---|---|
| `rate_limits` | `key PK`، `window_start`، `count` | Rate limiting، أو Redis |
| `tombstones` | `col`، `id`، `deleted_at` | لـ `op:"changes"` إن لم يُستخدم `deleted_at` |

---

## 4. ما لا يُنشأ في 01A

لا تُنشأ جداول لـ:
`courtesy`، `inhouse`، `msgjobs`، `msgtpl`، `extcomplaints`، `surveys`، `trainings`، `trplan`، `trreports`، `devreq`، `docs`، `docfiles`، `schedules`، `workorders`، `rca`، `incidents`، `lostfound`، `suppliers`، `compliance`، `pubreports` (NEEDS CONFIRMATION)، `ailog`، `reviewLog` (NEEDS CONFIRMATION مع مؤشر `pf`)، `resetRequests`، `demoVisits`، `usage`، `avLinks` (NEEDS CONFIRMATION).

---

## 5. Seed الإنتاج

| البيانات | المصدر |
|---|---|
| `hotels` | `grand`، `khalil` |
| `settings/lists` | `depts` و`types` بالقيم الافتراضية. `kpiStart` يحدده العميل |
| `settings/roles` | `{ setupDone:true, formsv1:true, formsv3:true, sopv:true, pv2…pv7:true }`. الفرونت يشغّل ترحيلات قديمة عند أول دخول لمسؤول النظام إذا غابت هذه العلامات (`migrateRoles*()` و`seedForms()` و`setupWizard()` في `accounts.ts` و`nav.ts`). **مهمة تحقق في S01:** راجع شروط كل ترحيل، وثبّت العلامات المطلوبة حتى لا تتغير صلاحيات العضويات تلقائياً |
| `settings/roles.hide` | إخفاء الصفحات المؤجلة لكل عضوية (قسم 13 في الوثيقة الأساسية) |
| `checklists` | القائمتان فقط |
| `members` | مسؤول النظام الأول |

> **تنبيه:** `seedForms()` في الفرونت ينشئ القوائم الخمس عند أول دخول لـ `admin` إذا لم تكن علامة `formsv1` موجودة. ضع العلامة في الـ Seed، أو ارفض كتابة القوائم المؤجلة من الخادم.

---

## 6. البيانات الإنتاجية الحالية لدى العميل

العميل يعمل حالياً على النظام القديم بفندقين (ص5، ص6)، وفيه بيانات تشغيلية: شكاوى، جولات، إجراءات، تقييمات، صور. **نقلها متطلب منفصل يحتاج:**
1. استلام تصدير رسمي من العميل. النظام القديم فيه تصدير JSON (`backup` و`importData()` يقبلان نفس الشكل `{ [collection]: { [id]: doc } }`).
2. تحديد المجموعات المنقولة (01A فقط).
3. نقل الصور من المخزن القديم.
4. تحقق بالمطابقة: عدد السجلات ومجاميع المؤشرات قبل النقل وبعده.

**الحالة:** NEEDS CONFIRMATION. لا يبدأ قبل اعتماد إدارة المشروع.
