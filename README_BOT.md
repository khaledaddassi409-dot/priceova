# بوت تحديث العروض التلقائي — Priceova Deal Bot 🤖

سكربت Python خفيف يسحب أحدث العروض من خلاصات RSS (مثل Slickdeals أو أي خلاصة تضيفها في `RSS_FEEDS`)، ويمنع التكرار، ويصيغها بالعربية عبر **Gemini API** (أو عبر محلل محلي بديل تلقائياً عند عدم ضبط المفتاح)، ثم يحدّث ملف `deals.json` في جذر المشروع بأمان.

---

## 1. تثبيت المكتبات المطلوبة

من داخل مجلد المشروع الرئيسي (`PRICEOVA`) نفّذ الأمر التالي:

```bash
pip install -r bot/requirements.txt
```

> **ملاحظة:** إذا لم ترغب في استخدام Gemini API حالياً، يمكنك الاكتفاء بـ `feedparser` و`requests` وسيتولى المحلل المحلي البديل استخراج السعر والفئة والمنطقة تلقائياً دون أخطاء.

---

## 2. تشغيل البوت يدوياً للتجربة (مرة واحدة)

### أ) التشغيل المباشر بالوضع المحلي (بدون مفتاح Gemini):
```bash
python bot/deal_bot.py
```

### ب) التشغيل مع تفعيل Gemini API لصياغة عربية احترافية:
على **Windows PowerShell**:
```powershell
$env:GEMINI_API_KEY="ضع_مفتاح_جيميني_هنا"
python bot/deal_bot.py
```

على **Linux / macOS**:
```bash
export GEMINI_API_KEY="ضع_مفتاح_جيميني_هنا"
python bot/deal_bot.py
```

بعد التشغيل سيظهر ملف `deals.json` في المجلد الرئيسي محدثاً بالعروض الجديدة.

---

## 3. جدولة البوت تلقائياً مجاناً عبر GitHub Actions

يمكنك تشغيل البوت مجاناً كل **6 ساعات** ليقوم بتحديث `deals.json` ودفع التغييرات إلى المستودع تلقائياً:

1. ارفع مشروع `PRICEOVA` إلى مستودع GitHub.
2. (اختياري) لإضافة مفتاح Gemini: من المستودع انتقل إلى **Settings → Secrets and variables → Actions → New repository secret** وأضف سراً باسم `GEMINI_API_KEY`.
3. أنشئ ملفاً داخل المستودع بالمسار `.github/workflows/update-deals.yml` بالمحتوى التالي:

```yaml
name: Update Priceova Deals

on:
  schedule:
    # يعمل تلقائياً كل 6 ساعات
    - cron: '0 */6 * * *'
  workflow_dispatch: # يتيح لك التشغيل اليدوي من تبويب Actions

permissions:
  contents: write

jobs:
  update-deals:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: pip install -r bot/requirements.txt

      - name: Run Priceova deal bot
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
        run: python bot/deal_bot.py

      - name: Commit and push updated deals.json
        run: |
          git config user.name "priceova-bot"
          git config user.email "bot@priceova.local"
          git add deals.json
          git diff --cached --quiet || (git commit -m "chore: update deals.json via bot" && git push)
```

---

## 4. تخصيص خلاصات RSS

افتح ملف `bot/deal_bot.py` وعدّل القائمة `RSS_FEEDS` في أعلى الملف لإضافة أي خلاصة RSS جديدة مع تحديد `default_region` (`all`, `gulf`, `europe`, `usa`) و`default_currency` (`USD`, `EUR`, `SAR`).
