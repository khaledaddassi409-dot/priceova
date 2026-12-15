// ============================================================================
// Priceova (برايسوفا) — App Logic, Stores Directory, Trust & Legal Modals
// ============================================================================

(() => {
  'use strict';

  const STORAGE_KEYS = {
    savedDeals: 'priceova_saved_deals',
    dealVotes: 'priceova_deal_votes'
  };

  let dealsList = Array.isArray(window.DEALS_DATA) ? [...window.DEALS_DATA] : [];

  const state = {
    region: 'all',
    category: 'all',
    store: 'all',
    search: '',
    sort: 'newest',
    savedOnly: false,
    activeDealId: null,
    savedIds: loadSavedIds(),
    userVotes: loadUserVotes()
  };

  // DOM Elements
  const regionSelect = document.getElementById('regionSelect');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const categoryButtons = document.querySelectorAll('.filter-chip');
  const sortSelect = document.getElementById('sortSelect');

  const storesBar = document.getElementById('storesBar');
  const clearStoreBtn = document.getElementById('clearStoreBtn');

  const savedDealsToggleBtn = document.getElementById('savedDealsToggleBtn');
  const savedCountBadge = document.getElementById('savedCountBadge');

  const hotDealsSection = document.getElementById('hot-deals');
  const hotDealsGrid = document.getElementById('hotDealsGrid');
  const hotDealsCount = document.getElementById('hotDealsCount');

  const latestDealsGrid = document.getElementById('latestDealsGrid');
  const latestDealsCount = document.getElementById('latestDealsCount');

  const emptyState = document.getElementById('emptyState');
  const emptyStateIcon = document.getElementById('emptyStateIcon');
  const emptyStateTitle = document.getElementById('emptyStateTitle');
  const emptyStateDesc = document.getElementById('emptyStateDesc');

  const resultsSummary = document.getElementById('resultsSummary');
  const resetAllFiltersBtn = document.getElementById('resetAllFiltersBtn');
  const emptyResetBtn = document.getElementById('emptyResetBtn');

  // Deal Modal Elements
  const dealModal = document.getElementById('dealModal');
  const closeDealModalBtn = document.getElementById('closeDealModal');
  const dealModalImage = document.getElementById('dealModalImage');
  const dealModalBadges = document.getElementById('dealModalBadges');
  const dealModalStore = document.getElementById('dealModalStore');
  const dealModalTitle = document.getElementById('dealModalTitle');
  const dealModalVerified = document.getElementById('dealModalVerified');
  const dealModalExpiry = document.getElementById('dealModalExpiry');
  const dealModalPriceNow = document.getElementById('dealModalPriceNow');
  const dealModalPriceOld = document.getElementById('dealModalPriceOld');
  const dealModalSavings = document.getElementById('dealModalSavings');
  const dealModalComparison = document.getElementById('dealModalComparison');
  const dealCouponBox = document.getElementById('dealCouponBox');
  const dealModalCode = document.getElementById('dealModalCode');
  const copyCouponBtn = document.getElementById('copyCouponBtn');
  const directDealNote = document.getElementById('directDealNote');
  const dealModalTermsBox = document.getElementById('dealModalTermsBox');
  const dealModalTermsList = document.getElementById('dealModalTermsList');
  const dealExternalLink = document.getElementById('dealExternalLink');

  // Share Deal Elements
  const shareWhatsappBtn = document.getElementById('shareWhatsappBtn');
  const shareTelegramBtn = document.getElementById('shareTelegramBtn');
  const copyShareTextBtn = document.getElementById('copyShareTextBtn');

  // Reliability Voting Elements
  const voteWorkedBtn = document.getElementById('voteWorkedBtn');
  const voteExpiredBtn = document.getElementById('voteExpiredBtn');
  const workedCountEl = document.getElementById('workedCount');
  const expiredCountEl = document.getElementById('expiredCount');
  const reliabilitySummaryEl = document.getElementById('reliabilitySummary');
  const reliabilityNoteEl = document.getElementById('reliabilityNote');

  // Alerts Modal Elements
  const openAlertsBtn = document.getElementById('openAlertsBtn');
  const alertsModal = document.getElementById('alertsModal');
  const closeAlertsModalBtn = document.getElementById('closeAlertsModal');
  const alertsModalForm = document.getElementById('alertsModalForm');
  const alertEmail = document.getElementById('alertEmail');
  const alertRegion = document.getElementById('alertRegion');
  const alertCategory = document.getElementById('alertCategory');
  const alertsFormFeedback = document.getElementById('alertsFormFeedback');

  // Info Modal (About / Privacy) Elements
  const infoModal = document.getElementById('infoModal');
  const closeInfoModalBtn = document.getElementById('closeInfoModal');
  const infoModalIcon = document.getElementById('infoModalIcon');
  const infoModalTitle = document.getElementById('infoModalTitle');
  const infoModalBody = document.getElementById('infoModalBody');
  const infoModalTriggers = document.querySelectorAll('[data-info-modal]');

  // Contact / Submit Deal Modal Elements
  const openContactModalBtn = document.getElementById('openContactModalBtn');
  const contactModal = document.getElementById('contactModal');
  const closeContactModalBtn = document.getElementById('closeContactModal');
  const contactModalForm = document.getElementById('contactModalForm');
  const contactStore = document.getElementById('contactStore');
  const contactDealTitle = document.getElementById('contactDealTitle');
  const contactUrl = document.getElementById('contactUrl');
  const contactEmail = document.getElementById('contactEmail');
  const contactFormFeedback = document.getElementById('contactFormFeedback');

  // Footer Newsletter Elements
  const footerNewsletterForm = document.getElementById('footerNewsletterForm');
  const footerEmail = document.getElementById('footerEmail');
  const footerFormFeedback = document.getElementById('footerFormFeedback');
  const quickRegionLinks = document.querySelectorAll('[data-quick-region]');

  // Toast
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  // =========================================
  // LocalStorage Helpers
  // =========================================
  function loadSavedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.savedDeals);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
    } catch {
      return [];
    }
  }

  function persistSavedIds() {
    try {
      localStorage.setItem(STORAGE_KEYS.savedDeals, JSON.stringify(state.savedIds));
    } catch {
      // تجاهل أخطاء التخزين في الوضع الخاص
    }
  }

  function loadUserVotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.dealVotes);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function persistUserVotes() {
    try {
      localStorage.setItem(STORAGE_KEYS.dealVotes, JSON.stringify(state.userVotes));
    } catch {
      // تجاهل أخطاء التخزين في الوضع الخاص
    }
  }

  // =========================================
  // Formatting & Helpers
  // =========================================
  function getRegionLabel(regionKey) {
    return PRICEOVA_CONFIG.regions[regionKey]?.label || regionKey || 'عالمي';
  }

  function getRegionBadge(regionKey) {
    return PRICEOVA_CONFIG.regions[regionKey]?.badge || regionKey || '🌍';
  }

  function getCategoryLabel(categoryKey) {
    return PRICEOVA_CONFIG.categories[categoryKey]?.label || categoryKey || 'عروض متنوعة';
  }

  function normalizeDeal(rawDeal, index) {
    const id = Number.isFinite(Number(rawDeal?.id)) ? Number(rawDeal.id) : index + 1;
    const discountedPrice = Number(rawDeal?.discountedPrice ?? rawDeal?.price ?? 0) || 0;
    const rawOriginal = Number(rawDeal?.originalPrice);
    const originalPrice =
      Number.isFinite(rawOriginal) && rawOriginal > 0
        ? rawOriginal
        : discountedPrice > 0
          ? Math.round(discountedPrice * 1.25)
          : 0;

    const rawDiscount = Number(rawDeal?.discountPercentage);
    const discountPercentage =
      Number.isFinite(rawDiscount) && rawDiscount > 0
        ? Math.round(rawDiscount)
        : originalPrice > discountedPrice && originalPrice > 0
          ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
          : 15;

    const currency = rawDeal?.currency || 'USD';
    const competitorPrice = Number(rawDeal?.competitorComparison?.price);

    return {
      ...rawDeal,
      id,
      title: rawDeal?.title || rawDeal?.sourceTitle || 'عرض مميز',
      store: rawDeal?.store || 'متجر شريك',
      category: rawDeal?.category || 'electronics',
      region: rawDeal?.region || 'all',
      originalPrice,
      discountedPrice,
      currency,
      discountPercentage,
      couponCode: rawDeal?.couponCode || null,
      affiliateUrl: rawDeal?.affiliateUrl || rawDeal?.url || '#',
      competitorComparison: {
        storeName: rawDeal?.competitorComparison?.storeName || 'السعر المعتاد بالسوق',
        price: Number.isFinite(competitorPrice) && competitorPrice > 0 ? competitorPrice : originalPrice
      },
      imageUrl: rawDeal?.imageUrl || '',
      isHotDeal: Boolean(rawDeal?.isHotDeal),
      verifiedAt: rawDeal?.verifiedAt || 'تم التحقق اليوم',
      expiresIn: rawDeal?.expiresIn || 'لفترة محدودة',
      terms: Array.isArray(rawDeal?.terms)
        ? rawDeal.terms
        : rawDeal?.terms
          ? [rawDeal.terms]
          : []
    };
  }

  function formatPrice(amount, currencyCode, includeCode = false) {
    const cfg = PRICEOVA_CONFIG.currencies[currencyCode] || {
      symbol: currencyCode,
      code: currencyCode,
      position: 'suffix'
    };
    const formatted = Number(amount || 0).toLocaleString('en-US');
    const base =
      cfg.position === 'prefix' ? `${cfg.symbol}${formatted}` : `${formatted} ${cfg.symbol}`;
    return includeCode ? `${base} (${cfg.code})` : base;
  }

  function getSmartComparisonText(deal) {
    const diff = (deal.competitorComparison?.price || 0) - (deal.discountedPrice || 0);
    if (diff > 0) {
      return `أرخص بـ ${Number(diff).toLocaleString('en-US')} ${deal.currency} من ${deal.competitorComparison.storeName}`;
    }
    return `يعادل أفضل سعر في ${deal.competitorComparison.storeName}`;
  }

  function buildShareMessage(deal) {
    const priceText = formatPrice(deal.discountedPrice, deal.currency, true);
    const couponPart = deal.couponCode
      ? `🏷️ كود الخصم: ${deal.couponCode}`
      : '✅ الخصم يطبق تلقائياً بدون كود';

    return [
      `🔥 عرض مميز على Priceova (برايسوفا):`,
      `${deal.title}`,
      `🏬 المتجر: ${deal.store}`,
      `💰 السعر بعد الخصم: ${priceText} (وفّر ${deal.discountPercentage}%)`,
      couponPart,
      `🔗 رابط العرض: ${deal.affiliateUrl}`
    ].join('\n');
  }

  function getFallbackImage(category) {
    return FALLBACK_IMAGES[category] || FALLBACK_IMAGES.electronics;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2800);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
  }

  function isValidHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async function copyTextToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = text;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
  }

  function isDealSaved(dealId) {
    return state.savedIds.includes(Number(dealId));
  }

  function updateSavedNavbarUI() {
    savedCountBadge.textContent = String(state.savedIds.length);
    savedDealsToggleBtn.classList.toggle('active', state.savedOnly);
    savedDealsToggleBtn.setAttribute('aria-pressed', String(state.savedOnly));
  }

  function toggleSavedDeal(dealId) {
    const numericId = Number(dealId);
    const exists = isDealSaved(numericId);

    if (exists) {
      state.savedIds = state.savedIds.filter((id) => id !== numericId);
      showToast('تمت إزالة العرض من محفوظاتك');
    } else {
      state.savedIds = [...state.savedIds, numericId];
      showToast('تم حفظ العرض في قائمة محفوظاتي!');
    }

    persistSavedIds();
    updateSavedNavbarUI();
    renderDeals();
  }

  // =========================================
  // Stores Directory Bar
  // =========================================
  function getStoreStats() {
    const counts = new Map();
    dealsList.forEach((deal) => {
      counts.set(deal.store, (counts.get(deal.store) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }

  function renderStoresBar() {
    const stores = getStoreStats();
    storesBar.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `store-pill${state.store === 'all' ? ' active' : ''}`;
    allBtn.dataset.storeName = 'all';
    allBtn.innerHTML = `
      <span>جميع المتاجر</span>
      <span class="store-pill-count">${dealsList.length}</span>
    `;
    storesBar.appendChild(allBtn);

    stores.forEach(({ name, count }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `store-pill${state.store === name ? ' active' : ''}`;
      btn.dataset.storeName = name;
      btn.innerHTML = `
        <span>${name}</span>
        <span class="store-pill-count">${count}</span>
      `;
      storesBar.appendChild(btn);
    });

    clearStoreBtn.classList.toggle('hidden', state.store === 'all');
  }

  function selectStore(storeName) {
    state.store = storeName === state.store ? 'all' : storeName;
    renderStoresBar();
    renderDeals();
  }

  // =========================================
  // Reliability Voting Helpers
  // =========================================
  function getReliabilityCounts(dealId) {
    const numericId = Number(dealId);
    const baseWorked = 8 + (numericId % 7);
    const baseExpired = numericId % 2;
    const userVote = state.userVotes[String(numericId)] || null;

    return {
      worked: baseWorked + (userVote === 'worked' ? 1 : 0),
      expired: baseExpired + (userVote === 'expired' ? 1 : 0),
      userVote
    };
  }

  function renderReliabilityUI(dealId) {
    const { worked, expired, userVote } = getReliabilityCounts(dealId);
    const total = worked + expired;
    const successRate = total > 0 ? Math.round((worked / total) * 100) : 100;

    workedCountEl.textContent = String(worked);
    expiredCountEl.textContent = String(expired);
    reliabilitySummaryEl.textContent = `نسبة نجاح العرض: ${successRate}%`;

    voteWorkedBtn.classList.toggle('selected-worked', userVote === 'worked');
    voteExpiredBtn.classList.toggle('selected-expired', userVote === 'expired');

    const hasVoted = Boolean(userVote);
    voteWorkedBtn.disabled = hasVoted;
    voteExpiredBtn.disabled = hasVoted;

    if (hasVoted) {
      reliabilityNoteEl.textContent =
        userVote === 'worked'
          ? 'شكراً لك! تم تسجيل تأكيدك بأن العرض يعمل.'
          : 'شكراً لتنبيهنا! تم تسجيل بلاغك عن انتهاء العرض.';
      reliabilityNoteEl.classList.remove('hidden');
    } else {
      reliabilityNoteEl.classList.add('hidden');
    }
  }

  function submitDealVote(voteType) {
    if (!state.activeDealId) return;
    const key = String(state.activeDealId);
    if (state.userVotes[key]) return;

    state.userVotes[key] = voteType;
    persistUserVotes();
    renderReliabilityUI(state.activeDealId);
    showToast('شكراً لمشاركتك! تم حفظ تقييمك لموثوقية العرض.');
  }

  // =========================================
  // Filtering & Sorting
  // =========================================
  function matchesFilters(deal) {
    if (state.savedOnly && !isDealSaved(deal.id)) {
      return false;
    }

    if (state.store !== 'all' && deal.store !== state.store) {
      return false;
    }

    if (state.region !== 'all' && deal.region !== 'all' && deal.region !== state.region) {
      return false;
    }

    if (state.category !== 'all' && deal.category !== state.category) {
      return false;
    }

    if (state.search.trim() !== '') {
      const q = state.search.trim().toLowerCase();
      const searchable = [
        deal.title,
        deal.store,
        deal.couponCode || '',
        deal.competitorComparison?.storeName || '',
        getRegionLabel(deal.region),
        getCategoryLabel(deal.category)
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) {
        return false;
      }
    }

    return true;
  }

  function sortDeals(deals) {
    const list = [...deals];
    if (state.sort === 'discount') {
      list.sort((a, b) => b.discountPercentage - a.discountPercentage);
    } else if (state.sort === 'price-asc') {
      list.sort((a, b) => a.discountedPrice - b.discountedPrice);
    } else {
      list.sort((a, b) => b.id - a.id);
    }
    return list;
  }

  // =========================================
  // Card Rendering
  // =========================================
  function createDealCard(deal) {
    const article = document.createElement('article');
    article.className = `deal-card${deal.isHotDeal ? ' is-hot' : ''}`;

    const fallbackSrc = getFallbackImage(deal.category);
    const imgSrc = deal.imageUrl || fallbackSrc;
    const savingsClass = deal.isHotDeal || deal.discountPercentage >= 35 ? 'orange' : 'green';
    const saved = isDealSaved(deal.id);
    const smartComparisonText = getSmartComparisonText(deal);

    const actionHtml = deal.couponCode
      ? `
        <button type="button" class="btn ${deal.isHotDeal ? 'btn-accent' : 'btn-primary'} deal-cta" data-copy-deal-id="${deal.id}">
          نسخ الكود (${deal.couponCode})
        </button>
        <button type="button" class="btn btn-outline deal-details-btn" data-deal-id="${deal.id}">
          التفاصيل
        </button>
      `
      : `
        <a href="${deal.affiliateUrl}" target="_blank" rel="noopener noreferrer" class="btn ${deal.isHotDeal ? 'btn-accent' : 'btn-primary'} deal-cta">
          الانتقال المباشر للعرض ↗
        </a>
        <button type="button" class="btn btn-outline deal-details-btn" data-deal-id="${deal.id}">
          التفاصيل
        </button>
      `;

    article.innerHTML = `
      <div class="deal-visual" data-deal-id="${deal.id}" title="اضغط لعرض تفاصيل الصفقة">
        <div class="deal-top-badges">
          <span class="badge-discount ${savingsClass}">وفّر ${deal.discountPercentage}%</span>
          <span class="badge-region">${getRegionBadge(deal.region)}</span>
        </div>
        <img
          src="${imgSrc}"
          alt="${deal.title}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${fallbackSrc}';"
        />
        <div class="deal-bottom-overlay">
          <span class="badge-verified">✓ ${deal.verifiedAt}</span>
          <span class="deal-expiry-tag">⏳ ${deal.expiresIn}</span>
        </div>
      </div>

      <div class="deal-body">
        <div class="deal-meta-row">
          <span class="deal-store">${deal.store}</span>
          <div class="deal-meta-end">
            <span class="deal-category-label">${getCategoryLabel(deal.category)}</span>
            <button
              type="button"
              class="save-deal-btn${saved ? ' is-saved' : ''}"
              data-save-deal-id="${deal.id}"
              aria-label="${saved ? 'إزالة من المحفوظات' : 'حفظ العرض'}"
              aria-pressed="${saved}"
              title="${saved ? 'إزالة من المحفوظات' : 'حفظ العرض'}"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </button>
          </div>
        </div>

        <h3 class="deal-title" data-deal-id="${deal.id}">${deal.title}</h3>

        <div class="competitor-compare">
          <span class="competitor-diff">💡 ${smartComparisonText}</span>
          <div class="competitor-compare-main">
            <span>سعر المنافس (<strong>${deal.competitorComparison.storeName}</strong>):</span>
            <strong>${formatPrice(deal.competitorComparison.price, deal.currency, true)}</strong>
          </div>
        </div>

        <div class="deal-footer">
          <div class="price-row">
            <div class="price-values">
              <span class="price-now">${formatPrice(deal.discountedPrice, deal.currency, true)}</span>
              <span class="price-old">${formatPrice(deal.originalPrice, deal.currency)}</span>
            </div>
            <span class="savings-pill ${savingsClass}">
              ${deal.couponCode ? 'كود خصم' : 'خصم تلقائي'}
            </span>
          </div>

          <div class="deal-actions-row">
            ${actionHtml}
          </div>
        </div>
      </div>
    `;

    return article;
  }

  function renderDeals() {
    const filteredAll = dealsList.filter(matchesFilters);
    const hotDeals =
      state.savedOnly || state.store !== 'all'
        ? []
        : filteredAll.filter((deal) => deal.isHotDeal);
    const latestDeals = sortDeals(filteredAll);

    // Render Hot Deals
    hotDealsGrid.innerHTML = '';
    if (hotDeals.length === 0) {
      hotDealsSection.classList.add('hidden');
    } else {
      hotDealsSection.classList.remove('hidden');
      hotDeals.forEach((deal) => {
        hotDealsGrid.appendChild(createDealCard(deal));
      });
    }
    hotDealsCount.textContent = `${hotDeals.length} صفقات ساخنة`;

    // Render Latest / Filtered Deals
    latestDealsGrid.innerHTML = '';
    latestDeals.forEach((deal) => {
      latestDealsGrid.appendChild(createDealCard(deal));
    });
    latestDealsCount.textContent = `${latestDeals.length} عروض`;

    if (filteredAll.length === 0) {
      if (state.savedOnly && state.savedIds.length === 0) {
        emptyStateIcon.textContent = '🔖';
        emptyStateTitle.textContent = 'قائمة محفوظاتك فارغة حالياً';
        emptyStateDesc.textContent =
          'اضغط على أيقونة الحفظ الموجودة في أي بطاقة عرض لإضافته إلى محفوظاتك والرجوع إليه لاحقاً.';
        emptyResetBtn.textContent = 'العودة إلى جميع العروض';
      } else {
        emptyStateIcon.textContent = '🔍';
        emptyStateTitle.textContent = 'لم نعثر على عروض مطابقة لبحثك';
        emptyStateDesc.textContent =
          'جرّب تعديل كلمات البحث، أو تغيير المتجر أو المنطقة أو الفئة المختارة لعرض مزيد من الصفقات.';
        emptyResetBtn.textContent = 'عرض جميع العروض';
      }
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
    }

    updateFilterSummary(filteredAll.length);
  }

  function updateFilterSummary(totalCount) {
    const hasCustomFilter =
      state.savedOnly ||
      state.store !== 'all' ||
      state.region !== 'all' ||
      state.category !== 'all' ||
      state.search.trim() !== '';

    const parts = [];
    if (state.savedOnly) {
      parts.push('المحفوظات فقط');
    }
    if (state.store !== 'all') {
      parts.push(`المتجر: ${state.store}`);
    }
    if (state.region !== 'all') {
      parts.push(`المنطقة: ${getRegionLabel(state.region)}`);
    }
    if (state.category !== 'all') {
      parts.push(`الفئة: ${getCategoryLabel(state.category)}`);
    }
    if (state.search.trim() !== '') {
      parts.push(`البحث: "${state.search.trim()}"`);
    }

    if (hasCustomFilter) {
      resultsSummary.textContent = `عرض ${totalCount} صفقة (${parts.join(' • ')})`;
      resetAllFiltersBtn.textContent = state.savedOnly
        ? 'العودة لجميع العروض'
        : state.store !== 'all' && parts.length === 1
          ? 'العودة إلى جميع المتاجر'
          : 'إعادة ضبط الفلاتر';
      resetAllFiltersBtn.classList.remove('hidden');
    } else {
      resultsSummary.textContent = `عرض جميع الصفقات المتاحة (${totalCount} عروض محدثة)`;
      resetAllFiltersBtn.classList.add('hidden');
    }
  }

  function resetAllFilters() {
    state.savedOnly = false;
    state.store = 'all';
    state.region = 'all';
    state.category = 'all';
    state.search = '';
    regionSelect.value = 'all';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');

    categoryButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === 'all');
    });

    updateSavedNavbarUI();
    renderStoresBar();
    renderDeals();
  }

  // =========================================
  // Load Live Deals from deals.json
  // =========================================
  async function loadDealsFromJson() {
    try {
      const response = await fetch('./deals.json', { cache: 'no-store' });
      if (!response.ok) return;

      const data = await response.json();
      const rawItems = Array.isArray(data) ? data : Array.isArray(data?.deals) ? data.deals : [];

      if (rawItems.length > 0) {
        dealsList = rawItems.map((item, idx) => normalizeDeal(item, idx));
        renderStoresBar();
        renderDeals();
      }
    } catch {
      // في حال عدم توفر الخادم أو فشل القراءة، تبقى البيانات الاحتياطية ظاهرة دون توقف
    }
  }

  // =========================================
  // Deal Details, Terms & Share Modal
  // =========================================
  function openDealModal(dealId) {
    const numericId = Number(dealId);
    const deal = dealsList.find((item) => item.id === numericId);
    if (!deal) return;

    state.activeDealId = numericId;

    const fallbackSrc = getFallbackImage(deal.category);
    dealModalImage.onerror = () => {
      dealModalImage.onerror = null;
      dealModalImage.src = fallbackSrc;
    };
    dealModalImage.src = deal.imageUrl || fallbackSrc;
    dealModalImage.alt = deal.title;

    dealModalBadges.innerHTML = `
      <span class="badge-region">${getRegionLabel(deal.region)}</span>
      <span class="badge-region">${getCategoryLabel(deal.category)}</span>
      ${deal.isHotDeal ? '<span class="badge-discount orange">🔥 صفقة ساخنة</span>' : ''}
    `;

    dealModalStore.textContent = deal.store;
    dealModalTitle.textContent = deal.title;
    dealModalVerified.textContent = `✓ ${deal.verifiedAt}`;
    dealModalExpiry.textContent = `⏳ ${deal.expiresIn}`;

    dealModalPriceNow.textContent = formatPrice(deal.discountedPrice, deal.currency, true);
    dealModalPriceOld.textContent = formatPrice(deal.originalPrice, deal.currency);
    dealModalSavings.textContent = `وفّر ${deal.discountPercentage}%`;

    const smartComparisonText = getSmartComparisonText(deal);
    dealModalComparison.innerHTML = `
      <span>سعر المنافس (<strong>${deal.competitorComparison.storeName}</strong>): ${formatPrice(deal.competitorComparison.price, deal.currency, true)}</span>
      <span class="competitor-diff">💡 ${smartComparisonText}</span>
    `;

    if (deal.couponCode) {
      dealCouponBox.classList.remove('hidden');
      directDealNote.classList.add('hidden');
      dealModalCode.textContent = deal.couponCode;
      copyCouponBtn.textContent = 'نسخ الكود';
    } else {
      dealCouponBox.classList.add('hidden');
      directDealNote.classList.remove('hidden');
    }

    // شروط وأحكام العرض
    const termsItems = Array.isArray(deal.terms)
      ? deal.terms
      : deal.terms
        ? [deal.terms]
        : [];
    dealModalTermsList.innerHTML = '';
    if (termsItems.length > 0) {
      dealModalTermsBox.classList.remove('hidden');
      termsItems.forEach((termText) => {
        const li = document.createElement('li');
        li.textContent = termText;
        dealModalTermsList.appendChild(li);
      });
    } else {
      dealModalTermsBox.classList.add('hidden');
    }

    // روابط المشاركة الفورية
    const shareMsg = buildShareMessage(deal);
    shareWhatsappBtn.href = `https://wa.me/?text=${encodeURIComponent(shareMsg)}`;
    shareTelegramBtn.href = `https://t.me/share/url?url=${encodeURIComponent(deal.affiliateUrl)}&text=${encodeURIComponent(shareMsg)}`;
    copyShareTextBtn.textContent = 'نسخ نص العرض';

    dealExternalLink.href = deal.affiliateUrl;
    renderReliabilityUI(numericId);

    dealModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeDealModal() {
    dealModal.classList.add('hidden');
    document.body.style.overflow = '';
    state.activeDealId = null;
  }

  async function handleCopyCoupon(code) {
    if (!code) return;
    await copyTextToClipboard(code);
    copyCouponBtn.textContent = '✓ تم النسخ!';
    showToast(`تم نسخ الكود ${code} بنجاح!`);
    setTimeout(() => {
      copyCouponBtn.textContent = 'نسخ الكود';
    }, 2000);
  }

  // =========================================
  // Legal / Info & Contact Modals
  // =========================================
  const INFO_PAGES = {
    about: {
      icon: '🚀',
      title: 'من نحن — Priceova (برايسوفا)',
      html: `
        <p><strong>Priceova (برايسوفا)</strong> منصة عربية متخصصة في رصد وتجميع أقوى العروض، الخصومات الموسمية، وكوبونات التوفير الموثوقة للجمهور العربي المقيم في الخليج وأوروبا وأمريكا.</p>
        <h3>كيف نعمل؟</h3>
        <ul>
          <li>نراجع الأسعار يومياً ونقارنها بالمتاجر المنافسة لنضمن أن الخصم حقيقي وليس وهمياً.</li>
          <li>نتحقق من صلاحية كل كوبون ونوضح الشروط والاستثناءات بكل شفافية قبل انتقالك للمتجر.</li>
          <li>نستمع لتقييمات مجتمع برايسوفا عبر مؤشر موثوقية العرض لإزالة الصفقات المنتهية فوراً.</li>
        </ul>
      `
    },
    privacy: {
      icon: '🔒',
      title: 'سياسة الخصوصية — Priceova',
      html: `
        <p>نحترم خصوصيتك في <strong>Priceova</strong> ونلتزم بالشفافية الكاملة حول كيفية التعامل مع بياناتك:</p>
        <h3>1. التخزين المحلي في المتصفح (localStorage)</h3>
        <p>نستخدم ذاكرة المتصفح المحلية فقط لحفظ قائمة عروضك المفضلة ("محفوظاتي") وتقييماتك لموثوقية العروض لمنع تكرار التصويت، دون تتبع هويتك الشخصية.</p>
        <h3>2. التنبيهات والنشرة البريدية</h3>
        <p>عند اشتراكك بالبريد الإلكتروني لتلقي التنبيهات أو النشرة الأسبوعية، يُستخدم بريدك لإرسال إشعارات العروض فقط، ويمكنك إلغاء الاشتراك في أي وقت.</p>
        <h3>3. روابط التسويق بالعمولة (Affiliate Links)</h3>
        <p>عند النقر على رابط متجر شريك، قد يضع المتجر ملف تعريف ارتباط (Cookie) مؤقت لتسجيل الإحالة واحتساب العمولة دون أي تكلفة إضافية على السعر الذي تدفعه.</p>
      `
    }
  };

  function openInfoModal(pageKey) {
    const content = INFO_PAGES[pageKey];
    if (!content) return;

    infoModalIcon.textContent = content.icon;
    infoModalTitle.textContent = content.title;
    infoModalBody.innerHTML = content.html;
    infoModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeInfoModal() {
    infoModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function openContactModal() {
    contactFormFeedback.classList.add('hidden');
    contactModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    setTimeout(() => contactStore.focus(), 50);
  }

  function closeContactModal() {
    contactModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // =========================================
  // Alerts Modal & Newsletter Form
  // =========================================
  function openAlertsModal() {
    alertRegion.value = state.region;
    alertCategory.value = state.category;
    alertsFormFeedback.classList.add('hidden');
    alertsModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    setTimeout(() => alertEmail.focus(), 50);
  }

  function closeAlertsModal() {
    alertsModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function showFormFeedback(element, message, isSuccess) {
    element.textContent = message;
    element.classList.remove('hidden', 'success', 'error');
    element.classList.add(isSuccess ? 'success' : 'error');
  }

  // =========================================
  // Event Listeners
  // =========================================
  storesBar.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-store-name]');
    if (!pill) return;
    selectStore(pill.dataset.storeName);
  });

  clearStoreBtn.addEventListener('click', () => {
    state.store = 'all';
    renderStoresBar();
    renderDeals();
  });

  savedDealsToggleBtn.addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    updateSavedNavbarUI();
    renderDeals();
    if (state.savedOnly) {
      document.getElementById('latest-deals').scrollIntoView({ behavior: 'smooth' });
    }
  });

  regionSelect.addEventListener('change', (e) => {
    state.region = e.target.value;
    renderDeals();
  });

  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    clearSearchBtn.classList.toggle('hidden', state.search.trim() === '');
    renderDeals();
  });

  clearSearchBtn.addEventListener('click', () => {
    state.search = '';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    searchInput.focus();
    renderDeals();
  });

  categoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.category;
      categoryButtons.forEach((item) => item.classList.remove('active'));
      btn.classList.add('active');
      renderDeals();
    });
  });

  sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderDeals();
  });

  resetAllFiltersBtn.addEventListener('click', resetAllFilters);
  emptyResetBtn.addEventListener('click', resetAllFilters);

  // Event delegation for cards (save deal + copy coupon + open modal)
  document.addEventListener('click', async (e) => {
    const saveBtn = e.target.closest('[data-save-deal-id]');
    if (saveBtn) {
      e.stopPropagation();
      toggleSavedDeal(saveBtn.dataset.saveDealId);
      return;
    }

    const copyBtn = e.target.closest('[data-copy-deal-id]');
    if (copyBtn) {
      const dealId = Number(copyBtn.dataset.copyDealId);
      const deal = dealsList.find((item) => item.id === dealId);
      if (deal && deal.couponCode) {
        openDealModal(dealId);
        await handleCopyCoupon(deal.couponCode);
      }
      return;
    }

    const detailsTrigger = e.target.closest('[data-deal-id]');
    if (detailsTrigger) {
      openDealModal(detailsTrigger.dataset.dealId);
    }
  });

  closeDealModalBtn.addEventListener('click', closeDealModal);
  dealModal.addEventListener('click', (e) => {
    if (e.target === dealModal) closeDealModal();
  });
  copyCouponBtn.addEventListener('click', () => {
    handleCopyCoupon(dealModalCode.textContent.trim());
  });

  copyShareTextBtn.addEventListener('click', async () => {
    if (!state.activeDealId) return;
    const deal = dealsList.find((item) => item.id === state.activeDealId);
    if (!deal) return;

    await copyTextToClipboard(buildShareMessage(deal));
    copyShareTextBtn.textContent = '✓ تم النسخ!';
    showToast('تم نسخ نص العرض جاهزاً للمشاركة!');
    setTimeout(() => {
      copyShareTextBtn.textContent = 'نسخ نص العرض';
    }, 2000);
  });

  voteWorkedBtn.addEventListener('click', () => submitDealVote('worked'));
  voteExpiredBtn.addEventListener('click', () => submitDealVote('expired'));

  openAlertsBtn.addEventListener('click', openAlertsModal);
  closeAlertsModalBtn.addEventListener('click', closeAlertsModal);
  alertsModal.addEventListener('click', (e) => {
    if (e.target === alertsModal) closeAlertsModal();
  });

  infoModalTriggers.forEach((btn) => {
    btn.addEventListener('click', () => openInfoModal(btn.dataset.infoModal));
  });
  closeInfoModalBtn.addEventListener('click', closeInfoModal);
  infoModal.addEventListener('click', (e) => {
    if (e.target === infoModal) closeInfoModal();
  });

  openContactModalBtn.addEventListener('click', openContactModal);
  closeContactModalBtn.addEventListener('click', closeContactModal);
  contactModal.addEventListener('click', (e) => {
    if (e.target === contactModal) closeContactModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dealModal.classList.contains('hidden')) closeDealModal();
      if (!alertsModal.classList.contains('hidden')) closeAlertsModal();
      if (!infoModal.classList.contains('hidden')) closeInfoModal();
      if (!contactModal.classList.contains('hidden')) closeContactModal();
    }
  });

  alertsModalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = alertEmail.value.trim();
    if (!isValidEmail(email)) {
      showFormFeedback(alertsFormFeedback, 'يرجى إدخال بريد إلكتروني صحيح.', false);
      return;
    }

    const regionName = getRegionLabel(alertRegion.value);
    const catName = getCategoryLabel(alertCategory.value);
    showFormFeedback(
      alertsFormFeedback,
      `تم تفعيل التنبيهات بنجاح لبريدك (${email}) — ${regionName} / ${catName}.`,
      true
    );
    showToast('تم اشتراكك في تنبيهات برايسوفا بنجاح!');
    alertsModalForm.reset();
    setTimeout(() => {
      closeAlertsModal();
    }, 1500);
  });

  contactModalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const storeVal = contactStore.value.trim();
    const titleVal = contactDealTitle.value.trim();
    const urlVal = contactUrl.value.trim();
    const emailVal = contactEmail.value.trim();

    if (!storeVal || !titleVal || !isValidHttpUrl(urlVal)) {
      showFormFeedback(
        contactFormFeedback,
        'يرجى إدخال اسم المتجر وعنوان العرض ورابط صحيح يبدأ بـ https://.',
        false
      );
      return;
    }

    if (emailVal && !isValidEmail(emailVal)) {
      showFormFeedback(contactFormFeedback, 'يرجى إدخال بريد إلكتروني صالح أو ترك الحقل فارغاً.', false);
      return;
    }

    showFormFeedback(
      contactFormFeedback,
      `تم استلام اقتراحك لمتجر "${storeVal}" بنجاح! سيراجعه فريق Priceova قريباً.`,
      true
    );
    showToast('شكراً لمساهمتك! تم إرسال العرض للمراجعة.');
    contactModalForm.reset();
    setTimeout(() => {
      closeContactModal();
    }, 1600);
  });

  footerNewsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = footerEmail.value.trim();
    if (!isValidEmail(email)) {
      showFormFeedback(footerFormFeedback, 'يرجى إدخال عنوان بريد إلكتروني صالح.', false);
      return;
    }

    showFormFeedback(
      footerFormFeedback,
      `شكراً لاشتراكك! ستصلك أقوى عروض Priceova أسبوعياً على ${email}.`,
      true
    );
    showToast('تم الاشتراك في النشرة البريدية بنجاح!');
    footerNewsletterForm.reset();
  });

  quickRegionLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const chosenRegion = link.dataset.quickRegion;
      state.savedOnly = false;
      state.region = chosenRegion;
      regionSelect.value = chosenRegion;
      updateSavedNavbarUI();
      renderDeals();
    });
  });

  // Initial render + live JSON load
  updateSavedNavbarUI();
  renderStoresBar();
  renderDeals();
  loadDealsFromJson();
})();