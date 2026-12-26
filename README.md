# حكمة — متجر رقمي RTL

مشروع PWA عربي ثابت بـ HTML/CSS/JavaScript وSupabase.

## التشغيل المحلي

لا يحتاج المشروع إلى Node.js. استخدم خادم ملفات ثابتة، مثلاً:

```powershell
python -m http.server 4173
```

ثم افتح `http://localhost:4173`.

## إعداد Supabase

1. أنشئ مشروعاً في Supabase وفعّل Email Auth.
2. نفذ [`sql/schema.sql`](sql/schema.sql) في SQL Editor.
3. استبدل القيم الوهمية في `app.js` و`admin/admin.js` وبملف `.env.example` مرجعياً.
4. أنشئ Storage bucket باسم `digital-content` كـ private وارفع ملفات PDF والفيديو داخله.
5. أضف مسارات المنتجات إلى جدول `products` و`storage_path`، مثلاً `pdfs/book.pdf`.
6. انشر Edge Functions:

```bash
supabase functions deploy open-content
supabase functions deploy review-request
```

ضع الأسرار فقط في لوحة Supabase: `SUPABASE_SERVICE_ROLE_KEY` و`SIGNED_URL_TTL_SECONDS`.

## الإدارة

افتح `/admin/` وسجّل دخول مستخدم موجود. اجعل `profiles.is_admin` للمستخدم يساوي `true` من SQL Editor أو Console محمي، ولا تعرض مفتاح service_role في الواجهة.

## سلامة الطلبات

- يُنشأ طلب الشراء بحالة `pending` فقط عبر RLS.
- عمود `txid` له قيد فريد في قاعدة البيانات.
- اعتماد الطلب أو رفضه يحدث فقط عبر Edge Function والتحقق من is_admin.
- المحتوى متاح فقط عبر `open-content` بعد التحقق من طلب معتمد ورابط موقّع قصير العمر.

## تصفية الروابط

يدعم المتجر: `?cat=all` أو `?cat=books` أو `?cat=motivation` أو `?cat=skills` أو `?cat=hrd`. أي قيمة أخرى تُعامل كـ `all`.
