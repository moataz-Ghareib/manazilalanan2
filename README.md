# مشروع 117 · منازل العنان

موقع مشروع 117 (حي الروضة، جدة): HTML + Tailwind + JavaScript، بدون Next.js.

| الرابط | الصفحة |
|---|---|
| `/` | الرئيسية |
| `/units` | الشقق والمقارنة |
| `/units/a` `/units/b` `/units/c` `/units/d` `/units/roof` | صفحة لكل شقة |
| `/financing` | التمويل وحاسبة القسط |
| `/location` | الموقع |
| `/about` | عن الشركة |
| `/contact` | احجز معاينة |
| `/short` | النسخة المختصرة (صفحة واحدة) |

## التشغيل محليًا

```bash
npm install
npm run build     # يبني الصفحات في site/
npm run preview   # http://localhost:4117
```

لا تفتح ملفات `src/` مباشرة: هي قوالب. ولا تستخدم Live Server على المجلد كله.

## تعديل المحتوى

- الأسعار والمساحات وبيانات التواصل: `src/data.json`
- الصفحات: `src/pages/` والنسخة المختصرة `src/standalone/short.html`
- الهيدر والفوتر: `src/layout.html`، وصفحة الشقة: `src/unit.html`
- التصميم: `src/input.css`، والحركة: `src/js/main.js`

بعد أي تعديل: `npm run build`.

## النشر على Vercel

الإعدادات في `vercel.json` (يبني تلقائيًا وينشر مجلد `site`). كل رفع على `main` يُنشر تلقائيًا.

## قبل الإطلاق

- رقم ترخيص الإعلان: مكانه في الفوتر (`src/layout.html`).
- عند ربط دومين: ضع رابطه في `siteUrl` داخل `src/data.json`.
