'use strict';

require('dotenv').config();

let lastWhatsAppResult = null;

function isRealEnvValue(val) {
    const clean = String(val || '').trim();
    return Boolean(clean && !clean.startsWith('your-') && !clean.includes('your_'));
}

function normalizePhoneNumber(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    return digits;
}

function getOwnerWhatsAppNumber() {
    const configured = process.env.OWNER_WHATSAPP_NUMBER || process.env.CALLMEBOT_PHONE || '917981512162';
    return normalizePhoneNumber(configured) || '917981512162';
}

function getWhatsAppTransportMode() {
    if (isRealEnvValue(process.env.WHATSAPP_WEBHOOK_URL)) return 'webhook-https';
    if (isRealEnvValue(process.env.WHATSAPP_CLOUD_TOKEN) && isRealEnvValue(process.env.WHATSAPP_PHONE_NUMBER_ID)) return 'meta-cloud';
    if (isRealEnvValue(process.env.TWILIO_ACCOUNT_SID) && isRealEnvValue(process.env.TWILIO_AUTH_TOKEN) && isRealEnvValue(process.env.TWILIO_WHATSAPP_FROM)) return 'twilio';
    if (isRealEnvValue(process.env.CALLMEBOT_APIKEY)) return 'callmebot';
    return 'unconfigured';
}

function getLastWhatsAppResult() {
    return lastWhatsAppResult;
}

function money(n) {
    return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

function buildOrderWhatsAppText(customer, order, isOwnerAlert = false) {
    const itemsText = (order.items || [])
        .map(it => `• ${it.name} (${it.size || 'M'}/${it.color || 'Black'}) × ${it.quantity || 1} — ${money((it.price || 0) * (it.quantity || 1))}`)
        .join('\n');
    const payType = String(order.payment?.type || 'cod').toUpperCase();
    const utrLine = order.payment?.providerPaymentId ? ` (Ref: ${order.payment.providerPaymentId})` : '';
    const addr = order.address
        ? `${order.address.name || ''}, ${order.address.street || ''}, ${order.address.city || ''}, ${order.address.state || ''} ${order.address.zip || ''}`
        : '';

    if (isOwnerAlert) {
        return [
            `🛍️ *NEW EPRIS STORE ORDER*`,
            `*Order ID:* ${order.id}`,
            `*Customer:* ${customer?.name || order.address?.name || 'Customer'} (${order.address?.phone || 'No phone'})`,
            customer?.email ? `*Email:* ${customer.email}` : '',
            `*Payment:* ${payType}${utrLine} | *Status:* ${order.status || 'Confirmed'}`,
            `*Total:* ${money(order.total)}`,
            ``,
            `*Items:*`,
            itemsText,
            addr ? `\n*Address:* ${addr}` : ''
        ].filter(Boolean).join('\n');
    }

    return [
        `✅ *EPRIS Fashion — Order Confirmation*`,
        `Hi ${customer?.name || order.address?.name || 'there'}, thank you for shopping with EPRIS!`,
        ``,
        `*Order ID:* ${order.id}`,
        `*Payment:* ${payType}${utrLine}`,
        `*Total:* ${money(order.total)}`,
        ``,
        `*Items:*`,
        itemsText,
        addr ? `\n*Shipping To:* ${addr}` : '',
        `\nWe will notify you when your parcel ships! 🚚`
    ].filter(Boolean).join('\n');
}

async function sendWhatsAppMessageDetailed(toPhone, message) {
    const mode = getWhatsAppTransportMode();
    const cleanTo = normalizePhoneNumber(toPhone);
    if (!cleanTo) {
        return { ok: false, mode, error: 'Missing recipient WhatsApp phone number' };
    }

    try {
        // 1. Custom HTTPS Webhook (e.g., WhatsApp Business relay)
        if (mode === 'webhook-https') {
            const resp = await fetch(String(process.env.WHATSAPP_WEBHOOK_URL).trim(), {
                method: 'POST',
                redirect: 'follow',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ to: cleanTo, message })
            });
            if (!resp.ok) throw new Error(`WhatsApp Webhook ${resp.status}: ${await resp.text()}`);
            console.log(`[WhatsApp] Sent via Webhook → +${cleanTo}`);
            lastWhatsAppResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastWhatsAppResult;
        }

        // 2. Meta WhatsApp Cloud API (Official Graph API)
        if (mode === 'meta-cloud') {
            const phoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID).trim();
            const token = String(process.env.WHATSAPP_CLOUD_TOKEN).trim();
            const resp = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(phoneId)}/messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: cleanTo,
                    type: 'text',
                    text: { preview_url: false, body: message }
                })
            });
            if (!resp.ok) throw new Error(`Meta WhatsApp API ${resp.status}: ${await resp.text()}`);
            console.log(`[WhatsApp] Sent via Meta Cloud API → +${cleanTo}`);
            lastWhatsAppResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastWhatsAppResult;
        }

        // 3. Twilio WhatsApp REST API
        if (mode === 'twilio') {
            const sid = String(process.env.TWILIO_ACCOUNT_SID).trim();
            const auth = String(process.env.TWILIO_AUTH_TOKEN).trim();
            const fromRaw = String(process.env.TWILIO_WHATSAPP_FROM).trim();
            const fromNum = fromRaw.startsWith('whatsapp:') ? fromRaw : `whatsapp:${fromRaw}`;
            const params = new URLSearchParams({
                From: fromNum,
                To: `whatsapp:+${cleanTo}`,
                Body: message
            });
            const basic = Buffer.from(`${sid}:${auth}`).toString('base64');
            const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${basic}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: params.toString()
            });
            if (!resp.ok) throw new Error(`Twilio API ${resp.status}: ${await resp.text()}`);
            console.log(`[WhatsApp] Sent via Twilio → +${cleanTo}`);
            lastWhatsAppResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastWhatsAppResult;
        }

        // 4. CallMeBot Free WhatsApp Alerts (Owner alerts only via free GET API)
        if (mode === 'callmebot') {
            const apiKey = String(process.env.CALLMEBOT_APIKEY).trim();
            const targetPhone = normalizePhoneNumber(process.env.CALLMEBOT_PHONE || getOwnerWhatsAppNumber());
            if (cleanTo !== targetPhone) {
                return { ok: false, mode, error: 'CallMeBot only sends to your authorized owner phone number; customer message skipped.' };
            }
            const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(targetPhone)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(apiKey)}`;
            const resp = await fetch(url);
            if (!resp.ok) throw new Error(`CallMeBot ${resp.status}: ${await resp.text()}`);
            console.log(`[WhatsApp] Sent via CallMeBot → +${targetPhone}`);
            lastWhatsAppResult = { ok: true, mode, error: null, at: new Date().toISOString() };
            return lastWhatsAppResult;
        }

        const msg = 'WhatsApp background API not configured (set CALLMEBOT_APIKEY, WHATSAPP_CLOUD_TOKEN, or WHATSAPP_WEBHOOK_URL)';
        lastWhatsAppResult = { ok: false, mode, error: msg, at: new Date().toISOString() };
        return lastWhatsAppResult;
    } catch (err) {
        console.error('[WhatsApp] Send error:', err.message);
        lastWhatsAppResult = { ok: false, mode, error: err.message, at: new Date().toISOString() };
        return lastWhatsAppResult;
    }
}

async function sendOwnerWhatsAppAlert(customer, order) {
    const ownerPhone = getOwnerWhatsAppNumber();
    const text = buildOrderWhatsAppText(customer, order, true);
    return sendWhatsAppMessageDetailed(ownerPhone, text);
}

async function sendCustomerWhatsAppOrder(customer, order) {
    const mode = getWhatsAppTransportMode();
    if (mode === 'callmebot' || mode === 'unconfigured') {
        return { ok: false, mode, error: null };
    }
    const custPhone = customer?.phone || order?.address?.phone;
    if (!custPhone) return { ok: false, mode, error: 'No customer phone provided' };
    const text = buildOrderWhatsAppText(customer, order, false);
    return sendWhatsAppMessageDetailed(custPhone, text);
}

async function sendTestWhatsApp(toPhone) {
    const target = normalizePhoneNumber(toPhone || getOwnerWhatsAppNumber());
    const text = `✅ EPRIS Fashion Store WhatsApp Test (${getWhatsAppTransportMode()}) is working!`;
    return sendWhatsAppMessageDetailed(target, text);
}

module.exports = {
    getOwnerWhatsAppNumber,
    getWhatsAppTransportMode,
    getLastWhatsAppResult,
    normalizePhoneNumber,
    sendWhatsAppMessageDetailed,
    sendOwnerWhatsAppAlert,
    sendCustomerWhatsAppOrder,
    sendTestWhatsApp
};
