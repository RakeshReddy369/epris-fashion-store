/**
 * EPRIS Fashion Store - Admin Dashboard Logic
 * Full management of catalog, stock, customer orders, promotions, and tax invoices.
 */

let adminProducts = [];
let adminOrders = [];
let adminCoupons = [];

// Export to window so inline onclick handlers always find them
window.adminProducts = adminProducts;
window.adminOrders = adminOrders;
window.adminCoupons = adminCoupons;

function showAdminMessage(message, isError = false) {
    const element = document.getElementById('adminMessage');
    if (!element) return;
    element.textContent = message;
    element.className = `admin-message ${isError ? 'error' : 'visible'}`;
    setTimeout(() => {
        element.textContent = '';
        element.className = 'admin-message';
    }, 4000);
}

function money(value) {
    return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

/* ==========================================================================
   1. PRODUCTS & INVENTORY
   ========================================================================== */
async function loadProducts() {
    try {
        const data = await apiRequest('/admin/products');
        adminProducts = data.products || [];
        window.adminProducts = adminProducts;

        const countEl = document.getElementById('productCount');
        if (countEl) countEl.textContent = adminProducts.length;

        // Low-stock banner alert
        const bannerEl = document.getElementById('adminLowStockBanner');
        if (bannerEl) {
            const lowItems = adminProducts.filter(p => Number(p.inventory || 0) <= 5);
            if (lowItems.length > 0) {
                bannerEl.style.display = 'block';
                bannerEl.innerHTML = `<strong>⚠️ Low Stock Alert (${lowItems.length} item${lowItems.length === 1 ? '' : 's'}):</strong> ` +
                    lowItems.map(p => `${p.name} (<b>${p.inventory || 0}</b> left)`).join(' · ');
            } else {
                bannerEl.style.display = 'none';
            }
        }
        renderAdminAnalytics();

        const tbody = document.getElementById('productsTable');
        if (!tbody) return;

        if (adminProducts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:30px; color:#64748b;">No products in catalog yet.</td></tr>';
            return;
        }

        tbody.innerHTML = adminProducts.map(product => `
            <tr>
                <td>
                    <div class="product-cell">
                        <img src="${product.image || 'assets/images/placeholder.svg'}" alt="${product.name}">
                        <strong>${product.name}</strong>
                    </div>
                </td>
                <td>${product.category}</td>
                <td>${money(product.price)}</td>
                <td><span class="stock ${product.inventory < 10 ? 'low' : ''}">${product.inventory} units</span></td>
                <td>
                    <button class="table-action" onclick="editProduct(${product.id})">Edit</button>
                    <button class="table-action danger" onclick="deleteProduct(${product.id})">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

function openProductForm(product = null) {
    const titleEl = document.getElementById('productDialogTitle');
    if (titleEl) titleEl.textContent = product ? 'Edit product: ' + product.name : 'Add New Product to Catalog';

    document.getElementById('productId').value = product?.id || '';
    document.getElementById('productName').value = product?.name || '';
    document.getElementById('productCategory').value = product?.category || 'Men';
    document.getElementById('productPrice').value = product?.price != null ? product.price : '';
    document.getElementById('productOriginalPrice').value = product?.originalPrice != null ? product.originalPrice : '';
    document.getElementById('productInventory').value = product?.inventory != null ? product.inventory : 50;
    document.getElementById('productImage').value = product?.image || '';
    document.getElementById('productDescription').value = product?.description || '';

    const fitEl = document.getElementById('productFitNote');
    if (fitEl) fitEl.value = product?.fitNote || 'Regular fit. Model is wearing size M.';

    const colorsEl = document.getElementById('productColors');
    if (colorsEl) {
        if (Array.isArray(product?.colors)) {
            colorsEl.value = product.colors.join(', ');
        } else if (typeof product?.colors === 'string') {
            colorsEl.value = product.colors;
        } else {
            colorsEl.value = 'Black, White';
        }
    }

    const selectedSizes = Array.isArray(product?.sizes) && product.sizes.length ? product.sizes : ['S', 'M', 'L', 'XL'];
    document.querySelectorAll('input[name="productSize"]').forEach(cb => {
        cb.checked = selectedSizes.includes(cb.value);
    });

    updateImagePreview(product?.image || 'assets/images/placeholder.svg');
    const uploadStatus = document.getElementById('productUploadStatus');
    if (uploadStatus) uploadStatus.textContent = product?.image ? 'Current photo loaded' : 'JPG, PNG, WebP supported';

    const dialog = document.getElementById('productDialog');
    if (dialog) {
        if (typeof dialog.showModal === 'function') {
            try {
                if (dialog.open) dialog.close();
                dialog.showModal();
            } catch (e) {
                dialog.setAttribute('open', '');
                dialog.style.display = 'block';
            }
        } else {
            dialog.setAttribute('open', '');
            dialog.style.display = 'block';
        }
    }
}

async function handleProductImageUpload(input) {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const statusEl = document.getElementById('productUploadStatus');
    if (statusEl) statusEl.textContent = 'Uploading ' + file.name + '...';

    const reader = new FileReader();
    reader.onload = async function(e) {
        const base64Data = e.target.result;
        updateImagePreview(base64Data);

        try {
            const res = await apiRequest('/admin/upload', {
                method: 'POST',
                body: JSON.stringify({
                    filename: file.name,
                    image: base64Data
                })
            });
            if (res && res.imageUrl) {
                document.getElementById('productImage').value = res.imageUrl;
                updateImagePreview(res.imageUrl);
                if (statusEl) statusEl.innerHTML = '<span style="color:#16a34a; font-weight:700;">✓ Uploaded successfully</span>';
            } else {
                document.getElementById('productImage').value = base64Data;
                if (statusEl) statusEl.textContent = 'Saved as image data';
            }
        } catch (err) {
            document.getElementById('productImage').value = base64Data;
            if (statusEl) statusEl.textContent = 'Ready (local image data)';
        }
    };
    reader.readAsDataURL(file);
}

function updateImagePreview(src) {
    const preview = document.getElementById('productImagePreview');
    if (preview) {
        preview.src = src || 'assets/images/placeholder.svg';
        preview.onerror = () => { preview.src = 'assets/images/placeholder.svg'; };
    }
}

function closeProductForm() {
    const dialog = document.getElementById('productDialog');
    if (dialog) {
        if (typeof dialog.close === 'function') {
            try { dialog.close(); } catch (e) {}
        }
        dialog.removeAttribute('open');
        dialog.style.display = 'none';
    }
}

function editProduct(productId) {
    const prod = adminProducts.find(product => String(product.id) === String(productId));
    if (prod) openProductForm(prod);
}

async function saveProduct(event) {
    event.preventDefault();
    const id = document.getElementById('productId').value;
    const sizes = Array.from(document.querySelectorAll('input[name="productSize"]:checked')).map(cb => cb.value);
    const colorsInput = (document.getElementById('productColors')?.value || 'Black, White').trim();
    const colors = colorsInput.split(',').map(c => c.trim()).filter(Boolean);

    const product = {
        name: document.getElementById('productName').value.trim(),
        category: document.getElementById('productCategory').value.trim(),
        price: Number(document.getElementById('productPrice').value),
        originalPrice: Number(document.getElementById('productOriginalPrice').value),
        inventory: Number(document.getElementById('productInventory').value),
        image: document.getElementById('productImage').value.trim(),
        description: document.getElementById('productDescription').value.trim(),
        sizes: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
        colors: colors.length ? colors : ['Black', 'White'],
        fitNote: (document.getElementById('productFitNote')?.value || '').trim() || 'Regular fit. Model is wearing size M.',
        freeTrial: true
    };
    try {
        await apiRequest(id ? `/admin/products/${id}` : '/admin/products', {
            method: id ? 'PATCH' : 'POST',
            body: JSON.stringify(product)
        });
        closeProductForm();
        showAdminMessage(id ? 'Product updated successfully.' : '🎉 Product added to catalog successfully!');
        await loadProducts();
    } catch (error) {
        showAdminMessage(error.message, true);
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
        await apiRequest(`/admin/products/${productId}`, { method: 'DELETE' });
        showAdminMessage('Product deleted.');
        await loadProducts();
    } catch (error) {
        showAdminMessage(error.message, true);
    }
}

/* ==========================================================================
   2. ORDERS & FULFILLMENT (WITH BOOKED PRODUCTS BREAKDOWN & INVOICES)
   ========================================================================== */
async function loadOrders() {
    try {
        const data = await apiRequest('/admin/orders');
        adminOrders = data.orders || [];
        window.adminOrders = adminOrders;

        const countEl = document.getElementById('orderCount');
        if (countEl) countEl.textContent = adminOrders.length;

        const revEl = document.getElementById('revenueTotal');
        if (revEl) {
            revEl.textContent = money(adminOrders.reduce((total, order) => total + (order.total || 0), 0));
        }
        renderAdminAnalytics();

        const tbody = document.getElementById('ordersTable');
        if (!tbody) return;

        if (adminOrders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">No customer orders placed yet.</td></tr>';
            return;
        }

        tbody.innerHTML = adminOrders.map(order => {
            const orderDate = new Date(order.createdAt || order.date || Date.now()).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric'
            });
            const orderTime = new Date(order.createdAt || order.date || Date.now()).toLocaleTimeString('en-IN', {
                hour: '2-digit', minute: '2-digit'
            });

            const custName = order.customer?.name || order.address?.name || 'Customer';
            const custEmail = order.customer?.email || '';
            const custPhone = order.customer?.phone || order.address?.phone || '';
            const custCity = order.address ? `${order.address.city}, ${order.address.state || ''}` : '';

            // Render booked products chips with images, size, color, qty
            const items = order.items && order.items.length ? order.items : [];
            const itemsHTML = items.map(item => `
                <div class="booked-item-chip">
                    <img src="${item.image || 'assets/images/placeholder.svg'}" class="booked-item-thumb" alt="${item.name}">
                    <div class="booked-item-info">
                        <strong class="booked-item-name" title="${item.name}">${item.name}</strong>
                        <div class="booked-item-meta">
                            <span class="booked-qty">Qty: <b>${item.quantity || 1}</b></span>
                            ${item.size ? `<span class="booked-attr">Size: ${item.size}</span>` : ''}
                            ${item.color ? `<span class="booked-attr">Color: ${item.color}</span>` : ''}
                            <span class="booked-price">${money(item.price)}</span>
                        </div>
                    </div>
                </div>
            `).join('') || '<span style="color:#94a3b8;font-size:12px;">No items</span>';

            const paymentType = typeof order.payment === 'object' && order.payment ? (order.payment.type || 'cod') : (order.payment || 'cod');
            const paymentStatus = typeof order.payment === 'object' && order.payment ? (order.payment.status || 'pending') : 'pending';

            return `
                <tr>
                    <td>
                        <strong style="font-family:monospace; font-size:12px;">#${order.id}</strong>
                        <small>📅 ${orderDate} at ${orderTime}</small>
                    </td>
                    <td>
                        <strong style="color:#0f172a;">${custName}</strong>
                        ${custEmail ? `<small>✉️ ${custEmail}</small>` : ''}
                        ${custPhone ? `<small>📞 +91 ${custPhone}</small>` : ''}
                        ${custCity ? `<small>📍 ${custCity}</small>` : ''}
                    </td>
                    <td>
                        <div class="booked-items-list">
                            ${itemsHTML}
                        </div>
                    </td>
                    <td>
                        <strong style="font-size:15px; color:#0f172a;">${money(order.total)}</strong>
                        ${order.discount ? `<small style="color:#16a34a;">-${money(order.discount)} (${order.coupon || 'PROMO'})</small>` : ''}
                    </td>
                    <td>
                        <span style="text-transform:uppercase; font-size:11px; font-weight:700;">${paymentType}</span>
                        <small><span class="stock ${paymentStatus === 'paid' ? '' : 'low'}">${paymentStatus.toUpperCase()}</span></small>
                        ${order.payment && order.payment.providerPaymentId ? `<div style="margin-top:3px;"><span style="font-size:10px; font-weight:700; background:#eef2ff; color:#4f46e5; padding:2px 6px; border-radius:4px; font-family:monospace;">UTR: ${order.payment.providerPaymentId}</span></div>` : ''}
                    </td>
                    <td>
                        <select onchange="updateOrderStatus('${order.id}', this.value)" style="font-weight:600;">
                            ${['Pending', 'Payment Verification Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Exchange Requested', 'Return Requested', 'Cancelled', 'Refunded', 'Payment Failed'].map(st => `
                                <option value="${st}" ${st === order.status ? 'selected' : ''}>${st}</option>
                            `).join('')}
                        </select>
                        ${order.returnRequest && order.returnRequest.type ? `<small style="color:#92400e;font-weight:600;">🔄 ${order.returnRequest.type.toUpperCase()}${order.returnRequest.newSize ? ' → ' + order.returnRequest.newSize : ''}: ${order.returnRequest.reason}</small>` : ''}
                        ${order.status === 'Cancelled' && order.cancelReason ? `<small style="color:#b83d35;">Reason: ${order.cancelReason}</small>` : ''}
                        ${order.status === 'Payment Verification Pending' ? `<button type="button" onclick="updateOrderStatus('${order.id}', 'Confirmed')" style="display:block; margin-top:4px; width:100%; background:#16a34a; color:#fff; border:none; padding:4px 6px; border-radius:4px; font-size:11px; font-weight:700; cursor:pointer;" title="Confirm payment received in Google Pay / Bank">✓ Confirm Paid</button>` : ''}
                    </td>
                    <td>
                        <button class="table-action" onclick="viewOrderDetail('${order.id}')" title="View customer order breakdown">🔍 Details</button>
                        <button class="table-action" onclick="openAdminInvoice('${order.id}')" title="View and print tax invoice">🖨️ Invoice</button>
                        ${custPhone ? `<button class="table-action" onclick="openAdminWhatsAppCustomer('${order.id}')" title="Send order update to customer on WhatsApp">💬 WhatsApp</button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

async function viewOrderDetail(orderId) {
    let order = (adminOrders || []).find(o => String(o.id) === String(orderId));
    if (!order && window.adminOrders) {
        order = window.adminOrders.find(o => String(o.id) === String(orderId));
    }

    if (!order) {
        try {
            const data = await apiRequest('/orders/' + encodeURIComponent(orderId));
            if (data && data.order) order = data.order;
        } catch (e) {
            console.warn('Direct order fetch error:', e);
        }
    }

    if (!order) {
        alert('Order #' + orderId + ' details could not be loaded.');
        return;
    }

    const titleEl = document.getElementById('orderDetailTitle');
    if (titleEl) titleEl.textContent = `Order #${order.id}`;

    const items = order.items || [];
    const itemsRows = items.map((it) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid #f1f5f9;">
            <div style="display:flex; align-items:center; gap:14px;">
                <img src="${it.image || 'assets/images/placeholder.svg'}" alt="${it.name}" style="width:48px; height:58px; object-fit:cover; border-radius:6px; background:#f1f5f9; border:1px solid #e2e8f0;">
                <div>
                    <strong style="color:#0f172a; font-size:14px;">${it.name}</strong>
                    <div style="font-size:12px; color:#64748b; margin-top:2px;">
                        ${it.size ? `Size: <b style="color:#0f172a;">${it.size}</b> | ` : ''}
                        ${it.color ? `Color: <b style="color:#0f172a;">${it.color}</b> | ` : ''}
                        Quantity: <b style="color:#0f172a;">${it.quantity || 1}</b> × ${money(it.price || 0)}
                    </div>
                </div>
            </div>
            <strong style="font-size:14px; color:#0f172a;">${money((it.price || 0) * (it.quantity || 1))}</strong>
        </div>
    `).join('');

    const addr = order.address || {};
    const detailHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px; background:#f8fafc; padding:16px; border-radius:8px; font-size:13px; border:1px solid #e2e8f0;">
            <div>
                <p style="margin:0 0 6px; font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Customer & Delivery Address</p>
                <strong style="font-size:14px; color:#0f172a;">${addr.name || order.customer?.name || 'Customer'}</strong><br>
                ${addr.street ? `${addr.street}<br>` : ''}
                ${addr.city ? `${addr.city}, ${addr.state || ''} ${addr.zip || ''}<br>` : ''}
                ${addr.phone ? `Phone: <b>+91 ${addr.phone}</b><br>` : ''}
                Email: <b>${order.customer?.email || 'N/A'}</b>
            </div>
            <div>
                <p style="margin:0 0 6px; font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Order Summary</p>
                Status: <strong style="color:#0f172a;">${order.status}</strong><br>
                Payment: <strong style="text-transform:uppercase;">${(order.payment?.type || 'COD')}</strong> (${order.payment?.status || 'pending'})<br>
                Subtotal: ${money(order.subtotal || 0)}<br>
                ${order.discount ? `<span style="color:#16a34a;">Promo Discount: -${money(order.discount)} (${order.coupon || 'PROMO'})<br></span>` : ''}
                GST (CGST+SGST): ${money(order.tax || 0)} | Shipping: ${money(order.shipping || 0)}<br>
                <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1;">
                    <strong style="font-size:15px; color:#0f172a;">Grand Total: ${money(order.total)}</strong>
                </div>
            </div>
        </div>

        <h4 style="margin:0 0 12px; font-size:12px; text-transform:uppercase; color:#64748b; letter-spacing:0.5px;">Booked Products (${items.length})</h4>
        <div style="max-height:300px; overflow-y:auto;">${itemsRows || '<p style="color:#94a3b8;">No items in this order.</p>'}</div>
    `;

    document.getElementById('orderDetailContent').innerHTML = detailHTML;
    document.getElementById('orderDetailPrintBtn').onclick = function () {
        openAdminInvoice(order.id);
    };

    const dialog = document.getElementById('orderDetailDialog');
    if (dialog) {
        if (typeof dialog.showModal === 'function') {
            try {
                if (dialog.open) dialog.close();
                dialog.showModal();
            } catch (e) {
                dialog.setAttribute('open', '');
                dialog.style.display = 'block';
            }
        } else {
            dialog.setAttribute('open', '');
            dialog.style.display = 'block';
        }
    }
}

function closeOrderDetail() {
    const dialog = document.getElementById('orderDetailDialog');
    if (dialog) {
        if (typeof dialog.close === 'function') {
            try { dialog.close(); } catch (e) {}
        }
        dialog.removeAttribute('open');
        dialog.style.display = 'none';
    }
}

async function openAdminInvoice(orderId) {
    let order = (adminOrders || []).find(o => String(o.id) === String(orderId));
    if (!order && window.adminOrders) {
        order = window.adminOrders.find(o => String(o.id) === String(orderId));
    }

    if (!order) {
        try {
            const data = await apiRequest('/orders/' + encodeURIComponent(orderId));
            if (data && data.order) order = data.order;
        } catch (e) {
            console.warn('Order invoice fetch error:', e);
        }
    }

    if (!order) {
        alert('Order #' + orderId + ' details could not be found.');
        return;
    }

    if (typeof EprisInvoice !== 'undefined') {
        if (typeof EprisInvoice.showModalWithOrder === 'function') {
            EprisInvoice.showModalWithOrder(order);
        } else if (typeof EprisInvoice.openInvoiceModal === 'function') {
            EprisInvoice.openInvoiceModal(order);
        }
    } else {
        window.open('order-confirmation.html?orderId=' + encodeURIComponent(order.id) + '&print=1', '_blank');
    }
}

async function updateOrderStatus(orderId, status) {
    try {
        await apiRequest(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        showAdminMessage(`Order #${orderId} status updated to ${status}.`);
    } catch (error) {
        showAdminMessage(error.message, true);
        await loadOrders();
    }
}

/* ==========================================================================
   3. CUSTOMERS & BOOKED ACTIVITY
   ========================================================================== */
async function loadCustomers() {
    try {
        const data = await apiRequest('/admin/customers');
        const customers = data.customers || [];
        const countEl = document.getElementById('customerCount');
        if (countEl) countEl.textContent = customers.length;

        const tbody = document.getElementById('customersTable');
        if (!tbody) return;

        if (customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:#64748b;">No registered customers yet.</td></tr>';
            return;
        }

        tbody.innerHTML = customers.map(customer => {
            const joinedDate = new Date(customer.createdAt || Date.now()).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric'
            });

            const booked = customer.bookedProducts || [];
            const bookedHTML = booked.length ? booked.map(bp => `
                <span class="cust-prod-pill"><b>${bp.quantity}x</b> ${bp.name}</span>
            `).join('') : '<span style="color:#94a3b8; font-size:12px;">No orders placed yet</span>';

            return `
                <tr>
                    <td><strong>${customer.name}</strong><small>${customer.role === 'admin' ? '🛡️ Admin' : '👤 Customer'}</small></td>
                    <td>${customer.email}<small>${customer.phone ? '📞 +91 ' + customer.phone : 'No phone'}</small></td>
                    <td>
                        <div class="customer-products-summary">
                            ${bookedHTML}
                        </div>
                    </td>
                    <td><strong>${customer.orderCount} orders</strong></td>
                    <td><strong>${money(customer.totalSpent)}</strong></td>
                    <td><small>${joinedDate}</small></td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

/* ==========================================================================
   4. PROMO COUPONS
   ========================================================================== */
async function loadCoupons() {
    try {
        const data = await apiRequest('/admin/coupons');
        adminCoupons = data.coupons || [];
        window.adminCoupons = adminCoupons;

        const tbody = document.getElementById('couponsTable');
        if (!tbody) return;

        if (adminCoupons.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">No promotional coupons configured.</td></tr>';
            return;
        }

        tbody.innerHTML = adminCoupons.map(coupon => {
            let discountDisplay = '';
            if (coupon.discountType === 'percentage') {
                discountDisplay = `${coupon.discountValue}% OFF`;
            } else if (coupon.discountType === 'shipping') {
                discountDisplay = 'FREE DELIVERY';
            } else {
                discountDisplay = money(coupon.discountValue) + ' FLAT';
            }

            return `
                <tr>
                    <td><strong style="color:#d4fa42;letter-spacing:0.5px;">${coupon.code}</strong><small>${coupon.description || ''}</small></td>
                    <td><span style="text-transform:capitalize;">${coupon.discountType}</span></td>
                    <td><strong>${discountDisplay}</strong></td>
                    <td>${coupon.minOrderAmount ? money(coupon.minOrderAmount) : '₹0 (None)'}</td>
                    <td>${coupon.usedCount || 0} times</td>
                    <td><span class="stock ${coupon.isActive ? '' : 'low'}">${coupon.isActive ? 'Active' : 'Disabled'}</span></td>
                    <td>
                        <button class="table-action" onclick="toggleCoupon('${coupon.code}')">${coupon.isActive ? 'Disable' : 'Enable'}</button>
                        <button class="table-action danger" onclick="deleteCoupon('${coupon.code}')">Delete</button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

function openCouponForm() {
    document.getElementById('couponCodeInput').value = '';
    document.getElementById('couponTypeInput').value = 'percentage';
    document.getElementById('couponValueInput').value = '10';
    document.getElementById('couponMinSpendInput').value = '500';
    document.getElementById('couponMaxDiscountInput').value = '';
    document.getElementById('couponDescriptionInput').value = '';

    const dialog = document.getElementById('couponDialog');
    if (dialog) {
        if (typeof dialog.showModal === 'function') {
            try {
                if (dialog.open) dialog.close();
                dialog.showModal();
            } catch (e) {
                dialog.setAttribute('open', '');
                dialog.style.display = 'block';
            }
        } else {
            dialog.setAttribute('open', '');
            dialog.style.display = 'block';
        }
    }
}

function closeCouponForm() {
    const dialog = document.getElementById('couponDialog');
    if (dialog) {
        if (typeof dialog.close === 'function') {
            try { dialog.close(); } catch (e) {}
        }
        dialog.removeAttribute('open');
        dialog.style.display = 'none';
    }
}

async function saveCoupon(event) {
    event.preventDefault();
    const coupon = {
        code: document.getElementById('couponCodeInput').value.trim().toUpperCase(),
        discountType: document.getElementById('couponTypeInput').value,
        discountValue: Number(document.getElementById('couponValueInput').value),
        minOrderAmount: Number(document.getElementById('couponMinSpendInput').value) || 0,
        maxDiscountAmount: document.getElementById('couponMaxDiscountInput').value ? Number(document.getElementById('couponMaxDiscountInput').value) : null,
        description: document.getElementById('couponDescriptionInput').value.trim()
    };
    try {
        await apiRequest('/admin/coupons', {
            method: 'POST',
            body: JSON.stringify(coupon)
        });
        closeCouponForm();
        showAdminMessage(`Coupon "${coupon.code}" created successfully.`);
        await loadCoupons();
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

async function toggleCoupon(code) {
    try {
        await apiRequest('/admin/coupons/' + encodeURIComponent(code) + '/toggle', { method: 'PATCH' });
        showAdminMessage('Coupon status updated.');
        await loadCoupons();
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

async function deleteCoupon(code) {
    if (!confirm(`Are you sure you want to delete coupon "${code}"?`)) return;
    try {
        await apiRequest('/admin/coupons/' + encodeURIComponent(code), { method: 'DELETE' });
        showAdminMessage('Coupon deleted.');
        await loadCoupons();
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

async function logoutAdmin() {
    clearAuthentication();
    showAdminLoginGate('Signed out of Admin Dashboard.');
}

function showAdminLoginGate(message = '', isInfo = false) {
    const gate = document.getElementById('adminLoginGate');
    const shell = document.getElementById('adminMainShell');
    const logoutBtn = document.getElementById('adminLogoutBtn');
    const status = document.getElementById('adminLoginStatus');

    if (shell) shell.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (gate) gate.style.display = 'flex';
    if (status) {
        status.textContent = message;
        status.className = isInfo ? 'admin-login-status info' : 'admin-login-status';
    }
}

function fillDefaultAdminLogin() {
    const emailInput = document.getElementById('adminLoginEmail');
    const passInput = document.getElementById('adminLoginPassword');
    const status = document.getElementById('adminLoginStatus');
    if (emailInput) emailInput.value = 'admin@epris.com';
    if (passInput) passInput.value = 'ChangeMe!2026';
    if (status) {
        status.textContent = 'Default admin credentials filled. Click "Sign In to Dashboard".';
        status.className = 'admin-login-status info';
    }
}

async function handleAdminLogin(event) {
    event.preventDefault();
    const email = (document.getElementById('adminLoginEmail')?.value || '').trim();
    const password = document.getElementById('adminLoginPassword')?.value || '';
    const status = document.getElementById('adminLoginStatus');
    const btn = document.getElementById('adminLoginSubmitBtn');

    if (status) {
        status.textContent = 'Verifying administrator credentials...';
        status.className = 'admin-login-status info';
    }
    if (btn) btn.disabled = true;

    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (!data || !data.user || data.user.role !== 'admin') {
            if (status) {
                status.textContent = 'This account does not have administrator privileges.';
                status.className = 'admin-login-status';
            }
            if (btn) btn.disabled = false;
            return;
        }

        saveAuthenticatedUser(data);
        await enterAdminDashboard();
    } catch (error) {
        if (status) {
            status.textContent = error.message || 'Invalid email or password.';
            status.className = 'admin-login-status';
        }
    } finally {
        if (btn) btn.disabled = false;
    }
}

let adminTabsBound = false;
async function enterAdminDashboard() {
    const gate = document.getElementById('adminLoginGate');
    const shell = document.getElementById('adminMainShell');
    const logoutBtn = document.getElementById('adminLogoutBtn');

    if (gate) gate.style.display = 'none';
    if (shell) shell.style.display = 'block';
    if (logoutBtn) logoutBtn.style.display = 'inline-block';

    if (!adminTabsBound) {
        document.querySelectorAll('.admin-tabs button').forEach(button => {
            button.addEventListener('click', () => {
                document.querySelectorAll('.admin-tabs button, .admin-panel').forEach(element => element.classList.remove('active'));
                button.classList.add('active');
                const targetPanel = document.getElementById(button.dataset.panel);
                if (targetPanel) targetPanel.classList.add('active');
            });
        });
        adminTabsBound = true;
    }

    await Promise.all([
        loadProducts(),
        loadOrders(),
        loadCustomers(),
        loadCoupons(),
        loadAdminQuestions()
    ]);
}

function renderAdminAnalytics() {
    const catContainer = document.getElementById('adminCategoryRevenueBars');
    const topContainer = document.getElementById('adminTopProductsBars');
    if (!catContainer || !topContainer) return;

    const prodCatMap = new Map();
    (adminProducts || []).forEach(p => prodCatMap.set(String(p.id), p.category || 'Other'));

    const catRev = new Map();
    const topUnits = new Map();

    (adminOrders || []).forEach(order => {
        if (order.status === 'Cancelled' || order.status === 'Payment Failed') return;
        (order.items || []).forEach(it => {
            const cat = prodCatMap.get(String(it.productId || it.id)) || 'Fashion';
            const lineTotal = (Number(it.price) || 0) * (Number(it.quantity) || 1);
            catRev.set(cat, (catRev.get(cat) || 0) + lineTotal);
            topUnits.set(it.name, (topUnits.get(it.name) || 0) + (Number(it.quantity) || 1));
        });
    });

    const catEntries = Array.from(catRev.entries()).sort((a, b) => b[1] - a[1]);
    const maxCat = catEntries.length ? catEntries[0][1] : 1;
    catContainer.innerHTML = catEntries.length
        ? catEntries.map(([cat, val]) => `
            <div class="analytics-bar-row">
                <span style="min-width:90px;font-weight:600;">${cat}</span>
                <div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:${Math.round((val / maxCat) * 100)}%;"></div></div>
                <strong style="min-width:70px;text-align:right;">${money(val)}</strong>
            </div>
        `).join('')
        : '<p style="color:#6b7078;font-size:12px;">No order revenue recorded yet.</p>';

    const topEntries = Array.from(topUnits.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxUnits = topEntries.length ? topEntries[0][1] : 1;
    topContainer.innerHTML = topEntries.length
        ? topEntries.map(([name, qty]) => `
            <div class="analytics-bar-row">
                <span style="min-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${name}">${name}</span>
                <div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:${Math.round((qty / maxUnits) * 100)}%;"></div></div>
                <strong style="min-width:50px;text-align:right;">${qty} sold</strong>
            </div>
        `).join('')
        : '<p style="color:#6b7078;font-size:12px;">No product sales recorded yet.</p>';
}

function exportOrdersCSV() {
    if (!adminOrders || adminOrders.length === 0) {
        showAdminMessage('No orders available to export.', true);
        return;
    }
    const headers = ['Order ID', 'Date', 'Customer Name', 'Email', 'Items', 'Subtotal', 'Discount', 'Total', 'Payment', 'Status'];
    const escapeCsv = (val) => '"' + String(val ?? '').replace(/"/g, '""') + '"';
    const rows = adminOrders.map(o => [
        o.id,
        new Date(o.createdAt || o.date || Date.now()).toISOString(),
        o.customer?.name || o.address?.name || 'Customer',
        o.customer?.email || '',
        (o.items || []).map(i => `${i.name} x${i.quantity || 1}`).join('; '),
        o.subtotal || 0,
        o.discount || 0,
        o.total || 0,
        typeof o.payment === 'object' ? `${o.payment.type}:${o.payment.status}` : (o.payment || 'cod'),
        o.status || 'Pending'
    ].map(escapeCsv).join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `epris-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showAdminMessage('Exported ' + adminOrders.length + ' orders to CSV.');
}

async function loadAdminQuestions() {
    const tbody = document.getElementById('questionsTable');
    if (!tbody) return;
    try {
        const data = await apiRequest('/admin/questions');
        const qs = data.questions || [];
        if (qs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:30px; color:#64748b;">No customer questions submitted yet.</td></tr>';
            return;
        }
        tbody.innerHTML = qs.map(q => `
            <tr>
                <td><strong>#${q.productId}</strong></td>
                <td>${q.userName || 'Shopper'}</td>
                <td>${q.question}</td>
                <td>${q.answer ? `<span style="color:#16a34a;">${q.answer}</span>` : '<span style="color:#b83d35;">Unanswered</span>'}</td>
                <td><button class="table-action" onclick="answerAdminQuestion('${q.id}')">${q.answer ? 'Edit Reply' : 'Reply'}</button></td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#b83d35;">Could not load questions.</td></tr>';
    }
}

async function answerAdminQuestion(qid) {
    const reply = prompt('Enter your specialist answer for this product question:');
    if (!reply || !reply.trim()) return;
    try {
        await apiRequest('/admin/questions/' + encodeURIComponent(qid), {
            method: 'PATCH',
            body: JSON.stringify({ answer: reply.trim() })
        });
        showAdminMessage('Answer published to product page!');
        await loadAdminQuestions();
    } catch (err) {
        showAdminMessage(err.message, true);
    }
}

/* ==========================================================================
   5. EXPORT HANDLERS TO WINDOW OBJECT (PREVENTS INLINE ONCLICK FAILURES)
   ========================================================================== */
window.showAdminMessage = showAdminMessage;
window.money = money;

window.loadProducts = loadProducts;
window.openProductForm = openProductForm;
window.handleProductImageUpload = handleProductImageUpload;
window.updateImagePreview = updateImagePreview;
window.closeProductForm = closeProductForm;
window.editProduct = editProduct;
window.saveProduct = saveProduct;
window.deleteProduct = deleteProduct;

window.loadOrders = loadOrders;
window.viewOrderDetail = viewOrderDetail;
window.closeOrderDetail = closeOrderDetail;
window.openAdminInvoice = openAdminInvoice;
window.updateOrderStatus = updateOrderStatus;

window.loadCustomers = loadCustomers;

window.loadCoupons = loadCoupons;
window.openCouponForm = openCouponForm;
window.closeCouponForm = closeCouponForm;
window.saveCoupon = saveCoupon;
window.toggleCoupon = toggleCoupon;
window.deleteCoupon = deleteCoupon;

window.logoutAdmin = logoutAdmin;
window.handleAdminLogin = handleAdminLogin;
window.fillDefaultAdminLogin = fillDefaultAdminLogin;
window.exportOrdersCSV = exportOrdersCSV;
window.loadAdminQuestions = loadAdminQuestions;
window.answerAdminQuestion = answerAdminQuestion;

function openAdminWhatsAppCustomer(orderId) {
    const order = adminOrders.find(o => String(o.id) === String(orderId));
    if (!order) return;
    const rawPhone = String(order.customer?.phone || order.address?.phone || '').replace(/\D/g, '');
    if (!rawPhone) {
        showAdminMessage('No phone number found for this customer.', true);
        return;
    }
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const custName = order.customer?.name || order.address?.name || 'Customer';
    const msg = `Hi ${custName}, update from EPRIS Fashion Store! Your Order #${order.id} (Rs.${Number(order.total || 0).toLocaleString('en-IN')}) status is currently: ${order.status}.`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
}

async function testAdminWhatsApp() {
    const target = prompt('Send a test WhatsApp alert to (with country code):', '917981512162');
    if (!target) return;
    try {
        showAdminMessage('Testing WhatsApp notification...', false);
        const res = await apiRequest('/admin/test-whatsapp', {
            method: 'POST',
            body: JSON.stringify({ to: target.trim() })
        });
        showAdminMessage(`✅ Test WhatsApp sent via ${res.mode} to +${res.to}!`, false);
    } catch (err) {
        showAdminMessage('❌ WhatsApp test failed: ' + err.message, true);
    }
}

async function testAdminEmail() {
    const recipient = prompt('Send a test confirmation email to:', 'rakeshreddy056012@gmail.com');
    if (!recipient) return;
    try {
        showAdminMessage('Testing email delivery...', false);
        const res = await apiRequest('/admin/test-email', {
            method: 'POST',
            body: JSON.stringify({ to: recipient.trim() })
        });
        showAdminMessage(`✅ Test email sent via ${res.mode} to ${res.to}!`, false);
    } catch (err) {
        showAdminMessage('❌ Email test failed: ' + err.message, true);
    }
}

/* ==========================================================================
   6. DOM INITIALIZATION & MODAL BACKDROP HANDLING
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
    // Backdrop click dismiss for modal dialogs
    ['orderDetailDialog', 'productDialog', 'couponDialog'].forEach(dialogId => {
        const dialog = document.getElementById(dialogId);
        if (dialog) {
            dialog.addEventListener('click', (e) => {
                if (e.target === dialog) {
                    if (dialogId === 'orderDetailDialog') closeOrderDetail();
                    else if (dialogId === 'productDialog') closeProductForm();
                    else if (dialogId === 'couponDialog') closeCouponForm();
                }
            });
        }
    });

    const token = typeof getAuthToken === 'function' ? getAuthToken() : null;
    if (!token) {
        showAdminLoginGate('');
        return;
    }

    try {
        const data = await apiRequest('/auth/me');
        const user = data && data.user;
        if (!user) {
            clearAuthentication();
            showAdminLoginGate('Session expired. Please sign in as Administrator.');
            return;
        }
        saveAuthenticatedUser({ ...data, token });
        if (user.role !== 'admin') {
            showAdminLoginGate(`Currently signed in as ${user.email} (customer). Sign in below with an administrator account.`);
            return;
        }
        await enterAdminDashboard();
    } catch (error) {
        clearAuthentication();
        showAdminLoginGate('Please sign in with your administrator credentials.');
    }
});
