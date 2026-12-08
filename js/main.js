// ============================================================
// ZAURE - Complete Main JavaScript File
// ============================================================

// ============================================================
// FIX GOOGLE DRIVE IMAGE URLS
// ============================================================
function fixDriveUrl(url) {
  if (!url) return url;
  const s = String(url);
  const uc = s.match(/drive\.google\.com\/uc\?id=([A-Za-z0-9_-]+)/);
  if (uc) return `https://lh3.googleusercontent.com/d/${uc[1]}=w1600`;
  const file = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
  if (file) return `https://lh3.googleusercontent.com/d/${file[1]}=w1600`;
  const thumb = s.match(/drive\.google\.com\/thumbnail\?id=([A-Za-z0-9_-]+)/);
  if (thumb) return `https://lh3.googleusercontent.com/d/${thumb[1]}=w1600`;
  return url;
}
window.fixDriveUrl = fixDriveUrl;

// ============================================================
// SITE-WIDE TRANSLATION BOOTSTRAP
// ============================================================
(function initTranslate() {
  if (window.translate) return;

  const script = document.createElement('script');
  script.src = 'https://cdn.staticfile.net/translate.js/3.18.66/translate.js';
  script.onload = function () {
    translate.language.setLocal('english');
    translate.service.use('client.edge');
    translate.listener.start();
    translate.selectLanguageTag.show = false;

    const savedLang = localStorage.getItem('zaure_lang');
    if (savedLang && savedLang !== 'english') {
      translate.changeLanguage(savedLang);
    }

    translate.execute();
  };
  document.head.appendChild(script);
})();

// ============================================================
// PROFILE LANGUAGE SWITCHER
// ============================================================
(function initLanguageSwitcher() {
  document.addEventListener('DOMContentLoaded', function () {
    const container = document.getElementById('languageSelect');
    if (!container) return;

    const trigger = document.getElementById('languageTrigger');
    const optionsList = document.getElementById('languageOptions');
    if (!trigger || !optionsList) return;

    const languageMap = {
      'English': 'english',
      'Arabic':  'arabic',
      'Hausa':   'hausa',
      'Fulani':  'ff',
      'Yoruba':  'yoruba',
      'Igbo':    'igbo'
    };

    function renderOptions() {
      optionsList.innerHTML = Object.entries(languageMap)
        .map(([name, code]) => `<li data-lang="${code}" data-name="${name}">${name}</li>`)
        .join('');

      optionsList.querySelectorAll('li').forEach(li => {
        li.addEventListener('click', function () {
          const code = this.dataset.lang;
          const name = this.dataset.name;
          trigger.querySelector('span').textContent = name;
          container.classList.remove('active');
          localStorage.setItem('zaure_lang', code);

          if (window.translate && typeof translate.changeLanguage === 'function') {
            if (code === 'english') {
              if (typeof translate.reset === 'function') {
                translate.reset();
              } else {
                translate.changeLanguage('english');
              }
            } else {
              translate.changeLanguage(code);
            }
          } else {
            console.warn('translate.changeLanguage not available yet.');
          }
        });
      });
    }

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      container.classList.toggle('active');
    });

    document.addEventListener('click', function (e) {
      if (!container.contains(e.target)) container.classList.remove('active');
    });

    const saved = localStorage.getItem('zaure_lang');
    if (saved) {
      const match = Object.entries(languageMap).find(([_, code]) => code === saved);
      if (match) trigger.querySelector('span').textContent = match[0];
    }

    renderOptions();
  });
})();

// ============================================================
// DEVICE DETECTION
// ============================================================
function detectDevice() {
  const isMobile = window.innerWidth < 1024;
  document.body.classList.remove('device-mobile', 'device-desktop');
  document.body.classList.add(isMobile ? 'device-mobile' : 'device-desktop');
}
detectDevice();
window.addEventListener('resize', detectDevice);

// ============================================================
// THEME MANAGEMENT
// ============================================================
function initTheme() {
  const storedTheme = localStorage.getItem('zaure_theme') || 'light';
  document.documentElement.setAttribute('data-theme', storedTheme);

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.innerHTML = storedTheme === 'dark'
      ? '<i class="fas fa-sun"></i>'
      : '<i class="fas fa-moon"></i>';
  }

  const darkModeToggle = document.getElementById('darkModeToggle');
  if (darkModeToggle) {
    if (storedTheme === 'dark') darkModeToggle.classList.add('active');
    else darkModeToggle.classList.remove('active');
  }
}

window.toggleTheme = function() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('zaure_theme', next);

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.innerHTML = next === 'dark'
      ? '<i class="fas fa-sun"></i>'
      : '<i class="fas fa-moon"></i>';
  }

  const darkModeToggle = document.getElementById('darkModeToggle');
  if (darkModeToggle) {
    if (next === 'dark') darkModeToggle.classList.add('active');
    else darkModeToggle.classList.remove('active');
  }
};

// ============================================================
// USER MANAGEMENT
// ============================================================
let currentUser = null;

function getCurrentUser() {
  if (currentUser) return currentUser;
  const saved = localStorage.getItem('zaure_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      return currentUser;
    } catch (e) {}
  }
  return null;
}

function loadUser() {
  const saved = localStorage.getItem('zaure_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      renderUserArea();
      return true;
    } catch (e) { return false; }
  }
  return false;
}

function signupUser(name, phone, state) {
  currentUser = {
    id: Date.now(),
    name: name,
    phone: phone,
    state: state,
    joined: new Date().toISOString()
  };
  localStorage.setItem('zaure_user', JSON.stringify(currentUser));
  renderUserArea();
  updateFavoriteBadge();
  return currentUser;
}

function updateUserProfile(data) {
  const user = getCurrentUser();
  if (!user) return { error: 'Not logged in' };

  const updatedUser = { ...user, ...data };
  localStorage.setItem('zaure_user', JSON.stringify(updatedUser));
  currentUser = updatedUser;
  renderUserArea();
  return updatedUser;
}

// ============================================================
// RENDER USER AREA
// ============================================================
function renderUserArea() {
  const headerUserArea = document.getElementById('headerUserArea');
  if (!headerUserArea) return;

  const user = getCurrentUser();
  if (user && user.name) {
    headerUserArea.innerHTML = `
      <a href="/profile.html" class="user-greeting">
        <i class="fas fa-user-circle"></i> ${user.name.split(' ')[0]}
      </a>
    `;
  } else {
    headerUserArea.innerHTML = `
      <div class="avatar" id="userAvatar" onclick="openSignup()">ZA</div>
    `;
  }
}

window.openSignup = function() {
  const modal = document.getElementById('signupModal');
  if (modal) modal.classList.add('active');
};

// ============================================================
// SIGNUP MODAL
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
  const signupModal = document.getElementById('signupModal');
  const closeSignupModalBtn = document.getElementById('closeSignupModalBtn');
  const signupForm = document.getElementById('signupForm');

  if (closeSignupModalBtn) {
    closeSignupModalBtn.addEventListener('click', () => signupModal.classList.remove('active'));
  }
  if (signupModal) {
    signupModal.addEventListener('click', (e) => {
      if (e.target === signupModal) signupModal.classList.remove('active');
    });
  }
  if (signupForm) {
    signupForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const name = document.getElementById('signupName').value.trim();
      const phone = document.getElementById('signupPhone').value.trim();
      const state = document.getElementById('signupState').value;
      const termsChecked = document.getElementById('termsCheckbox')?.checked;

      if (name && phone && state && termsChecked) {
        signupUser(name, phone, state);
        signupModal.classList.remove('active');
        signupForm.reset();
        renderUserArea();
        updateFavoriteBadge();
      } else {
        alert('Please fill all fields and accept the terms.');
      }
    });
  }
});

// ============================================================
// CUSTOM STATE DROPDOWN
// ============================================================
const nigerianStates = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT',
  'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi',
  'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
];

const NEIGHBOR_STATES = {
  'Abia': ['Imo', 'Anambra', 'Rivers', 'Akwa Ibom', 'Ebonyi'],
  'Adamawa': ['Borno', 'Gombe', 'Taraba'],
  'Akwa Ibom': ['Cross River', 'Abia', 'Rivers'],
  'Anambra': ['Delta', 'Edo', 'Enugu', 'Imo', 'Kogi', 'Rivers'],
  'Bauchi': ['Gombe', 'Plateau', 'Kaduna', 'Kano', 'Jigawa', 'Taraba'],
  'Bayelsa': ['Delta', 'Rivers'],
  'Benue': ['Kogi', 'Nasarawa', 'Taraba', 'Cross River', 'Enugu'],
  'Borno': ['Adamawa', 'Gombe', 'Yobe'],
  'Cross River': ['Benue', 'Akwa Ibom', 'Abia'],
  'Delta': ['Edo', 'Ondo', 'Anambra', 'Bayelsa', 'Rivers'],
  'Ebonyi': ['Abia', 'Enugu', 'Benue', 'Cross River'],
  'Edo': ['Kogi', 'Ondo', 'Delta', 'Anambra'],
  'Ekiti': ['Kwara', 'Kogi', 'Ondo', 'Osun'],
  'Enugu': ['Anambra', 'Ebonyi', 'Benue', 'Kogi'],
  'FCT': ['Niger', 'Kogi', 'Nasarawa', 'Kaduna'],
  'Gombe': ['Bauchi', 'Borno', 'Adamawa', 'Taraba', 'Yobe'],
  'Imo': ['Abia', 'Anambra', 'Rivers', 'Delta'],
  'Jigawa': ['Kano', 'Bauchi', 'Yobe', 'Katsina'],
  'Kaduna': ['Kano', 'Katsina', 'Niger', 'Plateau', 'Nasarawa', 'Zamfara', 'FCT'],
  'Kano': ['Kaduna', 'Katsina', 'Jigawa', 'Bauchi'],
  'Katsina': ['Kano', 'Kaduna', 'Jigawa', 'Zamfara'],
  'Kebbi': ['Niger', 'Zamfara', 'Sokoto'],
  'Kogi': ['Niger', 'Nasarawa', 'Benue', 'Enugu', 'Anambra', 'Edo', 'Ondo', 'Ekiti', 'Kwara', 'FCT'],
  'Kwara': ['Niger', 'Kogi', 'Ekiti', 'Osun', 'Oyo'],
  'Lagos': ['Ogun', 'Oyo'],
  'Nasarawa': ['Kaduna', 'Plateau', 'Benue', 'Kogi', 'FCT'],
  'Niger': ['Kaduna', 'Zamfara', 'Kebbi', 'Kwara', 'Kogi', 'FCT'],
  'Ogun': ['Lagos', 'Oyo', 'Osun', 'Ondo'],
  'Ondo': ['Ogun', 'Osun', 'Ekiti', 'Kogi', 'Edo', 'Delta'],
  'Osun': ['Ogun', 'Oyo', 'Kwara', 'Ekiti', 'Ondo'],
  'Oyo': ['Kwara', 'Ogun', 'Osun', 'Lagos'],
  'Plateau': ['Kaduna', 'Nasarawa', 'Bauchi', 'Taraba'],
  'Rivers': ['Bayelsa', 'Delta', 'Imo', 'Abia', 'Akwa Ibom'],
  'Sokoto': ['Kebbi', 'Zamfara', 'Niger'],
  'Taraba': ['Adamawa', 'Borno', 'Gombe', 'Bauchi', 'Plateau', 'Nasarawa', 'Benue'],
  'Yobe': ['Borno', 'Gombe', 'Jigawa', 'Bauchi'],
  'Zamfara': ['Sokoto', 'Kebbi', 'Niger', 'Kaduna', 'Katsina']
};

function initStateDropdown() {
  const selectContainer = document.getElementById('stateSelect');
  if (!selectContainer) return;

  const trigger = document.getElementById('stateTrigger');
  const dropdown = document.getElementById('stateDropdown');
  const searchInput = document.getElementById('stateSearchInput');
  const optionsList = document.getElementById('stateOptionsList');
  const hiddenInput = document.getElementById('signupState');

  if (!trigger || !dropdown || !searchInput || !optionsList || !hiddenInput) return;

  function renderOptions(filter = '') {
    const filtered = nigerianStates.filter(state =>
      state.toLowerCase().includes(filter.toLowerCase())
    );
    optionsList.innerHTML = filtered.map(state =>
      `<li data-value="${state}">${state}</li>`
    ).join('');

    optionsList.querySelectorAll('li').forEach(li => {
      li.addEventListener('click', function() {
        const selected = this.dataset.value;
        hiddenInput.value = selected;
        trigger.querySelector('span').textContent = selected;
        selectContainer.classList.remove('active');
        if (searchInput) searchInput.value = '';
        renderOptions();
      });
    });
  }

  renderOptions();

  trigger.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();
    selectContainer.classList.toggle('active');
    if (selectContainer.classList.contains('active') && searchInput) {
      searchInput.focus();
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', function() {
      renderOptions(this.value);
    });
    searchInput.addEventListener('click', function(e) {
      e.stopPropagation();
    });
  }

  document.addEventListener('click', function(e) {
    if (!selectContainer.contains(e.target)) {
      selectContainer.classList.remove('active');
    }
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      selectContainer.classList.remove('active');
    }
  });
}

// ============================================================
// CONFIG — SUPPLIER API
// ============================================================
const SUPPLIER_API = 'https://script.google.com/macros/s/AKfycbwgJ2gyI893liW8GyjziKDYaOXgO_Lv6trq1XK9gqdyN9ZzXzmZO3DrwranJ_y6CQWz/exec';
const PRODUCTS_CACHE_KEY = 'zaure_products_cache_v3';
const PRODUCTS_CACHE_TTL = 2 * 60 * 1000; // 2 minutes (was 5)
const PRODUCTS_CACHE_VERSION = 3;

let _productsMemory = null;
let _productsMemoryAt = 0;

// ============================================================
// SESSION-STABLE SHUFFLE
// Same session = same order. New tab/session = fresh shuffle.
// ============================================================
let _sessionSeed = null;
function getSessionSeed() {
  if (_sessionSeed) return _sessionSeed;
  let s = sessionStorage.getItem('zaure_shuffle_seed');
  if (!s) {
    s = String(Math.floor(Math.random() * 1e9));
    sessionStorage.setItem('zaure_shuffle_seed', s);
  }
  _sessionSeed = Number(s);
  return _sessionSeed;
}

function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function stableShuffle(array) {
  const seed = getSessionSeed();
  const arr = array.map((item, i) => ({
    item,
    key: seededRandom(seed + i * 9973)
  }));
  arr.sort((a, b) => a.key - b.key);
  return arr.map(x => x.item);
}

// ============================================================
// DATA LOADING — PRODUCTS (sheet-backed)
// ============================================================
function _readProductsCache() {
  try {
    const raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || c.v !== PRODUCTS_CACHE_VERSION) return null;
    if (Date.now() - c.at > PRODUCTS_CACHE_TTL) return null;
    return c.products;
  } catch { return null; }
}

function _writeProductsCache(products) {
  try {
    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify({
      v: PRODUCTS_CACHE_VERSION,
      at: Date.now(),
      products
    }));
  } catch {}
}

async function loadProducts(opts) {
  opts = opts || {};
  const forceRefresh = !!opts.forceRefresh;

  if (_productsMemory && !forceRefresh && (Date.now() - _productsMemoryAt < PRODUCTS_CACHE_TTL)) {
    return _productsMemory;
  }

  if (!forceRefresh) {
    const cached = _readProductsCache();
    if (cached) {
      _productsMemory = cached;
      _productsMemoryAt = Date.now();
      return cached;
    }
  }

  try {
    const body = new URLSearchParams({ action: 'public_list_products' });
    const res = await fetch(SUPPLIER_API, { method: 'POST', body });
    if (res.ok) {
      const data = await res.json();
      if (data.result === 'success' && Array.isArray(data.products)) {
        _productsMemory = data.products;
        _productsMemoryAt = Date.now();
        _writeProductsCache(data.products);
        return data.products;
      }
    }
  } catch (e) {
    console.warn('Sheet products unavailable, falling back to products.json', e);
  }

  try {
    const response = await fetch('/data/products.json', { cache: 'no-store' });
    if (response.ok) {
      const products = await response.json();
      _productsMemory = products;
      _productsMemoryAt = Date.now();
      _writeProductsCache(products);
      return products;
    }
  } catch (e) {
    console.warn('products.json fallback also failed', e);
  }

  return [];
}

async function fetchFreshProducts() {
  return loadProducts({ forceRefresh: true });
}

function getProductsSync() {
  if (_productsMemory) return _productsMemory;
  const cached = _readProductsCache();
  if (cached) {
    _productsMemory = cached;
    _productsMemoryAt = Date.now();
    return cached;
  }
  return [];
}

// ============================================================
// DATA LOADING — STOREFRONT
// ============================================================
async function loadStorefront(slugOrId) {
  if (!slugOrId) return { ok: false, error: 'Missing slug or id' };
  try {
    const body = new URLSearchParams({
      action: 'public_storefront',
      slug: slugOrId
    });
    const res = await fetch(SUPPLIER_API, { method: 'POST', body });
    if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
    const data = await res.json();
    if (data.result !== 'success') {
      return { ok: false, error: data.message || 'Storefront not found' };
    }
    return { ok: true, storefront: data.storefront, products: data.products || [] };
  } catch (e) {
    return { ok: false, error: e.message || 'Network error' };
  }
}

// ============================================================
// TOP STORES (replaces Farms on homepage)
// Loads all suppliers via public_storefront, sorts by product count
// ============================================================
let _topStoresCache = null;
let _topStoresCacheAt = 0;

async function loadTopStores(opts) {
  opts = opts || {};
  const forceRefresh = !!opts.forceRefresh;
  const ttl = 5 * 60 * 1000;

  if (_topStoresCache && !forceRefresh && (Date.now() - _topStoresCacheAt < ttl)) {
    return _topStoresCache;
  }

  try {
    // We derive suppliers from the products list — each product has seller info
    const products = await loadProducts({ forceRefresh });
    const storeMap = {};

    products.forEach(p => {
      const s = p.seller || {};
      const slug = s.slug || '';
      if (!slug) return;
      if (!storeMap[slug]) {
        storeMap[slug] = {
          slug,
          name: s.name || 'Store',
          initials: s.initials || (s.name || 'Z').charAt(0).toUpperCase(),
          bio: s.bio || '',
          response_time: s.response_time || '',
          joined: s.joined || '',
          products: [],
          productCount: 0
        };
      }
      storeMap[slug].products.push(p);
      storeMap[slug].productCount++;
    });

    const stores = Object.values(storeMap)
      .sort((a, b) => b.productCount - a.productCount);

    _topStoresCache = stores;
    _topStoresCacheAt = Date.now();
    return stores;
  } catch (e) {
    console.warn('loadTopStores failed:', e);
    return [];
  }
}

function getTopStoresSync() {
  return _topStoresCache || [];
}

// ============================================================
// TRACKING
// ============================================================
const TRACK_WEBHOOK = SUPPLIER_API;

function trackProductClick(action, product, extra) {
  try {
    const user = getCurrentUser();
    const seller = (product && product.seller) || {};
    const payload = {
      Timestamp: new Date().toISOString(),
      Action: action,
      'User Name': (user && user.name) ? user.name : 'Guest',
      'User Phone': (user && user.phone) ? user.phone : '',
      'User City': (user && user.state) ? user.state : '',
      'Provider Name': seller.name || '',
      'Provider Phone': seller.whatsapp || seller.phone || '',
      'Provider ID': seller.slug || '',
      'Product ID': (product && product.id) || '',
      'Service': (product && product.category) || '',
      Page: (extra && extra.page) || 'detail'
    };
    Object.assign(payload, extra || {});
    fetch(TRACK_WEBHOOK, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  } catch (e) { /* silent */ }
}

// ============================================================
// CATEGORIES / SELLERS / TRENDING (unchanged)
// ============================================================
async function loadCategories() {
  try {
    const response = await fetch('/data/categories.json');
    if (!response.ok) throw new Error('Categories not found');
    const categories = await response.json();
    const products = await loadProducts();
    return categories.map(cat => ({
      ...cat,
      count: products.filter(p => p.category === cat.slug).length
    }));
  } catch (error) {
    console.error('Error loading categories:', error);
    return [];
  }
}

async function loadTopSellers() {
  try {
    const response = await fetch('/data/sellers.json');
    if (!response.ok) throw new Error('Sellers not found');
    return await response.json();
  } catch (error) {
    console.error('Error loading sellers:', error);
    return [];
  }
}

async function loadTrendingKeywords() {
  try {
    const response = await fetch('/data/trending.json');
    if (!response.ok) throw new Error('Trending not found');
    return await response.json();
  } catch (error) {
    console.error('Error loading trending:', error);
    return [];
  }
}

// ============================================================
// LAND
// ============================================================
async function loadLand() {
  const cached = localStorage.getItem('zaure_land_cache');
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.length > 0) {
        fetchFreshLand();
        return parsed;
      }
    } catch (e) {}
  }
  return fetchFreshLand();
}

async function fetchFreshLand() {
  try {
    const response = await fetch('/data/land.json');
    if (!response.ok) throw new Error('Land not found');
    const land = await response.json();
    localStorage.setItem('zaure_land_cache', JSON.stringify(land));
    return land;
  } catch (error) {
    console.warn('Land.json not found — falling back to products.json filter.');
    const products = getProductsSync();
    const landFromProducts = products.filter(p => {
      const cat = (p.category || '').toLowerCase();
      const sub = (p.subcategory || '').toLowerCase();
      const type = (p.type || '').toLowerCase();
      return cat.includes('land') || cat.includes('property') ||
             cat.includes('real estate') || cat.includes('plot') ||
             cat.includes('farm') || sub.includes('land') ||
             sub.includes('property') || sub.includes('plot') || sub.includes('farm') ||
             type === 'plot' || type === 'farm';
    });
    localStorage.setItem('zaure_land_cache', JSON.stringify(landFromProducts));
    return landFromProducts;
  }
}

function getLandSync() {
  const cached = localStorage.getItem('zaure_land_cache');
  if (cached) {
    try { return JSON.parse(cached); } catch (e) { return []; }
  }
  return [];
}

// ============================================================
// COMBINED ITEMS
// ============================================================
async function loadAllItems() {
  const [products, land] = await Promise.all([loadProducts(), loadLand()]);
  return combineItems(products, land);
}

function getAllItemsSync() {
  return combineItems(getProductsSync(), getLandSync());
}

function combineItems(products, land) {
  const seen = new Set();
  const result = [];
  (land || []).forEach(item => {
    if (item && item.id != null && !seen.has(String(item.id))) {
      seen.add(String(item.id));
      result.push(item);
    }
  });
  (products || []).forEach(item => {
    if (item && item.id != null && !seen.has(String(item.id))) {
      seen.add(String(item.id));
      result.push(item);
    }
  });
  return result;
}

// ============================================================
// LAND HELPERS
// ============================================================
function isLandItem(item) {
  if (!item) return false;
  const type = (item.type || '').toLowerCase();
  const cat  = (item.category || '').toLowerCase();
  const sub  = (item.subcategory || '').toLowerCase();
  return type === 'plot' || type === 'farm' ||
         cat === 'land' || cat === 'farmland' || cat === 'property' ||
         sub === 'farmland' || sub === 'residential' && cat.includes('land') ||
         cat.includes('land') || cat.includes('farm');
}

function classifyLandItem(item) {
  const hay = [
    item.subcategory, item.category, item.type, item.propertyType, item.title
  ].filter(Boolean).join(' ').toLowerCase();
  if (hay.includes('farm') || hay.includes('agro') || hay.includes('agric') ||
      hay.includes('farmland') || hay.includes('crop')) return 'farm';
  return 'plot';
}

function formatTitleStatus(s) {
  if (!s) return '';
  const map = {
    'excision_completed': 'Excision Completed',
    'excision_in_progress': 'Excision in Progress',
    'c_of_o': 'C of O',
    'governors_consent': "Governor's Consent",
    'registered_deed': 'Registered Deed',
    'survey_plan': 'Survey Plan',
    'family_consent': 'Family Consent'
  };
  return map[s] || String(s).replace(/_/g, ' ');
}

function getItemType(id) {
  const sid = String(id);
  if (getLandSync().some(l => String(l.id) === sid)) return 'land';
  if (getProductsSync().some(p => String(p.id) === sid)) return 'product';
  return null;
}

function resolveItemById(id) {
  const sid = String(id);
  const landHit = getLandSync().find(l => String(l.id) === sid);
  if (landHit) return landHit;
  const productHit = getProductsSync().find(p => String(p.id) === sid);
  if (productHit) return productHit;
  return null;
}

// ============================================================
// SERVICES
// ============================================================
async function loadServices() {
  try {
    const response = await fetch('/data/services.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Services not found');
    const services = await response.json();
    localStorage.setItem('zaure_services_cache', JSON.stringify(services));
    return services;
  } catch (error) {
    console.warn('Services fetch failed, falling back to cache:', error);
    const cached = localStorage.getItem('zaure_services_cache');
    if (cached) {
      try { return JSON.parse(cached); } catch (e) { return []; }
    }
    return [];
  }
}

async function fetchFreshServices() {
  return loadServices();
}

function getServicesSync() {
  const cached = localStorage.getItem('zaure_services_cache');
  if (cached) {
    try { return JSON.parse(cached); } catch (e) { return []; }
  }
  return [];
}

// ============================================================
// SELLER HELPERS
// ============================================================
function getSellerName(s) {
  if (!s) return 'Zaure Pro';
  if (typeof s.seller === 'string' && s.seller.trim()) return s.seller;
  const seller = (typeof s.seller === 'object' && s.seller) ? s.seller : {};
  return seller.name
      || seller.fullName
      || seller.full_name
      || s.provider
      || s.providerName
      || 'Zaure Pro';
}

function getSellerPic(s) {
  if (!s) return '';
  const seller = (typeof s.seller === 'object' && s.seller) ? s.seller : {};
  let pic = seller.profilePic
         || seller.profile_pic
         || seller.profileImage
         || seller.profile_image
         || seller.avatar
         || seller.avatarUrl
         || seller.avatar_url
         || seller.image
         || seller.img
         || seller.photo
         || seller.photoUrl
         || seller.photo_url
         || seller.picture
         || '';
  if (!pic) {
    pic = s.profilePic
       || s.profile_pic
       || s.avatar
       || s.photo
       || s.providerPic
       || s.providerImage
       || '';
  }
  return pic ? fixDriveUrl(pic) : '';
}

function getSellerRating(s) {
  if (!s) return '5.0';
  const seller = (typeof s.seller === 'object' && s.seller) ? s.seller : {};
  return seller.rating || s.rating || '5.0';
}

function getSellerInitials(s) {
  const name = getSellerName(s);
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ============================================================
// TRADE MAP
// ============================================================
const TRADE_MAP = {
  'Cleaning': 'Cleaner',
  'Electrical': 'Electrician',
  'Plumbing': 'Plumber',
  'Appliance Repair': 'Appliance Technician',
  'Carpentry': 'Carpenter',
  'Painting': 'Painter',
  'Generator Repair': 'Generator Technician',
  'Interior Design': 'Interior Designer',
  'Solar & Inverter': 'Solar Installer',
  'Tiling': 'Tiler',
  'Event Services': 'Event Planner',
  'Security': 'Security Installer',
  'Masonry': 'Mason',
  'Moving': 'Mover',
  'Landscaping': 'Landscaper',
  'Beauty': 'Beautician',
  'Water Systems': 'Borehole Specialist',
  'Auto Repair': 'Auto Mechanic',
  'Photography': 'Photographer',
  'Satellite': 'Satellite Installer'
};

function getTradeName(category) {
  return TRADE_MAP[category] || category || 'Professional';
}

function normalizeService(s) {
  return {
    id: s.id != null ? s.id : (s.slug || ''),
    title: s.title || s.name || s.service || s.heading || 'Service',
    location: s.location || s.state || s.city || s.area || s.address || '',
    date: s.date || s.availability || s.hours || 'Available now',
    category: s.category || s.type || s.trade || s.group || 'Service',
    seller: s.seller || {
      name: s.provider || s.providerName || s.name || 'Professional'
    },
    boosted: !!s.boosted,
    featured: !!(s.featured || s.verified),
    rating: s.rating
  };
}

// ============================================================
// USER LOCATION — cached + geo + IP fallback
// ============================================================
const USER_STATE_KEY = 'zaure_user_state';
const USER_STATE_TTL = 24 * 60 * 60 * 1000; // 24 hours

async function getUserState() {
  // 1) Logged-in user — highest trust
  const user = getCurrentUser();
  if (user && user.state) {
    return user.state;
  }

  // 2) Cached detection
  try {
    const cached = JSON.parse(localStorage.getItem(USER_STATE_KEY) || 'null');
    if (cached && cached.state && (Date.now() - cached.at < USER_STATE_TTL)) {
      return cached.state;
    }
  } catch (e) {}

  // 3) IP-based detection (fast, no prompt)
  try {
    const res = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
    const data = await res.json();
    if (data && data.region) {
      const matched = matchStateName(data.region);
      if (matched) {
        localStorage.setItem(USER_STATE_KEY, JSON.stringify({ state: matched, at: Date.now() }));
        return matched;
      }
    }
  } catch (e) {}

  // 4) Geolocation with reverse geocode
  if (navigator.geolocation) {
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
      });
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
        const data = await res.json();
        const stateName = data?.address?.state || data?.address?.region || '';
        const matched = matchStateName(stateName);
        if (matched) {
          localStorage.setItem(USER_STATE_KEY, JSON.stringify({ state: matched, at: Date.now() }));
          return matched;
        }
      } catch (e) {}
    } catch (e) {}
  }

  return null;
}

function matchStateName(raw) {
  if (!raw) return null;
  const clean = String(raw).toLowerCase().replace(/[^a-z]/g, '');
  const found = nigerianStates.find(s =>
    s.toLowerCase().replace(/[^a-z]/g, '') === clean ||
    clean.includes(s.toLowerCase().replace(/[^a-z]/g, ''))
  );
  return found || null;
}

function setUserState(state) {
  if (!state) return;
  localStorage.setItem(USER_STATE_KEY, JSON.stringify({ state, at: Date.now() }));
}

// ============================================================
// LOCATION MATCHING — fuzzy
// ============================================================
function locationMatches(itemLocation, targetState) {
  if (!itemLocation || !targetState) return false;
  const loc = String(itemLocation).toLowerCase().replace(/[^a-z]/g, '');
  const state = String(targetState).toLowerCase().replace(/[^a-z]/g, '');
  return loc.includes(state) || state.includes(loc);
}

// ============================================================
// RECOMMENDATIONS — state priority + neighbor fallback
// ============================================================
function recommendProducts(products, userState, count) {
  if (!products || products.length === 0) return [];
  const n = count || 16;

  if (!userState) {
    return stableShuffle(products).slice(0, n);
  }

  // 1) Same state
  const inState = products.filter(p => locationMatches(p.location, userState));
  if (inState.length >= n) {
    return stableShuffle(inState).slice(0, n);
  }

  // 2) Neighbor states
  const neighbors = NEIGHBOR_STATES[userState] || [];
  const inNeighbors = products.filter(p =>
    neighbors.some(ns => locationMatches(p.location, ns))
  );

  if (inState.length + inNeighbors.length >= n) {
    return [...inState, ...stableShuffle(inNeighbors)].slice(0, n);
  }

  // 3) Rest — fill from anywhere
  const used = new Set([...inState, ...inNeighbors].map(p => String(p.id)));
  const rest = products.filter(p => !used.has(String(p.id)));
  return [...inState, ...inNeighbors, ...stableShuffle(rest)].slice(0, n);
}

function recommendServices(services, userState, count) {
  if (!services || services.length === 0) return [];
  const n = count || 16;
  if (!userState) return stableShuffle(services).slice(0, n);

  const inState = services.filter(s => locationMatches(s.location, userState));
  if (inState.length >= n) return stableShuffle(inState).slice(0, n);

  const neighbors = NEIGHBOR_STATES[userState] || [];
  const inNeighbors = services.filter(s =>
    neighbors.some(ns => locationMatches(s.location, ns))
  );

  const used = new Set([...inState, ...inNeighbors].map(s => String(s.id)));
  const rest = services.filter(s => !used.has(String(s.id)));
  return [...inState, ...inNeighbors, ...stableShuffle(rest)].slice(0, n);
}

function recommendLand(land, userState, count) {
  if (!land || land.length === 0) return [];
  const n = count || 16;
  if (!userState) return stableShuffle(land).slice(0, n);

  const inState = land.filter(l => locationMatches(l.location, userState));
  if (inState.length >= n) return stableShuffle(inState).slice(0, n);

  const neighbors = NEIGHBOR_STATES[userState] || [];
  const inNeighbors = land.filter(l =>
    neighbors.some(ns => locationMatches(l.location, ns))
  );

  const used = new Set([...inState, ...inNeighbors].map(l => String(l.id)));
  const rest = land.filter(l => !used.has(String(l.id)));
  return [...inState, ...inNeighbors, ...stableShuffle(rest)].slice(0, n);
}

// ============================================================
// HOMEPAGE HELPERS — each shelf has its own rule
// ============================================================

// Shelf 1: New near you — newest approved first, state-prioritized
function getNewNearYou(products, userState, count) {
  const n = count || 16;
  const sorted = [...products].sort((a, b) => {
    const da = new Date(a.date || 0).getTime();
    const db = new Date(b.date || 0).getTime();
    return db - da;
  });

  if (!userState) return sorted.slice(0, n);

  const inState = sorted.filter(p => locationMatches(p.location, userState));
  if (inState.length >= n) return inState.slice(0, n);

  const neighbors = NEIGHBOR_STATES[userState] || [];
  const inNeighbors = sorted.filter(p =>
    !inState.includes(p) && neighbors.some(ns => locationMatches(p.location, ns))
  );

  const used = new Set([...inState, ...inNeighbors].map(p => String(p.id)));
  const rest = sorted.filter(p => !used.has(String(p.id)));

  return [...inState, ...inNeighbors, ...rest].slice(0, n);
}

// Shelf 2: Trending — featured/boosted first, then newest
function getTrending(products, userState, count) {
  const n = count || 16;
  const scored = products.map(p => ({
    product: p,
    score: (p.featured ? 100 : 0) + (p.boosted ? 50 : 0)
  }));
  scored.sort((a, b) => b.score - a.score);

  let list = scored.map(x => x.product);

  if (userState) {
    const inState = list.filter(p => locationMatches(p.location, userState));
    const others = list.filter(p => !inState.includes(p));
    list = [...inState, ...others];
  }

  return list.slice(0, n);
}

// Shelf 3: Verified land — guaranteed first, then verified, then any land
function getVerifiedLand(land, userState, count) {
  const n = count || 16;
  const scored = land.map(l => {
    const tier = String(l.verificationTier || '').toLowerCase();
    let score = 0;
    if (tier === 'guaranteed') score = 100;
    else if (tier === 'verified') score = 50;
    return { land: l, score };
  });
  scored.sort((a, b) => b.score - a.score);
  let list = scored.map(x => x.land);

  if (userState) {
    const inState = list.filter(l => locationMatches(l.location, userState));
    const others = list.filter(l => !inState.includes(l));
    list = [...inState, ...others];
  }

  return list.slice(0, n);
}

// Shelf 4: Budget — under ₦50,000, cheapest first
function getBudgetProducts(products, userState, count) {
  const n = count || 16;
  const budget = products
    .filter(p => {
      const price = effectivePrice(p);
      return price > 0 && price < 50000;
    })
    .sort((a, b) => effectivePrice(a) - effectivePrice(b));

  if (userState) {
    const inState = budget.filter(p => locationMatches(p.location, userState));
    const others = budget.filter(p => !inState.includes(p));
    return [...inState, ...others].slice(0, n);
  }

  return budget.slice(0, n);
}

// Shelf 5: From your state — ONLY that state (empty if none)
function getFromYourState(products, userState, count) {
  const n = count || 16;
  if (!userState) return [];
  return products
    .filter(p => locationMatches(p.location, userState))
    .slice(0, n);
}

// ============================================================
// PRICE HELPER
// ============================================================
function effectivePrice(p) {
  if (!p) return 0;
  if (p.retail && p.retail.enabled && p.retail.price) return Number(p.retail.price) || 0;
  if (p.wholesale && p.wholesale.enabled && Array.isArray(p.wholesale.tiers) && p.wholesale.tiers.length) {
    const prices = p.wholesale.tiers.map(t => Number(t.price) || 0).filter(x => x > 0);
    if (prices.length) return Math.min(...prices);
  }
  if (p.price) return Number(p.price) || 0;
  return 0;
}

// ============================================================
// RELATED PRODUCTS — for detail page
// ============================================================
function getRelatedProducts(product, count) {
  const n = count || 6;
  const all = getProductsSync();
  if (!all.length) return [];

  const sellerSlug = (product.seller && product.seller.slug) || '';
  const category = product.category || '';
  const location = product.location || '';

  const scored = all
    .filter(p => String(p.id) !== String(product.id))
    .map(p => {
      let score = 0;
      const pSeller = (p.seller && p.seller.slug) || '';
      const pCat = p.category || '';
      const pLoc = p.location || '';

      if (pSeller === sellerSlug && pCat === category) score += 100;
      else if (pSeller === sellerSlug) score += 60;
      else if (pCat === category && pLoc === location) score += 50;
      else if (pCat === category) score += 30;
      else if (pLoc === location) score += 15;

      return { product: p, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);

  let list = scored.map(x => x.product);

  if (list.length < n) {
    const used = new Set(list.map(p => String(p.id)));
    const extra = all.filter(p =>
      String(p.id) !== String(product.id) && !used.has(String(p.id))
    );
    list = [...list, ...stableShuffle(extra)];
  }

  return list.slice(0, n);
}

// ============================================================
// FILTER — universal (search + category)
// ============================================================
function filterProducts(items, filters) {
  filters = filters || {};
  let result = [...(items || [])];

  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    result = result.filter(p => {
      const hay = [
        p.title, p.description, p.category, p.subcategory,
        p.location, (p.tags || []).join(' ')
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  if (filters.category) {
    result = result.filter(p =>
      String(p.category || '').toLowerCase() === String(filters.category).toLowerCase()
    );
  }

  if (filters.state) {
    result = result.filter(p => locationMatches(p.location, filters.state));
  }

  if (filters.priceMin != null) {
    result = result.filter(p => effectivePrice(p) >= filters.priceMin);
  }
  if (filters.priceMax != null) {
    result = result.filter(p => effectivePrice(p) <= filters.priceMax);
  }

  const sort = filters.sort || 'relevance';
  switch (sort) {
    case 'price-low':
      result.sort((a, b) => effectivePrice(a) - effectivePrice(b));
      break;
    case 'price-high':
      result.sort((a, b) => effectivePrice(b) - effectivePrice(a));
      break;
    case 'newest':
      result.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
      break;
    case 'relevance':
    default:
      // No-op — keep incoming order
      break;
  }

  return result;
}

// ============================================================
// SHARED CARD RENDERER
// Used everywhere. Products + land both work.
// ============================================================
function createListingCard(p, opts) {
  opts = opts || {};
  const variant = opts.variant || (isLandItem(p) ? 'land' : 'product');
  const isLand = variant === 'land';

  const price = effectivePrice(p);
  const priceText = price >= 1e6
    ? `₦${(price/1e6).toFixed(1)}M`
    : `₦${price.toLocaleString()}`;

  const rawImage = (p.images && p.images[0]) || p.image || null;
  const firstImage = rawImage ? fixDriveUrl(rawImage) : null;
  const imageHtml = firstImage
    ? `<img src="${escapeHtml(firstImage)}" alt="${escapeHtml(p.title || '')}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<i class=\\'fas fa-box\\' style=\\'font-size:2.5rem;color:var(--text-secondary);\\'></i>';">`
    : `<i class="fas fa-box" style="font-size:2.5rem;color:var(--text-secondary);"></i>`;

  let badges = '';
  if (isLand) {
    const tier = String(p.verificationTier || '').toLowerCase();
    if (tier === 'guaranteed') {
      badges = `<span class="badge-featured" style="background:#D4B87A;color:#1a3650;"><i class="fas fa-shield-alt"></i> Guaranteed</span>`;
    } else if (tier === 'verified') {
      badges = `<span class="badge-featured"><i class="fas fa-check-circle"></i> Verified</span>`;
    }
  } else {
    if (p.boosted) badges += `<span class="badge-boosted"><i class="fas fa-bolt"></i> Boosted</span>`;
    if (p.featured) badges += `<span class="badge-featured">Featured</span>`;
  }

  const isFav = isFavorite(p.id);
  const heartIcon = isFav ? 'fas fa-heart' : 'far fa-heart';
  const heartColor = isFav ? 'color:#e74c3c;' : '';

  const sellerName = (p.seller && p.seller.name) ? p.seller.name : (isLand ? 'Zaure' : 'Unknown');
  const locationText = p.location || 'Nigeria';
  const viewFn = isLand ? 'viewLand' : 'viewProduct';

  const metaLine = isLand
    ? `<span><i class="fas ${p.plotSize ? 'fa-ruler-combined' : 'fa-tag'}"></i> ${escapeHtml(p.plotSize || (classifyLandItem(p) === 'farm' ? 'Farmland' : 'Plot'))}</span>`
    : (p.date ? `<span><i class="far fa-clock"></i> ${escapeHtml(p.date)}</span>` : '');

  const safeId = String(p.id).replace(/'/g, "\\'");

  return `
    <div class="listing-card" data-id="${escapeHtml(String(p.id))}" data-type="${variant}" style="cursor:pointer;border-radius:16px;overflow:hidden;background:var(--surface);border:1px solid var(--border);transition:transform 0.2s,box-shadow 0.2s;position:relative;">
      <button class="fav-btn" onclick="event.stopPropagation(); toggleFavoriteCard('${safeId}', this)"
              style="position:absolute;top:12px;right:12px;z-index:2;background:rgba(255,255,255,0.9);border:none;border-radius:50%;width:36px;height:36px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1rem;box-shadow:0 2px 8px rgba(0,0,0,0.1);${heartColor}">
        <i class="${heartIcon}"></i>
      </button>
      <div class="listing-img" style="height:180px;background:var(--surface-alt);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;" onclick="window.${viewFn}('${safeId}')">
        ${imageHtml}
        ${badges}
      </div>
      <div class="listing-body" style="padding:12px 14px 14px;" onclick="window.${viewFn}('${safeId}')">
        <div class="price" style="font-weight:700;font-size:1.1rem;color:var(--text);">${priceText}</div>
        <div class="title" style="font-weight:600;font-size:0.9rem;margin:4px 0;color:var(--text);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(p.title || '')}</div>
        <div class="meta" style="display:flex;gap:12px;font-size:0.7rem;color:var(--text-secondary);margin-top:4px;flex-wrap:wrap;">
          <span><i class="fas fa-map-pin"></i> ${escapeHtml(locationText)}</span>
          ${metaLine}
        </div>
        <div class="listing-footer" style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--text-secondary);margin-top:8px;padding-top:8px;border-top:1px solid var(--border);">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><i class="fas fa-store"></i> ${escapeHtml(sellerName)}</span>
          <span><i class="far fa-heart"></i> ${isFav ? 'Saved' : 'Save'}</span>
        </div>
      </div>
    </div>
  `;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// ============================================================
// RENDER — LISTINGS / LAND / SERVICES
// ============================================================
function renderListings(products, containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  if (!products || products.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--text-secondary);">
      <i class="fas fa-box" style="font-size:2rem;display:block;margin-bottom:12px;"></i>
      No items found.
    </div>`;
    return;
  }
  grid.innerHTML = products.map(p => createListingCard(p, { variant: isLandItem(p) ? 'land' : 'product' })).join('');
}

function renderLandListings(land, containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  if (!land || land.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--text-secondary);">
      <i class="fas fa-map-marked-alt" style="font-size:2rem;display:block;margin-bottom:12px;"></i>
      No land listings found.
    </div>`;
    return;
  }
  grid.innerHTML = land.map(p => createListingCard(p, { variant: 'land' })).join('');
}

function renderServices(services, containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  if (!services || services.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--text-secondary);">
      <i class="fas fa-user-tie" style="font-size:2rem;display:block;margin-bottom:12px;"></i>
      No services found.
    </div>`;
    return;
  }

  grid.innerHTML = services.map(raw => {
    const p = normalizeService(raw);
    const sellerName = getSellerName(raw);
    const profilePic = getSellerPic(raw);
    const initials = getSellerInitials(raw);
    const trade = getTradeName(p.category);

    let badges = '';
    if (p.boosted) badges += `<span class="badge-boosted"><i class="fas fa-bolt"></i> Boosted</span>`;
    if (p.featured) badges += `<span class="badge-featured">Featured</span>`;

    const avatarInner = profilePic
      ? `<img src="${profilePic}" alt="${sellerName}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
         <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;color:#1a3650;font-weight:700;font-size:2rem;">${initials}</span>`
      : `<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;color:#1a3650;font-weight:700;font-size:2rem;">${initials}</span>`;

    const isFav = isFavorite(p.id);
    const heartIcon = isFav ? 'fas fa-heart' : 'far fa-heart';
    const heartColor = isFav ? 'color:#e74c3c;' : '';

    return `
      <div class="listing-card" data-id="${p.id}" style="cursor:pointer;border-radius:16px;overflow:hidden;background:var(--surface);border:1px solid var(--border);transition:transform 0.2s,box-shadow 0.2s;position:relative;">
        <button class="fav-btn" onclick="event.stopPropagation(); toggleFavoriteCard('${p.id}', this)"
                style="position:absolute;top:12px;right:12px;z-index:2;background:rgba(255,255,255,0.9);border:none;border-radius:50%;width:36px;height:36px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1rem;box-shadow:0 2px 8px rgba(0,0,0,0.1);${heartColor}">
          <i class="${heartIcon}"></i>
        </button>
        <div class="listing-img" onclick="viewService('${p.id}')"
             style="height:180px;background:linear-gradient(135deg,#1a3650,#0f2940);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;">
          <div style="position:absolute;inset:0;background:radial-gradient(circle at 30% 25%,rgba(212,184,122,0.16) 0%,transparent 60%);"></div>
          <div style="width:96px;height:96px;border-radius:50%;overflow:hidden;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px rgba(255,255,255,0.15),0 0 0 6px rgba(212,184,122,0.55),0 12px 32px rgba(0,0,0,0.3);position:relative;z-index:1;">
            ${avatarInner}
          </div>
          ${badges}
        </div>
        <div class="listing-body" style="padding:14px 14px 14px;" onclick="viewService('${p.id}')">
          <div class="provider-name" style="font-weight:700;font-size:1rem;color:var(--text);line-height:1.25;letter-spacing:-0.2px;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;">${sellerName}</div>
          <div class="provider-trade" style="display:inline-flex;align-items:center;gap:5px;font-size:0.7rem;font-weight:700;color:#B49450;text-transform:uppercase;letter-spacing:1px;margin:4px 0 8px;">
            <i class="fas fa-tag" style="font-size:0.65rem;"></i> ${trade}
          </div>
          <div class="service-title-sub" style="font-weight:500;font-size:0.82rem;color:var(--text-secondary);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${p.title}</div>
          <div class="meta" style="display:flex;gap:12px;font-size:0.7rem;color:var(--text-secondary);margin-top:8px;">
            <span><i class="fas fa-map-pin"></i> ${p.location || 'Nigeria'}</span>
            <span><i class="far fa-clock"></i> ${p.date}</span>
          </div>
          <div class="listing-footer" style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--text-secondary);margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
            <span><i class="fas fa-star" style="color:#D4B87A;"></i> ${getSellerRating(raw)}</span>
            <span><i class="far fa-heart"></i> ${isFav ? 'Saved' : 'Save'}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================================
// FAVORITES
// ============================================================
function getFavorites() {
  const saved = localStorage.getItem('zaure_favorites');
  if (saved) { try { return JSON.parse(saved); } catch (e) { return []; } }
  return [];
}
function saveFavorites(favorites) {
  localStorage.setItem('zaure_favorites', JSON.stringify(favorites));
}
function toggleFavorite(productId) {
  if (!currentUser) { openSignup(); return false; }
  let favorites = getFavorites();
  const index = favorites.indexOf(productId);
  let isFavorite = false;
  if (index > -1) { favorites.splice(index, 1); isFavorite = false; }
  else { favorites.push(productId); isFavorite = true; }
  saveFavorites(favorites);
  updateFavoriteBadge();
  return isFavorite;
}
function isFavorite(productId) {
  return getFavorites().includes(productId);
}
function getFavoriteCount() {
  return getFavorites().length;
}
function updateFavoriteBadge() {
  const count = getFavoriteCount();
  document.querySelectorAll('#favBadge').forEach(badge => {
    if (count > 0) { badge.textContent = count; badge.style.display = 'inline'; }
    else { badge.textContent = ''; badge.style.display = 'none'; }
  });
}
window.toggleFavoriteCard = function(productId, buttonElement) {
  event.stopPropagation();
  if (!currentUser) { openSignup(); return; }
  const isFav = toggleFavorite(productId);
  const icon = buttonElement.querySelector('i');
  if (isFav) { icon.className = 'fas fa-heart'; buttonElement.style.color = '#e74c3c'; }
  else { icon.className = 'far fa-heart'; buttonElement.style.color = ''; }
  updateFavoriteBadge();
};

// ============================================================
// VIEW ROUTING
// ============================================================
window.viewProduct = function(productId) {
  window.location.href = `/detail.html?id=${productId}`;
};
window.viewService = function(serviceId) {
  window.location.href = `/service.html?id=${serviceId}`;
};
window.viewLand = function(landId) {
  window.location.href = `/land-detail.html?id=${landId}`;
};
window.viewAnyItem = function(id) {
  const type = getItemType(id);
  if (type === 'land') return window.viewLand(id);
  return window.viewProduct(id);
};
window.loadCategory = function(slug) {
  window.location.href = `/category.html?slug=${slug}`;
};
window.viewStore = function(sellerId) {
  if (!sellerId) return;
  window.location.href = `/store/${encodeURIComponent(sellerId)}`;
};

// ============================================================
// POST BUTTONS
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
  const postAdCta = document.getElementById('postAdCta');
  const fabPostAd = document.getElementById('fabPostAd');

  const postAction = () => {
    if (!currentUser) openSignup();
    else window.location.href = '/post.html';
  };

  if (postAdCta) postAdCta.addEventListener('click', postAction);
  if (fabPostAd) fabPostAd.addEventListener('click', postAction);

  initTheme();
  updateFavoriteBadge();
});

// ============================================================
// SEARCH HANDLER
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
  const searchInput = document.getElementById('searchInput');
  const searchWrapper = document.getElementById('searchWrapper');
  const acDropdown = document.getElementById('acDropdown');
  const searchBtn = document.getElementById('searchBtn');

  if (searchInput && searchWrapper) {
    searchInput.addEventListener('input', async function() {
      const query = this.value.trim();
      if (query.length < 2) {
        acDropdown.innerHTML = '';
        searchWrapper.classList.remove('show-autocomplete');
        return;
      }
      const items = await loadAllItems();
      const q = query.toLowerCase();
      const results = items.filter(p =>
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.subcategory && p.subcategory.toLowerCase().includes(q))
      ).slice(0, 5);

      if (results.length === 0) {
        acDropdown.innerHTML = `<div class="ac-item" style="justify-content:center;color:var(--text-secondary);">No results found</div>`;
      } else {
        acDropdown.innerHTML = results.map(p => {
          const rawImage = p.images && p.images.length > 0 ? p.images[0] : null;
          const firstImage = rawImage ? fixDriveUrl(rawImage) : null;
          const isLand = isLandItem(p);
          const icon = isLand ? '🏞️' : '📦';
          const fallbackImg = `data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2236%22 height=%2236%22%3E%3Crect width=%2236%22 height=%2236%22 fill=%22%23d6e1ed%22/%3E%3Ctext x=%228%22 y=%2224%22 font-size=%2220%22%3E${icon}%3C/text%3E%3C/svg%3E`;
          return `
            <div class="ac-item" onclick="viewAnyItem('${p.id}')">
              <img src="${firstImage || fallbackImg}" alt="">
              <span>${escapeHtml(p.title)}</span>
              <small>${escapeHtml(p.category || '')}${p.subcategory ? ' · ' + escapeHtml(p.subcategory) : ''}</small>
            </div>
          `;
        }).join('');
      }
      searchWrapper.classList.add('show-autocomplete');
    });

    document.addEventListener('click', function(e) {
      if (!searchWrapper.contains(e.target)) {
        searchWrapper.classList.remove('show-autocomplete');
      }
    });

    if (searchBtn) {
      searchBtn.addEventListener('click', async function(e) {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q) {
          window.location.href = `/search.html?q=${encodeURIComponent(q)}`;
        }
      });
    }
  }
});

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
  loadUser();
  initTheme();
  updateFavoriteBadge();

  if (document.getElementById('stateSelect')) {
    initStateDropdown();
  }
});

// ============================================================
// EXPOSE EVERYTHING
// ============================================================
window.getCurrentUser = getCurrentUser;
window.loadUser = loadUser;
window.signupUser = signupUser;
window.updateUserProfile = updateUserProfile;

window.loadProducts = loadProducts;
window.getProductsSync = getProductsSync;
window.fetchFreshProducts = fetchFreshProducts;

window.loadStorefront = loadStorefront;
window.loadTopStores = loadTopStores;
window.getTopStoresSync = getTopStoresSync;

window.trackProductClick = trackProductClick;

window.loadLand = loadLand;
window.getLandSync = getLandSync;
window.loadAllItems = loadAllItems;
window.getAllItemsSync = getAllItemsSync;
window.combineItems = combineItems;
window.isLandItem = isLandItem;
window.classifyLandItem = classifyLandItem;
window.formatTitleStatus = formatTitleStatus;
window.recommendLand = recommendLand;
window.renderLandListings = renderLandListings;

window.loadServices = loadServices;
window.getServicesSync = getServicesSync;

window.loadCategories = loadCategories;
window.loadTopSellers = loadTopSellers;
window.loadTrendingKeywords = loadTrendingKeywords;

window.getFavorites = getFavorites;
window.saveFavorites = saveFavorites;
window.toggleFavorite = toggleFavorite;
window.isFavorite = isFavorite;
window.getFavoriteCount = getFavoriteCount;
window.updateFavoriteBadge = updateFavoriteBadge;
window.toggleFavoriteCard = toggleFavoriteCard;

window.renderListings = renderListings;
window.renderServices = renderServices;
window.createListingCard = createListingCard;

window.viewProduct = viewProduct;
window.viewLand = viewLand;
window.viewAnyItem = viewAnyItem;
window.viewService = viewService;
window.loadCategory = loadCategory;
window.viewStore = viewStore;
window.getItemType = getItemType;
window.resolveItemById = resolveItemById;

window.initTheme = initTheme;
window.toggleTheme = toggleTheme;
window.openSignup = openSignup;
window.initStateDropdown = initStateDropdown;

window.getUserState = getUserState;
window.setUserState = setUserState;
window.recommendProducts = recommendProducts;
window.recommendServices = recommendServices;

window.getNewNearYou = getNewNearYou;
window.getTrending = getTrending;
window.getVerifiedLand = getVerifiedLand;
window.getBudgetProducts = getBudgetProducts;
window.getFromYourState = getFromYourState;
window.getRelatedProducts = getRelatedProducts;
window.filterProducts = filterProducts;

window.effectivePrice = effectivePrice;
window.locationMatches = locationMatches;

window.getSellerName = getSellerName;
window.getSellerPic = getSellerPic;
window.getSellerRating = getSellerRating;
window.getSellerInitials = getSellerInitials;
window.getTradeName = getTradeName;
window.normalizeService = normalizeService;

window.fixDriveUrl = fixDriveUrl;

console.log('Zaure – Nigeria\'s most trusted online marketplace.');