// ==========================================================================
// EPRIS STOREFRONT SCRIPT
// Luxury Minimalist Theme + Flipkart E-Commerce UX Features
// Features: Dynamic Catalog, Flash Deals Countdown, Fast Pincode Check,
//           Wishlist Toggle, Quick Add to Cart, Live Search & Multi-Filters
// ==========================================================================

// Global state
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
let allCatalogProducts = [];
let currentCategory = 'all';
let currentPriceRange = 'all';
let currentSearch = '';
let currentSort = 'featured';

// Curated 15 EPRIS Luxury Products (with Flipkart UX metadata: ratings, discounts, delivery)
const fallbackProducts = [
    {
        id: 1,
        name: 'Premium Casual T-Shirt',
        price: 1299,
        originalPrice: 1999,
        discount: '35% OFF',
        category: 'Men',
        image: 'assets/images/product-1.svg',
        rating: 4.8,
        reviewCount: 254,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'High-quality premium cotton t-shirt crafted with 100% organic combed cotton for effortless everyday luxury.'
    },
    {
        id: 2,
        name: 'Classic Polo Shirt',
        price: 899,
        originalPrice: 1299,
        discount: '30% OFF',
        category: 'Men',
        image: 'assets/images/product-2.svg',
        rating: 4.9,
        reviewCount: 182,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Refined pique cotton polo with structured collar and tailored silhouette for smart casual elegance.'
    },
    {
        id: 3,
        name: 'Denim Jacket',
        price: 1799,
        originalPrice: 2499,
        discount: '28% OFF',
        category: 'Men',
        image: 'assets/images/product-3.svg',
        rating: 4.9,
        reviewCount: 312,
        deliveryDays: 3,
        isNew: true,
        inStock: true,
        description: 'Vintage-washed premium selvedge denim jacket with custom matte black hardware.'
    },
    {
        id: 4,
        name: 'Casual Shorts',
        price: 699,
        originalPrice: 999,
        discount: '30% OFF',
        category: 'Men',
        image: 'assets/images/product-4.svg',
        rating: 4.7,
        reviewCount: 94,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Breathable linen-cotton blend relaxed fit shorts with drawstring waist.'
    },
    {
        id: 5,
        name: 'Premium Hoodie',
        price: 1499,
        originalPrice: 2199,
        discount: '32% OFF',
        category: 'Men',
        image: 'assets/images/product-5.svg',
        rating: 4.8,
        reviewCount: 228,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Heavyweight brushed fleece hoodie designed for superior warmth and minimalist street aesthetic.'
    },
    {
        id: 6,
        name: "Women's Summer Dress",
        price: 1299,
        originalPrice: 1899,
        discount: '31% OFF',
        category: 'Women',
        image: 'assets/images/product-6.svg',
        rating: 4.9,
        reviewCount: 165,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'Breezy tiered midi dress crafted from breathable rayon crepe in a graceful silhouette.'
    },
    {
        id: 7,
        name: "Women's Denim Shorts",
        price: 799,
        originalPrice: 1199,
        discount: '33% OFF',
        category: 'Women',
        image: 'assets/images/product-7.svg',
        rating: 4.6,
        reviewCount: 78,
        deliveryDays: 3,
        isNew: false,
        inStock: true,
        description: 'High-waisted distressed denim shorts with raw hem and stretch comfort.'
    },
    {
        id: 8,
        name: "Women's Blazer",
        price: 1999,
        originalPrice: 2799,
        discount: '28% OFF',
        category: 'Women',
        image: 'assets/images/product-8.svg',
        rating: 5.0,
        reviewCount: 142,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'Structured double-breasted power blazer tailored with fine twill suiting fabric.'
    },
    {
        id: 9,
        name: 'Classic Sneakers',
        price: 1999,
        originalPrice: 2699,
        discount: '26% OFF',
        category: 'Shoes',
        image: 'assets/images/product-9.svg',
        rating: 4.8,
        reviewCount: 420,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'Minimalist low-top leather sneakers with vulcanized rubber sole and memory foam footbed.'
    },
    {
        id: 10,
        name: 'Leather Formal Shoes',
        price: 2499,
        originalPrice: 3499,
        discount: '29% OFF',
        category: 'Shoes',
        image: 'assets/images/product-10.svg',
        rating: 4.9,
        reviewCount: 188,
        deliveryDays: 3,
        isNew: false,
        inStock: true,
        description: 'Handcrafted full-grain leather oxford brogues with Goodyear welt construction.'
    },
    {
        id: 11,
        name: 'Running Shoes',
        price: 2299,
        originalPrice: 2999,
        discount: '23% OFF',
        category: 'Shoes',
        image: 'assets/images/product-11.svg',
        rating: 4.7,
        reviewCount: 215,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'Featherlight engineered mesh running shoes with responsive energy-return cushioning.'
    },
    {
        id: 12,
        name: "Women's Elegant Top",
        price: 899,
        originalPrice: 1299,
        discount: '30% OFF',
        category: 'Women',
        image: 'assets/images/product-12.svg',
        rating: 4.8,
        reviewCount: 96,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Draped silk-finish cowl neck top designed for effortless day-to-night styling.'
    },
    {
        id: 13,
        name: "Men's Cargo Pants",
        price: 1199,
        originalPrice: 1699,
        discount: '29% OFF',
        category: 'Men',
        image: 'assets/images/product-13.svg',
        rating: 4.6,
        reviewCount: 110,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Relaxed utility cargo pants with multiple reinforced pockets and articulated knees.'
    },
    {
        id: 14,
        name: "Women's Jeans",
        price: 1099,
        originalPrice: 1599,
        discount: '31% OFF',
        category: 'Women',
        image: 'assets/images/product-14.svg',
        rating: 4.7,
        reviewCount: 174,
        deliveryDays: 2,
        isNew: true,
        inStock: true,
        description: 'High-rise slim straight stretch denim jeans with flattering contour fit.'
    },
    {
        id: 15,
        name: 'Formal Shirt',
        price: 899,
        originalPrice: 1399,
        discount: '36% OFF',
        category: 'Men',
        image: 'assets/images/product-15.svg',
        rating: 4.8,
        reviewCount: 130,
        deliveryDays: 2,
        isNew: false,
        inStock: true,
        description: 'Crisp easy-iron 100% Egyptian cotton dress shirt with semi-spread collar.'
    }
];

// Product lookup
function getProductById(id) {
    const numId = parseInt(id, 10);
    return allCatalogProducts.find(p => p.id === numId) || fallbackProducts.find(p => p.id === numId) || fallbackProducts[0];
}

// Navigation helpers
function viewProduct(id) {
    const product = (allCatalogProducts || []).find(p => String(p.id) === String(id))
        || (fallbackProducts || []).find(p => String(p.id) === String(id))
        || (JSON.parse(localStorage.getItem('recentlyViewed') || '[]').find(p => String(p.id) === String(id)));
    if (product) {
        try {
            sessionStorage.setItem('eprisSelectedProduct', JSON.stringify(product));
        } catch (e) {}
    }
    window.location.href = `product-detail.html?id=${id}`;
}

function showCart() {
    if (window.location.pathname.endsWith('cart.html')) return;
    openMiniBag();
}

function login() {
    const token = localStorage.getItem('authToken');
    const role = localStorage.getItem('userRole');
    if (token) {
        window.location.href = role === 'admin' ? 'admin.html' : 'profile.html';
    } else {
        window.location.href = 'login.html';
    }
}

function shopMen() {
    filterCategory('Men');
}

function shopWomen() {
    filterCategory('Women');
}

function shopShoes() {
    filterCategory('Shoes');
}

function shopNow() {
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
    } else {
        window.location.href = 'index.html#catalog';
    }
}

// --------------------------------------------------------------------------
// 1. FLIPKART FEATURE: FLASH DEALS LIVE COUNTDOWN TIMER
// --------------------------------------------------------------------------
function initDealsTimer() {
    const hoursEl = document.getElementById('dealHours');
    const minsEl = document.getElementById('dealMins');
    const secsEl = document.getElementById('dealSecs');
    if (!hoursEl || !minsEl || !secsEl) return;

    function updateTimer() {
        const now = new Date();
        // End of today
        const midnight = new Date(now);
        midnight.setHours(23, 59, 59, 999);
        const diff = midnight - now;

        if (diff <= 0) {
            hoursEl.textContent = '00';
            minsEl.textContent = '00';
            secsEl.textContent = '00';
            return;
        }

        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        hoursEl.textContent = String(h).padStart(2, '0');
        minsEl.textContent = String(m).padStart(2, '0');
        secsEl.textContent = String(s).padStart(2, '0');
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}

// --------------------------------------------------------------------------
// 2. STOREFRONT CATALOG WITH ADVANCED FILTERING & SORTING
// --------------------------------------------------------------------------
async function loadStorefrontCatalog() {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    try {
        if (typeof apiRequest === 'function') {
            const data = await apiRequest('/products');
            allCatalogProducts = (data && data.products && data.products.length) ? data.products : fallbackProducts;
        } else {
            allCatalogProducts = fallbackProducts;
        }
    } catch (err) {
        console.warn('EPRIS API unreachable, using curated catalog:', err.message);
        allCatalogProducts = fallbackProducts;
    }

    // Ensure all products have discounts and delivery days
    allCatalogProducts = allCatalogProducts.map(p => {
        const orig = p.originalPrice || Math.round(p.price * 1.4);
        const calcDiscount = Math.round(((orig - p.price) / orig) * 100);
        return {
            ...p,
            originalPrice: orig,
            discount: p.discount || `${calcDiscount}% OFF`,
            rating: p.rating || 4.8,
            reviewCount: p.reviewCount || 150,
            deliveryDays: p.deliveryDays || 2
        };
    });

    renderCatalog();
    updateNavCartCount();
}

function renderCatalog() {
    const grid = document.getElementById('productGrid');
    const noResults = document.getElementById('noResultsState');
    const countEl = document.getElementById('resultsCount');
    if (!grid) return;

    let filtered = [...allCatalogProducts];

    // 1. Category / Special filter
    if (currentCategory && currentCategory !== 'all') {
        if (currentCategory === 'new') {
            filtered = filtered.filter(p => p.isNew || p.id <= 5);
        } else if (currentCategory === 'under1000') {
            filtered = filtered.filter(p => p.price <= 1000);
        } else if (currentCategory === 'deals') {
            filtered = filtered.filter(p => {
                const pct = parseInt(String(p.discount).replace(/\D/g, ''), 10) || 0;
                return pct >= 30;
            });
        } else {
            filtered = filtered.filter(p => p.category && p.category.toLowerCase() === currentCategory.toLowerCase());
        }
    }

    // 2. Price range filter
    if (currentPriceRange === 'under1000') {
        filtered = filtered.filter(p => Number(p.price) < 1000);
    } else if (currentPriceRange === '1000-2000') {
        filtered = filtered.filter(p => Number(p.price) >= 1000 && Number(p.price) <= 2000);
    } else if (currentPriceRange === '2000plus') {
        filtered = filtered.filter(p => Number(p.price) > 2000);
    }

    // 3. Search filter
    if (currentSearch && currentSearch.trim()) {
        const query = currentSearch.trim().toLowerCase();
        filtered = filtered.filter(p =>
            (p.name && p.name.toLowerCase().includes(query)) ||
            (p.category && p.category.toLowerCase().includes(query)) ||
            (p.description && p.description.toLowerCase().includes(query))
        );
    }

    // 3. Sorting
    if (currentSort === 'price-asc') {
        filtered.sort((a, b) => a.price - b.price);
    } else if (currentSort === 'price-desc') {
        filtered.sort((a, b) => b.price - a.price);
    } else if (currentSort === 'rating') {
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (currentSort === 'discount') {
        filtered.sort((a, b) => {
            const da = parseInt(String(a.discount).replace(/\D/g, ''), 10) || 0;
            const db = parseInt(String(b.discount).replace(/\D/g, ''), 10) || 0;
            return db - da;
        });
    } else if (currentSort === 'newest') {
        filtered.sort((a, b) => (b.id || 0) - (a.id || 0));
    }

    // Update count display
    if (countEl) {
        if (currentSearch) {
            countEl.textContent = `Showing ${filtered.length} results for "${currentSearch}"`;
        } else if (currentCategory !== 'all') {
            countEl.textContent = `Showing ${filtered.length} products in ${currentCategory}`;
        } else {
            countEl.textContent = `Showing all ${filtered.length} curated luxury essentials`;
        }
    }

    // Empty state
    if (filtered.length === 0) {
        grid.style.display = 'none';
        if (noResults) noResults.style.display = 'block';
        return;
    }

    grid.style.display = 'grid';
    if (noResults) noResults.style.display = 'none';

    // Check wishlist & compare items
    const savedWishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    const wishlistIds = new Set(savedWishlist.map(w => w.id || w.productId));
    const compareList = JSON.parse(localStorage.getItem('eprisCompareIds') || '[]');
    const compareSet = new Set(compareList.map(id => String(id)));

    // Render cards with Flipkart UX elements in EPRIS design
    grid.innerHTML = filtered.map(p => {
        const isWish = wishlistIds.has(p.id);
        const isCompare = compareSet.has(String(p.id));
        const originalPriceFmt = p.originalPrice ? `₹${Number(p.originalPrice).toLocaleString('en-IN')}` : '';
        const priceFmt = `₹${Number(p.price).toLocaleString('en-IN')}`;

        return `
            <div class="product-card" data-id="${p.id}">
                <div class="card-badge-row">
                    <span class="discount-pill">${p.discount}</span>
                    <button type="button" class="card-wishlist-toggle" onclick="toggleCardWishlist(event, ${p.id})" title="${isWish ? 'Remove from Wishlist' : 'Add to Wishlist'}">
                        ${isWish ? '❤️' : '🤍'}
                    </button>
                </div>
                <div class="product-image" onclick="viewProduct(${p.id})" style="background-image: url('${p.image}');">
                    ${p.isNew ? '<span>NEW SEASON</span>' : ''}
                </div>
                <div class="product-info" style="padding: 16px;">
                    <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #888888; font-weight: 700;">${p.category}</span>
                    <h3 style="margin: 6px 0 4px 0; font-size: 16px; font-weight: 600;">
                        <a href="product-detail.html?id=${p.id}" onclick="event.preventDefault(); viewProduct(${p.id});">${p.name}</a>
                    </h3>
                    
                    <div class="rating-row">
                        <span class="rating-pill">★ ${p.rating}</span>
                        <span class="rating-count">(${p.reviewCount} reviews)</span>
                    </div>

                    <div style="display: flex; align-items: baseline; gap: 8px; margin: 8px 0;">
                        <span style="font-size: 18px; font-weight: 800; color: #111;">${priceFmt}</span>
                        ${originalPriceFmt ? `<span style="font-size: 13px; color: #888; text-decoration: line-through;">${originalPriceFmt}</span>` : ''}
                    </div>

                    <p class="delivery-tag">⚡ Free Delivery in ${p.deliveryDays || 2} Days</p>
                    ${Number(p.inventory) > 0 && Number(p.inventory) <= 8 ? `<p style="font-size:11px; color:#b91c1c; font-weight:700; margin-top:4px;">🔥 Only ${p.inventory} left in stock!</p>` : ''}

                    <div class="card-cta-row">
                        <button type="button" class="btn-quick-add" onclick="quickAddToCart(event, ${p.id})">Add to Cart</button>
                        <a href="product-detail.html?id=${p.id}" onclick="event.preventDefault(); viewProduct(${p.id});" class="btn-quick-view">Explore</a>
                    </div>

                    <label class="card-compare-label" onclick="event.stopPropagation();">
                        <input type="checkbox" ${isCompare ? 'checked' : ''} onchange="toggleCompareItem(${p.id}, this.checked)">
                        <span>Add to Compare</span>
                    </label>
                </div>
            </div>
        `;
    }).join('');
}

// --------------------------------------------------------------------------
// 3. SEARCH AUTOCOMPLETE & FILTER CONTROLS
// --------------------------------------------------------------------------
function renderSearchSuggestions(queryText) {
    const dropdown = document.getElementById('searchSuggestionsDropdown');
    if (!dropdown) return;

    const q = String(queryText || '').trim().toLowerCase();
    if (!q) {
        dropdown.classList.remove('open');
        dropdown.innerHTML = '';
        return;
    }

    const source = allCatalogProducts.length ? allCatalogProducts : fallbackProducts;
    const matches = source.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
    ).slice(0, 6);

    if (matches.length === 0) {
        dropdown.innerHTML = `<div style="padding:14px; font-size:13px; color:#6b7280;">No matching products found for "${q}"</div>`;
        dropdown.classList.add('open');
        return;
    }

    dropdown.innerHTML = matches.map(p => `
        <a href="product-detail.html?id=${p.id}" onclick="event.preventDefault(); viewProduct(${p.id});" class="search-suggest-item">
            <img src="${p.image || 'assets/images/placeholder.svg'}" alt="${p.name}" class="search-suggest-thumb">
            <div class="search-suggest-meta">
                <div class="search-suggest-name">${p.name}</div>
                <div class="search-suggest-cat">${p.category} · ★ ${p.rating || 4.8}</div>
            </div>
            <div class="search-suggest-price">₹${Number(p.price).toLocaleString('en-IN')}</div>
        </a>
    `).join('');
    dropdown.classList.add('open');
}

function handleSearchFocus() {
    const input = document.getElementById('catalogSearchInput');
    if (input && input.value.trim()) {
        renderSearchSuggestions(input.value);
    }
}

document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.catalog-search-wrap');
    const dropdown = document.getElementById('searchSuggestionsDropdown');
    if (dropdown && wrap && !wrap.contains(e.target)) {
        dropdown.classList.remove('open');
    }
});

function handleSearchInput(event) {
    currentSearch = event.target.value;
    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) {
        clearBtn.style.display = currentSearch ? 'block' : 'none';
    }
    renderSearchSuggestions(currentSearch);
    renderCatalog();
}

function clearCatalogSearch() {
    currentSearch = '';
    const input = document.getElementById('catalogSearchInput');
    if (input) input.value = '';
    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) clearBtn.style.display = 'none';
    const dropdown = document.getElementById('searchSuggestionsDropdown');
    if (dropdown) dropdown.classList.remove('open');
    renderCatalog();
}

function handleSortChange(event) {
    currentSort = event.target.value;
    renderCatalog();
}

function filterPriceRange(range) {
    currentPriceRange = range || 'all';
    document.querySelectorAll('.epris-price-filter-row .price-chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.price === currentPriceRange);
    });
    renderCatalog();
}

function filterCategory(category) {
    currentCategory = category;

    document.querySelectorAll('.catalog-category-tabs .cat-pill').forEach(btn => {
        if (btn.dataset.category && btn.dataset.category.toLowerCase() === category.toLowerCase()) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    renderCatalog();

    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
}

function filterUnder1000() {
    filterCategory('all');
    filterPriceRange('under1000');
}

function filterByDiscount() {
    filterCategory('deals');
}

function resetFilters() {
    currentCategory = 'all';
    currentPriceRange = 'all';
    currentSearch = '';
    currentSort = 'featured';

    const searchInput = document.getElementById('catalogSearchInput');
    if (searchInput) searchInput.value = '';
    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) clearBtn.style.display = 'none';
    const dropdown = document.getElementById('searchSuggestionsDropdown');
    if (dropdown) dropdown.classList.remove('open');

    const sortSelect = document.getElementById('catalogSortSelect');
    if (sortSelect) sortSelect.value = 'featured';

    document.querySelectorAll('.catalog-category-tabs .cat-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === 'all');
    });
    document.querySelectorAll('.epris-price-filter-row .price-chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.price === 'all');
    });

    renderCatalog();
}

function focusCatalogSearch() {
    const input = document.getElementById('catalogSearchInput');
    if (input) {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus();
    }
}

// --------------------------------------------------------------------------
// 4. CART & WISHLIST ACTIONS
// --------------------------------------------------------------------------
function quickAddToCart(event, productId) {
    if (event) event.stopPropagation();
    const product = getProductById(productId);
    if (!product) return;

    let cartData = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cartData.find(item => (item.id || item.productId) === product.id);

    if (existing) {
        existing.quantity = (existing.quantity || 1) + 1;
    } else {
        cartData.push({
            id: product.id,
            productId: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image,
            color: 'Black',
            size: 'M',
            quantity: 1
        });
    }

    localStorage.setItem('cart', JSON.stringify(cartData));
    updateNavCartCount();
    openMiniBag();

    if (typeof showToast === 'function') {
        showToast(`${product.name} added to bag!`, 'success');
    }
}

function toggleCardWishlist(event, productId) {
    if (event) event.stopPropagation();
    const product = getProductById(productId);
    if (!product) return;

    let savedWishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    const idx = savedWishlist.findIndex(w => (w.id || w.productId) === product.id);

    if (idx >= 0) {
        savedWishlist.splice(idx, 1);
        localStorage.setItem('wishlist', JSON.stringify(savedWishlist));
        if (typeof showToast === 'function') {
            showToast(`Removed from Wishlist`, 'info');
        }
    } else {
        savedWishlist.push({
            id: product.id,
            productId: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image,
            category: product.category
        });
        localStorage.setItem('wishlist', JSON.stringify(savedWishlist));
        if (typeof showToast === 'function') {
            showToast(`Added to Wishlist! ❤️`, 'success');
        }
    }

    renderCatalog();
}

function updateNavCartCount() {
    const badge = document.getElementById('navCartCount');
    if (!badge) return;

    const cartData = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalCount = cartData.reduce((sum, item) => sum + (item.quantity || 1), 0);

    if (totalCount > 0) {
        badge.textContent = totalCount;
        badge.style.display = 'inline-flex';
    } else {
        badge.style.display = 'none';
    }
}

// --------------------------------------------------------------------------
// 5. RECENTLY VIEWED PRODUCTS HELPERS
// --------------------------------------------------------------------------
function recordRecentlyViewed(product) {
    if (!product || !product.id) return;
    let list = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    list = list.filter(item => String(item.id) !== String(product.id));
    list.unshift({
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        category: product.category || 'Fashion',
        image: product.image || 'assets/images/placeholder.svg'
    });
    localStorage.setItem('recentlyViewed', JSON.stringify(list.slice(0, 6)));
}

function renderRecentlyViewed(excludeProductId = null) {
    const section = document.getElementById('recentlyViewedSection');
    const grid = document.getElementById('recentlyViewedGrid');
    if (!section || !grid) return;

    let list = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    if (excludeProductId != null) {
        list = list.filter(item => String(item.id) !== String(excludeProductId));
    }

    if (list.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    grid.innerHTML = list.map(item => `
        <div class="epris-rv-card" onclick="viewProduct(${item.id})">
            <img src="${item.image || 'assets/images/placeholder.svg'}" alt="${item.name}">
            <div class="rv-body">
                <div class="rv-title">${item.name}</div>
                <div class="rv-price">₹${Number(item.price).toLocaleString('en-IN')}</div>
            </div>
        </div>
    `).join('');
}

function clearRecentlyViewed() {
    localStorage.removeItem('recentlyViewed');
    const section = document.getElementById('recentlyViewedSection');
    if (section) section.style.display = 'none';
}

// --------------------------------------------------------------------------
// 6. PRODUCT COMPARE BAR & MODAL
// --------------------------------------------------------------------------
function toggleCompareItem(productId, checked) {
    let ids = JSON.parse(localStorage.getItem('eprisCompareIds') || '[]');
    const strId = String(productId);
    if (checked) {
        if (!ids.includes(strId)) {
            if (ids.length >= 3) {
                if (typeof showToast === 'function') showToast('You can compare up to 3 products at a time.', 'info');
                else alert('You can compare up to 3 products at a time.');
                renderCatalog();
                return;
            }
            ids.push(strId);
        }
    } else {
        ids = ids.filter(id => id !== strId);
    }
    localStorage.setItem('eprisCompareIds', JSON.stringify(ids));
    renderCompareBar();
}

function renderCompareBar() {
    const bar = document.getElementById('eprisCompareBar');
    const itemsEl = document.getElementById('compareBarItems');
    const countEl = document.getElementById('compareBarCount');
    if (!bar || !itemsEl) return;

    const ids = JSON.parse(localStorage.getItem('eprisCompareIds') || '[]');
    if (ids.length === 0) {
        bar.classList.remove('open');
        return;
    }

    const source = allCatalogProducts.length ? allCatalogProducts : fallbackProducts;
    const productsToCompare = ids.map(id => source.find(p => String(p.id) === String(id))).filter(Boolean);

    if (productsToCompare.length === 0) {
        bar.classList.remove('open');
        return;
    }

    if (countEl) countEl.textContent = productsToCompare.length;
    itemsEl.innerHTML = productsToCompare.map(p => `
        <span class="compare-chip">
            <img src="${p.image || 'assets/images/placeholder.svg'}" alt="${p.name}">
            <span>${p.name}</span>
            <button type="button" onclick="toggleCompareItem(${p.id}, false); renderCatalog();" aria-label="Remove">&times;</button>
        </span>
    `).join('');
    bar.classList.add('open');
}

function clearCompareList() {
    localStorage.removeItem('eprisCompareIds');
    renderCompareBar();
    renderCatalog();
}

function openCompareModal() {
    const dialog = document.getElementById('compareModalDialog');
    const container = document.getElementById('compareTableContainer');
    if (!dialog || !container) return;

    const ids = JSON.parse(localStorage.getItem('eprisCompareIds') || '[]');
    const source = allCatalogProducts.length ? allCatalogProducts : fallbackProducts;
    const items = ids.map(id => source.find(p => String(p.id) === String(id))).filter(Boolean);

    if (items.length < 2) {
        if (typeof showToast === 'function') showToast('Select at least 2 products to compare side-by-side.', 'info');
        else alert('Select at least 2 products to compare.');
        return;
    }

    container.innerHTML = `
        <table class="compare-table">
            <thead>
                <tr>
                    <th class="attr-col">Product</th>
                    ${items.map(p => `
                        <th>
                            <img src="${p.image || 'assets/images/placeholder.svg'}" alt="${p.name}">
                            <div style="font-size:14px; font-weight:700; color:#111;">${p.name}</div>
                        </th>
                    `).join('')}
                </tr>
            </thead>
            <tbody>
                <tr><th class="attr-col">Price</th>${items.map(p => `<td><strong>₹${Number(p.price).toLocaleString('en-IN')}</strong> <small style="color:#888;text-decoration:line-through;">₹${Number(p.originalPrice || p.price).toLocaleString('en-IN')}</small></td>`).join('')}</tr>
                <tr><th class="attr-col">Discount</th>${items.map(p => `<td style="color:#16a34a;font-weight:700;">${p.discount || '30% OFF'}</td>`).join('')}</tr>
                <tr><th class="attr-col">Rating</th>${items.map(p => `<td>★ ${p.rating || 4.8} (${p.reviewCount || 120} reviews)</td>`).join('')}</tr>
                <tr><th class="attr-col">Category</th>${items.map(p => `<td>${p.category}</td>`).join('')}</tr>
                <tr><th class="attr-col">Fit Note</th>${items.map(p => `<td>${p.fitNote || 'Regular tailored fit'}</td>`).join('')}</tr>
                <tr><th class="attr-col">Delivery</th>${items.map(p => `<td>⚡ Free in ${p.deliveryDays || 2} Days</td>`).join('')}</tr>
                <tr><th class="attr-col">Action</th>${items.map(p => `<td><button type="button" class="profile-btn" style="padding:8px 14px; font-size:12px;" onclick="viewProduct(${p.id})">View Product →</button></td>`).join('')}</tr>
            </tbody>
        </table>
    `;
    dialog.showModal();
}

function closeCompareModal() {
    const dialog = document.getElementById('compareModalDialog');
    if (dialog) dialog.close();
}

// --------------------------------------------------------------------------
// 7. SLIDE-OUT MINI-BAG DRAWER
// --------------------------------------------------------------------------
function ensureMiniBagDrawer() {
    if (document.getElementById('eprisMiniBagDrawer')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'eprisMiniBagBackdrop';
    backdrop.className = 'epris-drawer-backdrop';
    backdrop.onclick = closeMiniBag;

    const drawer = document.createElement('aside');
    drawer.id = 'eprisMiniBagDrawer';
    drawer.className = 'epris-minibag-drawer';
    drawer.setAttribute('aria-label', 'Quick Shopping Bag');
    drawer.innerHTML = `
        <div class="minibag-header">
            <h3>Your Shopping Bag (<span id="miniBagCount">0</span>)</h3>
            <button type="button" class="minibag-close" onclick="closeMiniBag()" aria-label="Close">&times;</button>
        </div>
        <div class="minibag-body" id="miniBagBody"></div>
        <div class="minibag-footer">
            <div class="minibag-subtotal-row">
                <span>Subtotal</span>
                <span id="miniBagSubtotal">₹0</span>
            </div>
            <div class="minibag-actions">
                <button type="button" class="profile-btn-cancel" style="margin:0; padding:12px; font-size:12px;" onclick="window.location.href='cart.html'">View Full Bag</button>
                <button type="button" class="profile-btn" style="padding:12px; font-size:12px;" onclick="window.location.href='checkout.html'">Checkout →</button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
}

function openMiniBag() {
    ensureMiniBagDrawer();
    renderMiniBag();
    document.getElementById('eprisMiniBagBackdrop').classList.add('open');
    document.getElementById('eprisMiniBagDrawer').classList.add('open');
}

function closeMiniBag() {
    const b = document.getElementById('eprisMiniBagBackdrop');
    const d = document.getElementById('eprisMiniBagDrawer');
    if (b) b.classList.remove('open');
    if (d) d.classList.remove('open');
}

function renderMiniBag() {
    const body = document.getElementById('miniBagBody');
    const countEl = document.getElementById('miniBagCount');
    const subEl = document.getElementById('miniBagSubtotal');
    if (!body) return;

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalCount = cart.reduce((s, i) => s + (i.quantity || 1), 0);
    if (countEl) countEl.textContent = totalCount;

    if (cart.length === 0) {
        body.innerHTML = `<div style="text-align:center; padding:60px 20px; color:#6b7280;">
            <div style="font-size:40px; margin-bottom:10px;">🛍️</div>
            <p style="font-size:14px;">Your shopping bag is currently empty.</p>
        </div>`;
        if (subEl) subEl.textContent = '₹0';
        return;
    }

    let subtotal = 0;
    body.innerHTML = cart.map((item, idx) => {
        const price = Number(String(item.price).replace(/[₹,]/g, '')) || 0;
        const qty = item.quantity || 1;
        subtotal += price * qty;
        return `
            <div class="minibag-item">
                <img src="${item.image || 'assets/images/placeholder.svg'}" alt="${item.name}">
                <div class="minibag-item-info">
                    <div class="minibag-item-title">${item.name}</div>
                    <div class="minibag-item-meta">${item.color || 'Black'} · Size ${item.size || 'M'} · ₹${price.toLocaleString('en-IN')}</div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div class="minibag-qty-row">
                            <button type="button" onclick="miniBagUpdateQty(${idx}, -1)">-</button>
                            <span>${qty}</span>
                            <button type="button" onclick="miniBagUpdateQty(${idx}, 1)">+</button>
                        </div>
                        <button type="button" onclick="miniBagRemove(${idx})" style="background:none;border:none;color:#dc2626;font-size:11px;font-weight:600;cursor:pointer;text-decoration:underline;">Remove</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    if (subEl) subEl.textContent = '₹' + subtotal.toLocaleString('en-IN');
}

function miniBagUpdateQty(idx, delta) {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (!cart[idx]) return;
    cart[idx].quantity = (cart[idx].quantity || 1) + delta;
    if (cart[idx].quantity <= 0) cart.splice(idx, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateNavCartCount();
    renderMiniBag();
}

function miniBagRemove(idx) {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    cart.splice(idx, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateNavCartCount();
    renderMiniBag();
}

// --------------------------------------------------------------------------
// 8. UNIQUE CATEGORY HORIZONTAL SLIDING CAROUSEL
// --------------------------------------------------------------------------
let catCarouselIndex = 0;
let catCarouselTimer = null;
let catCarouselAutoPlaying = true;
let catCarouselTicking = false;

function getCategoryCarouselMetrics() {
    const track = document.getElementById('categoryCarouselTrack');
    if (!track) return null;
    const cards = Array.from(track.querySelectorAll('.category-card'));
    if (!cards.length) return null;
    const firstCard = cards[0];
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap || '22') || 22;
    const step = firstCard.getBoundingClientRect().width + gap;
    return { track, cards, step };
}

function updateCategoryCarouselUI() {
    const metrics = getCategoryCarouselMetrics();
    if (!metrics) return;
    const { track, cards } = metrics;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const scrollLeft = track.scrollLeft;
    const ratio = maxScroll > 4 ? Math.min(1, Math.max(0, scrollLeft / maxScroll)) : 0;
    catCarouselIndex = Math.round(ratio * (cards.length - 1));

    cards.forEach((card, i) => {
        card.classList.toggle('is-active', i === catCarouselIndex);
    });

    const dots = document.querySelectorAll('#categoryDots .cat-dot');
    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === catCarouselIndex);
    });

    const counterEl = document.getElementById('catCarouselCounter');
    if (counterEl) {
        counterEl.textContent = `${String(catCarouselIndex + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    }

    const fillEl = document.getElementById('categoryProgressFill');
    if (fillEl) {
        const minPct = 100 / cards.length;
        const pct = minPct + ratio * (100 - minPct);
        fillEl.style.width = `${pct.toFixed(1)}%`;
    }
}

function goToCategorySlide(index) {
    const metrics = getCategoryCarouselMetrics();
    if (!metrics) return;
    const { track, cards } = metrics;
    const targetIdx = ((index % cards.length) + cards.length) % cards.length;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const targetLeft = cards.length > 1 ? (targetIdx / (cards.length - 1)) * maxScroll : 0;
    track.scrollTo({ left: targetLeft, behavior: 'smooth' });
    catCarouselIndex = targetIdx;
}

function slideCategoryCarousel(delta) {
    const metrics = getCategoryCarouselMetrics();
    if (!metrics) return;
    goToCategorySlide(catCarouselIndex + delta);
}

function startCategoryAutoplay() {
    stopCategoryAutoplay();
    if (!catCarouselAutoPlaying) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    catCarouselTimer = setInterval(() => {
        slideCategoryCarousel(1);
    }, 4200);
}

function stopCategoryAutoplay() {
    if (catCarouselTimer) {
        clearInterval(catCarouselTimer);
        catCarouselTimer = null;
    }
}

function toggleCategoryAutoplay() {
    catCarouselAutoPlaying = !catCarouselAutoPlaying;
    const btn = document.getElementById('catAutoBtn');
    if (btn) {
        btn.classList.toggle('paused', !catCarouselAutoPlaying);
        btn.innerHTML = catCarouselAutoPlaying ? '&#10074;&#10074;' : '&#9654;';
        btn.setAttribute('aria-label', catCarouselAutoPlaying ? 'Pause auto slide' : 'Resume auto slide');
    }
    if (catCarouselAutoPlaying) {
        startCategoryAutoplay();
    } else {
        stopCategoryAutoplay();
    }
}

function initCategoryCarousel() {
    const section = document.getElementById('shopByCategorySection');
    const track = document.getElementById('categoryCarouselTrack');
    if (!section || !track) return;

    updateCategoryCarouselUI();

    track.addEventListener('scroll', () => {
        if (!catCarouselTicking) {
            window.requestAnimationFrame(() => {
                updateCategoryCarouselUI();
                catCarouselTicking = false;
            });
            catCarouselTicking = true;
        }
    }, { passive: true });

    // Pause auto-slide on pointer hover or keyboard focus inside the carousel
    section.addEventListener('mouseenter', stopCategoryAutoplay);
    section.addEventListener('mouseleave', () => {
        if (catCarouselAutoPlaying) startCategoryAutoplay();
    });
    section.addEventListener('focusin', stopCategoryAutoplay);
    section.addEventListener('focusout', () => {
        if (catCarouselAutoPlaying) startCategoryAutoplay();
    });

    // Keyboard Left / Right arrow navigation
    track.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            slideCategoryCarousel(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            slideCategoryCarousel(-1);
        }
    });

    // Smooth pointer drag-to-scroll on desktop without breaking card clicks
    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let didDrag = false;

    track.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.target.closest('button')) return;
        isPointerDown = true;
        didDrag = false;
        startX = e.clientX;
        startScrollLeft = track.scrollLeft;
        track.classList.add('is-dragging');
        stopCategoryAutoplay();
    });

    window.addEventListener('pointermove', (e) => {
        if (!isPointerDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 6) didDrag = true;
        track.scrollLeft = startScrollLeft - dx;
    });

    window.addEventListener('pointerup', () => {
        if (!isPointerDown) return;
        isPointerDown = false;
        track.classList.remove('is-dragging');
        if (didDrag) {
            const preventOnce = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
            };
            track.addEventListener('click', preventOnce, { capture: true, once: true });
            setTimeout(() => track.removeEventListener('click', preventOnce, { capture: true }), 80);
        }
        if (catCarouselAutoPlaying) startCategoryAutoplay();
    });

    window.addEventListener('resize', updateCategoryCarouselUI);
    startCategoryAutoplay();
}

// --------------------------------------------------------------------------
// 9. INITIALIZE ON DOM READY
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    initCategoryCarousel();
    initDealsTimer();
    loadStorefrontCatalog();
    updateNavCartCount();
    renderRecentlyViewed();
    renderCompareBar();
});
