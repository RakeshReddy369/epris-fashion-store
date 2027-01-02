'use strict';

require('dotenv').config();
const nodemailer = require('nodemailer');

// ---------------------------------------------------------------------------
// Transport configuration (HTTPS APIs first for Render Free Tier + SMTP fallback)
// ---------------------------------------------------------------------------
let transporter = null;
let lastEmailResult = null;

function getLastEmailResult() {
    return lastEmailResult;
}

function isRealEnvValue(val) {
    const clean = String(val || '').trim();
    return Boolean(clean && !clean.startsWith('your-') && !clean.includes('your-app-password'));
}

function getEmailTransportMode() {
    if (isRealEnvValue(process.env.EMAIL_WEBHOOK_URL)) return 'webhook-https';
    if (isRealEnvValue(process.env.RESEND_API_KEY)) return 'resend-https';
    if (isRealEnvValue(process.env.BREVO_API_KEY)) return 'brevo-https';
    const user = String(process.env.EMAIL_USER || '').trim();
    const pass = String(process.env.EMAIL_PASS || '').replace(/\s+/g, '');
    if (isRealEnvValue(user) && isRealEnvValue(pass)) return 'smtp';
    return 'unconfigured';
}

function getTransporter() {
    if (transporter) return transporter;

    const user = String(process.env.EMAIL_USER || '').trim();
    const pass = String(process.env.EMAIL_PASS || '').replace(/\s+/g, '');

    if (!isRealEnvValue(user) || !isRealEnvValue(pass)) {
        return null;
    }

    transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 587),
        secure: process.env.EMAIL_SECURE === 'true',
        family: 4,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: { user, pass }
    });

    return transporter;
}

function getStorefrontUrl() {
    return String(process.env.STOREFRONT_URL || 'https://epris-fashion-store.onrender.com').replace(/\/+$/, '');
}

// ---------------------------------------------------------------------------
// Helper: send an email via HTTPS API (Render-safe) or SMTP fallback
// ---------------------------------------------------------------------------
async function sendMailDetailed(to, subject, html) {
    const mode = getEmailTransportMode();
    if (!to || !String(to).includes('@')) {
        console.warn('[Email] Invalid recipient email:', to);
        return { ok: false, mode, error: 'Invalid recipient email address' };
    }

    let fromEmail = 'rakeshreddy056012@gmail.com';
    if (isRealEnvValue(process.env.EMAIL_USER)) {
        fromEmail = String(process.env.EMAIL_USER).trim();
    } else if (isRealEnvValue(process.env.EMAIL_FROM)) {
        const match = String(process.env.EMAIL_FROM).match(/<([^>]+)>/);
        if (match && match[1]) fromEmail = match[1].trim();
    }
    const fromHeader = isRealEnvValue(process.env.EMAIL_FROM)
        ? String(process.env.EMAIL_FROM).trim()
        : `EPRIS Fashion <${fromEmail}>`;

    try {
        // 1. HTTPS Webhook Relay (e.g. Google Apps Script Web App — sends via Google's own servers, 100% DMARC pass!)
        if (mode === 'webhook-https') {
            const resp = await fetch(String(process.env.EMAIL_WEBHOOK_URL).trim(), {
                method: 'POST',
                redirect: 'follow',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ to: String(to).trim(), subject, html, from: fromHeader })
            });
            if (!resp.ok) {
                const errText = await resp.text();
                throw new Error(`Webhook ${resp.status}: ${errText}`);
            }
            console.log(`[Email] Sent via HTTPS Webhook "${subject}" → ${to}`);
            lastEmailResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastEmailResult;
        }

        // 2. Resend HTTP API (Over HTTPS port 443; uses onboarding@resend.dev if sender is free gmail.com)
        if (mode === 'resend-https') {
            const useDefaultResendSender = /@(gmail|yahoo|outlook|hotmail)\.com$/i.test(fromEmail);
            const resendFrom = isRealEnvValue(process.env.RESEND_FROM)
                ? String(process.env.RESEND_FROM).trim()
                : (useDefaultResendSender ? 'EPRIS Fashion <onboarding@resend.dev>' : fromHeader);
            const resp = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${String(process.env.RESEND_API_KEY).trim()}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: resendFrom,
                    reply_to: fromEmail,
                    to: [String(to).trim()],
                    subject,
                    html
                })
            });
            if (!resp.ok) {
                const errText = await resp.text();
                throw new Error(`Resend API ${resp.status}: ${errText}`);
            }
            console.log(`[Email] Sent via Resend HTTPS "${subject}" → ${to}`);
            lastEmailResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastEmailResult;
        }

        // 3. Brevo HTTP API (Requires custom domain for DMARC inbox placement; free gmail senders often go to Spam)
        if (mode === 'brevo-https') {
            const apiKey = String(process.env.BREVO_API_KEY).trim();
            if (apiKey.startsWith('xsmtpsib-')) {
                throw new Error('BREVO_API_KEY is set to an SMTP key (xsmtpsib-...). Please use a Brevo API v3 key (starts with xkeysib-...) under SMTP & API -> API Keys.');
            }
            if (/@gmail\.com$/i.test(fromEmail)) {
                console.warn('[Email] Warning: Sending via Brevo using @gmail.com fails Gmail DMARC — check Spam/All Mail or switch to EMAIL_WEBHOOK_URL (Google Apps Script).');
            }
            const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                    'api-key': apiKey,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    sender: { name: 'EPRIS Fashion', email: fromEmail },
                    replyTo: { name: 'EPRIS Fashion', email: fromEmail },
                    to: [{ email: String(to).trim() }],
                    subject,
                    htmlContent: html
                })
            });
            if (!resp.ok) {
                const errText = await resp.text();
                throw new Error(`Brevo API ${resp.status}: ${errText}`);
            }
            console.log(`[Email] Sent via Brevo HTTPS "${subject}" → ${to}`);
            lastEmailResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastEmailResult;
        }

        // 4. Direct SMTP (Local development or Render paid plans)
        const transport = getTransporter();
        if (!transport) {
            const msg = 'Email not configured (no BREVO_API_KEY, RESEND_API_KEY, EMAIL_WEBHOOK_URL, or EMAIL_USER+EMAIL_PASS)';
            console.log(`[Email] ${msg} — skipping "${subject}" → ${to}`);
            lastEmailResult = { ok: false, mode, error: msg, at: new Date().toISOString() };
            return lastEmailResult;
        }

        await transport.sendMail({ from: fromHeader, to: String(to).trim(), subject, html });
        console.log(`[Email] Sent via SMTP "${subject}" → ${to}`);
        lastEmailResult = { ok: true, mode, error: null, at: new Date().toISOString() };
        return lastEmailResult;
    } catch (err) {
        console.error('[Email] Send error:', err.message);
        if (process.env.RENDER && /timeout|ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(String(err.message))) {
            console.error('[Email] Note: Render Free Tier blocks outbound SMTP ports (25/465/587). Set BREVO_API_KEY, RESEND_API_KEY, or EMAIL_WEBHOOK_URL in Render Environment for HTTPS delivery.');
        }
        lastEmailResult = { ok: false, mode, error: err.message, at: new Date().toISOString() };
        return lastEmailResult;
    }
}

async function sendMail(to, subject, html) {
    const result = await sendMailDetailed(to, subject, html);
    return result.ok;
}

// ---------------------------------------------------------------------------
// Shared template wrapper
// ---------------------------------------------------------------------------
function template(content) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  body { margin: 0; padding: 0; background: #f4f5f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #15171a; }
  .wrap { max-width: 620px; margin: 32px auto; background: white; border: 1px solid #e0e2e6; }
  .header { background: #17191c; padding: 26px 36px; }
  .header h1 { margin: 0; color: white; font-size: 22px; letter-spacing: 3px; }
  .header h1 span { color: #c84a35; }
  .body { padding: 36px; }
  .body h2 { margin-top: 0; font-size: 22px; }
  .body p { line-height: 1.7; color: #444; }
  .info-box { background: #f8f9fb; border: 1px solid #e4e6ea; border-radius: 4px; padding: 20px 24px; margin: 24px 0; }
  .info-box h3 { margin-top: 0; font-size: 13px; color: #888; letter-spacing: 1px; text-transform: uppercase; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 8px; }
  table.items th { text-align: left; font-size: 11px; color: #888; letter-spacing: 1px; padding: 6px 0; border-bottom: 1px solid #e4e6ea; }
  table.items td { padding: 10px 0; border-bottom: 1px solid #f0f1f3; font-size: 14px; }
  .total-row td { font-weight: 700; font-size: 16px; border-bottom: none; padding-top: 14px; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 700; }
  .status-Confirmed, .status-Processing { background: #e6f3ff; color: #1a6fc4; }
  .status-Shipped { background: #fff3d6; color: #b45309; }
  .status-Delivered { background: #e8f5ef; color: #1a7a4a; }
  .status-Cancelled, .status-Refunded { background: #fde8e8; color: #b83d35; }
  .btn { display: inline-block; margin-top: 8px; padding: 13px 26px; background: #17191c; color: white; text-decoration: none; font-weight: 700; border-radius: 3px; }
  .footer { background: #f8f9fb; border-top: 1px solid #e0e2e6; padding: 20px 36px; font-size: 12px; color: #888; text-align: center; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header"><h1>EPR<span>I</span>S</h1></div>
  <div class="body">${content}</div>
  <div class="footer">
    EPRIS Fashion Store &nbsp;|&nbsp; rakeshreddy056012@gmail.com &nbsp;|&nbsp; +91 7981512162<br>
    <small>You received this email because you placed an order on EPRIS.</small>
  </div>
</div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Money formatter
// ---------------------------------------------------------------------------
function money(n) {
    return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

// ---------------------------------------------------------------------------
// Email: Order Confirmation
// ---------------------------------------------------------------------------
async function buildOrderConfirmationHtml(user, order) {
    const itemRows = (order.items || []).map(item => `
        <tr>
            <td>${item.name} <small style="color:#888">${item.size || ''} / ${item.color || ''}</small></td>
            <td style="text-align:center">${item.quantity}</td>
            <td style="text-align:right">${money(item.price * item.quantity)}</td>
        </tr>`).join('');

    return template(`
        <h2>Your order is confirmed! 🎉</h2>
        <p>Hi ${user.name || 'there'},</p>
        <p>Thank you for shopping with EPRIS. We've received your order and we're getting it ready!</p>

        <div class="info-box">
            <h3>Order Details</h3>
            <p style="margin:0 0 4px"><strong>Order ID:</strong> ${order.id}</p>
            <p style="margin:0 0 4px"><strong>Date:</strong> ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p style="margin:0"><strong>Status:</strong> <span class="status-badge status-Confirmed">Confirmed</span></p>
        </div>

        <div class="info-box">
            <h3>Items Ordered</h3>
            <table class="items">
                <thead><tr><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th></tr></thead>
                <tbody>
                    ${itemRows}
                    <tr><td colspan="2" style="border:none;padding-top:10px;color:#888;font-size:13px">Delivery (${order.delivery?.type || 'standard'})</td><td style="text-align:right;border:none;padding-top:10px;font-size:13px">${order.shipping === 0 ? 'FREE' : money(order.shipping)}</td></tr>
                    <tr><td colspan="2" style="border:none;color:#888;font-size:13px">Tax (10%)</td><td style="text-align:right;border:none;font-size:13px">${money(order.tax)}</td></tr>
                    <tr class="total-row"><td colspan="2">Total</td><td style="text-align:right">${money(order.total)}</td></tr>
                </tbody>
            </table>
        </div>

        <div class="info-box">
            <h3>Shipping Address</h3>
            <p style="margin:0">${order.address?.name}<br>${order.address?.street}<br>${order.address?.city}, ${order.address?.state} ${order.address?.zip}<br>${order.address?.phone ? `📞 ${order.address.phone}` : ''}</p>
        </div>

        <div class="info-box">
            <h3>Payment</h3>
            <p style="margin:0"><strong>${(order.payment?.type || 'cod').toUpperCase()}</strong></p>
        </div>

        <p>We'll send you another email when your order ships. You can track your order anytime from your profile page.</p>
        <p>Happy shopping! 🛍️</p>`);
}

async function sendOrderConfirmation(user, order) {
    const html = await buildOrderConfirmationHtml(user, order);
    return sendMail(user.email, `Order Confirmed — ${order.id} | EPRIS Fashion`, html);
}

async function sendOrderConfirmationDetailed(user, order) {
    const html = await buildOrderConfirmationHtml(user, order);
    return sendMailDetailed(user.email, `Order Confirmed — ${order.id} | EPRIS Fashion`, html);
}

function getOwnerNotifyEmail() {
    if (isRealEnvValue(process.env.OWNER_NOTIFY_EMAIL)) {
        return String(process.env.OWNER_NOTIFY_EMAIL).trim();
    }
    if (isRealEnvValue(process.env.EMAIL_USER) && !/admin@epris\.com/i.test(process.env.EMAIL_USER)) {
        return String(process.env.EMAIL_USER).trim();
    }
    return 'rakeshreddy056012@gmail.com';
}

async function sendOwnerOrderAlert(customer, order) {
    const ownerEmail = getOwnerNotifyEmail();
    if (!ownerEmail || !ownerEmail.includes('@')) {
        return { ok: false, mode: getEmailTransportMode(), error: 'No owner alert email configured' };
    }

    const itemRows = (order.items || []).map(item => `
        <tr>
            <td>${item.name} <small style="color:#888">${item.size || ''} / ${item.color || ''}</small></td>
            <td style="text-align:center">${item.quantity}</td>
            <td style="text-align:right">${money(item.price * item.quantity)}</td>
        </tr>`).join('');

    const paymentType = String(order.payment?.type || 'cod').toUpperCase();
    const utrText = order.payment?.providerPaymentId ? ` (Ref: ${order.payment.providerPaymentId})` : '';

    const html = template(`
        <h2>New Store Order Received 🛍️</h2>
        <p>A customer just placed an order on <strong>EPRIS Fashion Store</strong>.</p>

        <div class="info-box">
            <h3>Customer &amp; Order Info</h3>
            <p style="margin:0 0 4px"><strong>Order ID:</strong> ${order.id}</p>
            <p style="margin:0 0 4px"><strong>Customer:</strong> ${customer?.name || order.address?.name || 'Customer'}</p>
            <p style="margin:0 0 4px"><strong>Customer Email:</strong> ${customer?.email || 'N/A'}</p>
            <p style="margin:0 0 4px"><strong>Phone:</strong> ${order.address?.phone || 'N/A'}</p>
            <p style="margin:0"><strong>Payment:</strong> ${paymentType}${utrText} &bull; <strong>Status:</strong> ${order.status || 'Confirmed'}</p>
        </div>

        <div class="info-box">
            <h3>Items Ordered</h3>
            <table class="items">
                <thead><tr><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th></tr></thead>
                <tbody>
                    ${itemRows}
                    <tr class="total-row"><td colspan="2">Order Total</td><td style="text-align:right">${money(order.total)}</td></tr>
                </tbody>
            </table>
        </div>

        <div class="info-box">
            <h3>Shipping Address</h3>
            <p style="margin:0">${order.address?.name}<br>${order.address?.street}<br>${order.address?.city}, ${order.address?.state} ${order.address?.zip}</p>
        </div>

        <p style="text-align:center"><a class="btn" href="${getStorefrontUrl()}/admin.html">Manage Order in Admin</a></p>`);

    return sendMailDetailed(ownerEmail, `🛍️ New Order ${order.id} (${money(order.total)}) | EPRIS Store`, html);
}

async function sendTestEmail(toEmail) {
    const html = template(`
        <h2>Email Delivery Test Successful ✅</h2>
        <p>Your EPRIS Fashion Store email transport (<strong>${getEmailTransportMode()}</strong>) is working correctly.</p>
        <p style="text-align:center"><a class="btn" href="${getStorefrontUrl()}/index.html">Visit Storefront</a></p>
    `);
    return sendMailDetailed(toEmail, 'EPRIS Store Email Delivery Test', html);
}

// ---------------------------------------------------------------------------
// Email: Order Status Update
// ---------------------------------------------------------------------------
async function sendOrderStatusUpdate(user, order) {
    const messages = {
        Confirmed: {
            headline: 'Your order has been confirmed ✅', body: "We've confirmed your order and it will be processed shortly." },
        Processing:     { headline: 'Your order is being processed 🔧', body: 'Our team is carefully picking and packing your items.' },
        Shipped: { headline: 'Your order is on its way! 🚚', body: 'Your package has been handed over to our delivery partner and is now on its way to you.' },
        Delivered: { headline: 'Your order has been delivered 🎉', body: 'We hope you love your new items! If you have any issues, please contact our support team.' },
        Cancelled: { headline: 'Your order has been cancelled ❌', body: 'Your order has been cancelled. If you paid online, a refund will be processed within 5-7 business days.' },
        Refunded: { headline: 'Your refund is being processed 💳', body: 'We are processing your refund. It should appear in your account within 5-7 business days.' },
    'Payment Failed': { headline: 'Payment failed for your order ⚠️', body: 'Unfortunately your payment could not be processed. Please try again or contact support.' }
};

const info = messages[order.status] || { headline: `Order status updated to ${order.status}`, body: 'Please check your order details on the website.' };

const html = template(`
        <h2>${info.headline}</h2>
        <p>Hi ${user.name || 'there'},</p>
        <p>${info.body}</p>

        <div class="info-box">
            <h3>Order Summary</h3>
            <p style="margin:0 0 4px"><strong>Order ID:</strong> ${order.id}</p>
            <p style="margin:0 0 4px"><strong>Total:</strong> ${money(order.total)}</p>
            <p style="margin:0"><strong>Status:</strong> <span class="status-badge status-${order.status}">${order.status}</span></p>
        </div>

        <p style="text-align:center"><a class="btn" href="${getStorefrontUrl()}/profile.html">View My Orders</a></p>`);

return sendMail(user.email, `Order Update — ${order.status} | EPRIS Fashion`, html);
}

// ---------------------------------------------------------------------------
// Email: Welcome (on registration)
// ---------------------------------------------------------------------------
async function sendWelcomeEmail(user) {
    const html = template(`
        <h2>Welcome to EPRIS! 👋</h2>
        <p>Hi ${user.name || 'there'},</p>
        <p>Your account has been created successfully. Start exploring our latest collection!</p>
        <p>Here's what you can do:</p>
        <ul style="line-height:2;color:#444">
            <li>Browse hundreds of fashion items across Men, Women & Shoes</li>
            <li>Save your favourites to your wishlist ❤️</li>
            <li>Fast checkout with saved addresses</li>
            <li>Track all your orders in one place</li>
        </ul>
        <p style="text-align:center"><a class="btn" href="${getStorefrontUrl()}/index.html">Start Shopping</a></p>`);

    return sendMail(user.email, 'Welcome to EPRIS Fashion! 🎉', html);
}

module.exports = {
    sendOrderConfirmation,
    sendOrderConfirmationDetailed,
    sendOwnerOrderAlert,
    sendOrderStatusUpdate,
    sendWelcomeEmail,
    sendTestEmail,
    getEmailTransportMode,
    getLastEmailResult,
    getOwnerNotifyEmail
};

