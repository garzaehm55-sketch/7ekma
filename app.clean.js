const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
const SHAM_CASH_ACCOUNT = 'YOUR_SHAM_CASH_ACCOUNT';

const demoMode = SUPABASE_URL.includes('YOUR_PROJECT') || SUPABASE_ANON_KEY.includes('YOUR_ANON_KEY');
const supabase = demoMode ? null : window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CATEGORIES = {
  all: 'الكل',
  books: 'الكتب',
  motivation: 'التحفيز',
  courses: 'الكورسات',
  resources: 'المصادر'
};

const PRODUCTS = [
  { id: 'book-mind', title: 'فن بناء العقلية القوية', category: 'books', format: 'PDF', price: 18000, colors: ['#5636a6', '#d35a91'] },
  { id: 'book-success', title: 'من الفوضى إلى وضوح الأهداف', category: 'books', format: 'PDF', price: 22000, colors: ['#263b80', '#5c76bc'] },
  { id: 'motivation-daily', title: 'خطواتك اليومية نحو الإنجاز', category: 'motivation', format: 'سلسلة فيديو', price: 15000, colors: ['#a13d2e', '#e08a44'] },
  { id: 'motivation-focus', title: 'كيف تحافظ على شغفك؟', category: 'motivation', format: 'فيديو', price: 20000, colors: ['#66349a', '#b95b91'] },
  { id: 'course-growth', title: 'دورة التنمية البشرية المتكاملة', category: 'courses', format: 'دورة فيديو', price: 45000, colors: ['#8a3a20', '#d7a53d'] },
  { id: 'course-productivity', title: 'إدارة الوقت والإنتاجية', category: 'courses', format: 'سلسلة دروس', price: 35000, colors: ['#155f70', '#42a783'] },
  { id: 'resource-planner', title: 'منظم التخطيط الأسبوعي', category: 'resources', format: 'ملف PDF', price: 5000, colors: ['#286a55', '#68bd88'] },
  { id: 'resource-workbook', title: 'دفتر تمارين بناء العادات', category: 'resources', format: 'كراسة عمل', price: 12000, colors: ['#2e4d91', '#6888c7'] }
];

const catalog = document.querySelector('#catalog');
const tabs = document.querySelector('#categoryTabs');
const purchaseDialog = document.querySelector('#purchaseDialog');
const authDialog = document.querySelector('#authDialog');
let selectedProduct = null;

function validateCategory(value) {
  return Object.prototype.hasOwnProperty.call(CATEGORIES, value) ? value : 'all';
}

function getCategoryFromUrl() {
  return validateCategory(new URLSearchParams(location.search).get('cat') || 'all');
}

function renderTabs() {
  if (!tabs) return;
  tabs.innerHTML = Object.entries(CATEGORIES).map(([key, label]) =>
    `<button class="tab" type="button" data-category="${key}">${label}</button>`
  ).join('');
}

function updateActiveTab(category) {
  if (!tabs) return;
  tabs.querySelectorAll('[data-category]').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.category === category);
  });
}

function renderCatalog(category) {
  if (!catalog) return;
  const safeCategory = validateCategory(category);
  const visible = safeCategory === 'all'
    ? PRODUCTS
    : PRODUCTS.filter(product => product.category === safeCategory);

  updateActiveTab(safeCategory);

  if (!visible.length) {
    catalog.innerHTML = '<p class="notice">لا توجد منتجات في هذا التصنيف حالياً.</p>';
    return;
  }

  catalog.innerHTML = visible.map(product => `
    <article class="card">
      <div class="cover" style="--cover-a:${product.colors[0]};--cover-b:${product.colors[1]}">${product.title}</div>
      <div class="card-body">
        <div class="badges">
          <span class="badge">${CATEGORIES[product.category]}</span>
          <span class="badge">${product.format}</span>
        </div>
        <h3>${product.title}</h3>
        <div class="price">${product.price.toLocaleString('ar-SY')} ل.س</div>
        <div class="actions">
          <button class="primary-button" type="button" data-buy="${product.id}">شراء عبر شام كاش</button>
          <button class="secondary-button" type="button" data-open="${product.id}">فتح المحتوى (بعد الموافقة)</button>
        </div>
      </div>
    </article>
  `).join('');
}

function setCategory(category) {
  const safeCategory = validateCategory(category);
  const url = new URL(location.href);
  if (safeCategory === 'all') url.searchParams.delete('cat');
  else url.searchParams.set('cat', safeCategory);
  history.replaceState({}, '', url);
  renderCatalog(safeCategory);
}

function openPurchase(productId) {
  selectedProduct = PRODUCTS.find(product => product.id === productId);
  if (!selectedProduct || !purchaseDialog) return;

  document.querySelector('#purchaseTitle').textContent = selectedProduct.title;
  document.querySelector('#shamAccount').textContent = SHAM_CASH_ACCOUNT;
  document.querySelector('#purchaseAmount').textContent = `${selectedProduct.price.toLocaleString('ar-SY')} ل.س`;
  document.querySelector('#txid').value = '';
  document.querySelector('#txidError').textContent = '';
  purchaseDialog.showModal();
}

async function openContent(productId) {
  if (demoMode) {
    alert('المحتوى تجريبي: سيصبح متاحاً بعد الاعتماد عند ربط Supabase.');
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    authDialog?.showModal();
    return;
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/open-content`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ productId })
  });

  const result = await response.json();
  if (!response.ok) {
    alert(result.error || 'المحتوى غير متاح بعد');
    return;
  }
  window.open(result.url, '_blank', 'noopener,noreferrer');
}

if (tabs) {
  tabs.addEventListener('click', event => {
    const tab = event.target.closest('[data-category]');
    if (tab) setCategory(tab.dataset.category);
  });
}

if (catalog) {
  catalog.addEventListener('click', event => {
    const buy = event.target.closest('[data-buy]');
    const open = event.target.closest('[data-open]');
    if (buy) openPurchase(buy.dataset.buy);
    if (open) openContent(open.dataset.open);
  });
}

const closeModalButton = document.querySelector('[data-close-modal]');
closeModalButton?.addEventListener('click', () => purchaseDialog?.close());

const closeAuthButton = document.querySelector('[data-close-auth]');
closeAuthButton?.addEventListener('click', () => authDialog?.close());

const purchaseForm = document.querySelector('#purchaseForm');
purchaseForm?.addEventListener('submit', async event => {
  event.preventDefault();

  const txid = document.querySelector('#txid').value.trim();
  const error = document.querySelector('#txidError');
  const submitButton = purchaseForm.querySelector('.primary-button');

  if (!/^.{6,64}$/u.test(txid)) {
    error.textContent = 'رقم العملية مطلوب وبطول بين 6 و64 خانة.';
    return;
  }
  if (!selectedProduct) return;

  submitButton.disabled = true;
  submitButton.textContent = 'جارٍ إرسال الطلب...';

  if (demoMode) {
    await new Promise(resolve => setTimeout(resolve, 600));
    submitButton.disabled = false;
    submitButton.textContent = 'إرسال طلب الشراء';
    purchaseDialog.close();
    alert(`تم تسجيل الطلب تجريبياً: ${selectedProduct.title}`);
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    submitButton.disabled = false;
    submitButton.textContent = 'إرسال طلب الشراء';
    authDialog?.showModal();
    return;
  }

  const { error: insertError } = await supabase.from('purchase_requests').insert({
    product_id: selectedProduct.id,
    txid,
    amount: selectedProduct.price,
    status: 'pending'
  });

  submitButton.disabled = false;
  submitButton.textContent = 'إرسال طلب الشراء';
  if (insertError) {
    error.textContent = insertError.code === '23505'
      ? 'رقم العملية مستخدم مسبقاً.'
      : 'تعذر إرسال الطلب، حاول مرة أخرى.';
    return;
  }

  purchaseDialog.close();
  alert('تم إرسال طلب الشراء وهو قيد المراجعة.');
});

const authButton = document.querySelector('#authButton');
authButton?.addEventListener('click', async () => {
  if (demoMode) {
    authDialog?.showModal();
    return;
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    await supabase.auth.signOut();
    authButton.textContent = 'تسجيل الدخول';
  } else {
    authDialog?.showModal();
  }
});

const authForm = document.querySelector('#authForm');
authForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const email = document.querySelector('#email').value.trim();
  if (demoMode) {
    document.querySelector('#authStatus').textContent = 'وضع المعاينة: ربط تسجيل الدخول بعد إعداد Supabase.';
    return;
  }
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname }
  });
  document.querySelector('#authStatus').textContent = error
    ? 'تعذر إرسال الرابط.'
    : 'تم إرسال رابط الدخول إلى بريدك الإلكتروني.';
});

if (supabase) {
  supabase.auth.onAuthStateChange((_, session) => {
    if (authButton) authButton.textContent = session ? 'تسجيل الخروج' : 'تسجيل الدخول';
  });
}

renderTabs();
renderCatalog(getCategoryFromUrl());

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
