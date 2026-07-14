# لوحة الرسم 🎨 — Canvas

تطبيق رسم يعمل بالكامل داخل المتصفح — بدون أي مكتبات أو خطوة بناء. ارسم بالفرشاة، أضف أشكالاً، املأ المناطق بالألوان، وتراجع/أعد، ثم احفظ لوحتك كصورة PNG. الواجهة بالكامل باللغة العربية (من اليمين إلى اليسار).

A browser-based drawing / paint app — no build step, no dependencies. Fully Arabic (right-to-left) interface.

## اللعب / Use it

منشور عبر GitHub Pages — افتح رابط الصفحة الخاص بهذا المستودع.
Deployed via GitHub Pages — open the Pages URL for this repo.

## الميزات / Features

- **أدوات**: فرشاة، ممحاة، خط، مستطيل، دائرة، تعبئة (دلو).
- **ألوان**: لوحة ألوان جاهزة + منتقي لون مخصّص.
- **حجم الفرشاة** قابل للتعديل.
- **تراجع / إعادة** (أو `Ctrl+Z` / `Ctrl+Y`).
- **مسح** الكل و**حفظ** اللوحة كصورة PNG.
- يعمل بالفأرة وباللمس، ويحافظ على الرسم عند تغيير حجم النافذة.

## التشغيل محلياً / Run locally

```bash
python -m http.server 8000
# ثم افتح http://localhost:8000
```

## النشر / Deploy

الدفع إلى `main` يشغّل سير عمل GitHub Actions في `.github/workflows/deploy.yml`، الذي ينشر الموقع الثابت على GitHub Pages.
