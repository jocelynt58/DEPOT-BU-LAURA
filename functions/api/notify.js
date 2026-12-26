/* =====================================================================
 * Depot Bu Laura — Cloudflare Pages Function: POST /api/notify
 * 100% GRATIS & TANPA KARTU KREDIT/DEBIT (menggantikan Firebase Cloud Functions).
 *
 * Lokasi wajib di repository GitHub `jocelynt58/DEPOT-BU-LAURA`:
 *   functions/api/notify.js
 *
 * Environment Variable wajib di Cloudflare Pages:
 *   Settings -> Environment variables -> Add variable (pilih Encrypt/Secret)
 *   Nama  : FIREBASE_SERVICE_ACCOUNT_JSON
 *   Isi   : seluruh isi file JSON dari Firebase Console
 *           (Project Settings -> Service accounts -> Generate new private key)
 * ===================================================================== */

const PROJECT_ID = 'depot-bu-laura-1f53e';
const ALLOWED_ORIGINS = [
  'https://depotbulaura.pages.dev',
  'http://localhost:8788',
  'http://127.0.0.1:8788'
];
const SITE_URL = 'https://depotbulaura.pages.dev/#admin';
const OWNER_EMAILS = ['pratamaariya445@gmail.com', 'depotbulaura@gmail.com'];
let _cachedAccessToken = '';
let _cachedAccessTokenExp = 0;
const _recentNotifies = new Map();
const NOTIFY_COOLDOWN_MS = 60 * 1000;

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem) {
  const clean = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const buf = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
  return buf.buffer;
}

async function getGoogleAccessToken(serviceAccount, { forceRefresh = false } = {}) {
  const now = Math.floor(Date.now() / 1000);
  if (!forceRefresh && _cachedAccessToken && now < _cachedAccessTokenExp - 300) {
    return _cachedAccessToken;
  }
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const scope = [
    'https://www.googleapis.com/auth/firebase.messaging',
    'https://www.googleapis.com/auth/datastore',
    'https://www.googleapis.com/auth/identitytoolkit'
  ].join(' ');
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      sub: serviceAccount.client_email,
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
      scope
    })
  );
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(serviceAccount.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(sig)}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });
  if (!resp.ok) {
    throw new Error(`OAuth token error: ${resp.status}`);
  }
  const data = await resp.json();
  _cachedAccessToken = data.access_token;
  _cachedAccessTokenExp = now + (Number(data.expires_in) || 3600);
  return _cachedAccessToken;
}

function formatRupiah(num) {
  const n = Math.max(0, Math.round(Number(num) || 0));
  return 'Rp' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function summarizeItems(items) {
  if (!Array.isArray(items) || !items.length) return 'Lihat detail di Panel Pemilik';
  const parts = items.slice(0, 2).map((it) => {
    const qty = Math.max(1, Number(it && it.qty) || 1);
    const name = String((it && it.name) || 'Menu').slice(0, 40);
    return `${qty}x ${name}`;
  });
  if (items.length > 2) parts.push(`+${items.length - 2} menu lain`);
  return parts.join(', ');
}

function extractFirestoreString(field) {
  return field && typeof field.stringValue === 'string' ? field.stringValue : '';
}

function extractFirestoreNumber(field) {
  if (!field) return 0;
  if (typeof field.integerValue === 'string') return Number(field.integerValue) || 0;
  if (typeof field.doubleValue === 'number') return field.doubleValue;
  return 0;
}

async function fetchDocFromFirestore(accessToken, path) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${path}`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!resp.ok) return null;
  return resp.json();
}

async function listActiveOwnerTokens(accessToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/admin_push_tokens?pageSize=50`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!resp.ok) return [];
  const data = await resp.json();
  const docs = Array.isArray(data.documents) ? data.documents : [];
  const results = [];
  for (const doc of docs) {
    const fields = doc.fields || {};
    const active = fields.active && fields.active.booleanValue === true;
    const token = extractFirestoreString(fields.token).trim();
    const device = extractFirestoreString(fields.device).trim();
    if (active && token) {
      results.push({ name: doc.name, token, device });
    }
  }
  return results;
}

async function deleteFirestoreDocByName(accessToken, docName) {
  if (!docName) return;
  await fetch(`https://firestore.googleapis.com/v1/${docName}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` }
  }).catch(() => {});
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const headers = corsHeaders(request);

  try {
    const buildFcmMessage = ({ token, device, title: t, body: b, orderCode: oc, type: tp, ttl }) => {
      const isNative = String(device || '').startsWith('Android Native APK');
      const tag = oc ? `dbl-order-${oc}` : 'dbl-order-alert';
      const baseMsg = {
        token,
        data: { title: t, body: b, orderCode: oc, type: tp, url: SITE_URL }
      };
      if (isNative) {
        return {
          ...baseMsg,
          android: {
            priority: 'HIGH',
            ttl: `${ttl}s`,
            notification: {
              channel_id: 'dbl_orders_high',
              title: t,
              body: b,
              sound: 'default',
              tag
            }
          }
        };
      }
      return {
        ...baseMsg,
        webpush: {
          headers: { Urgency: 'high', TTL: String(ttl) },
          fcm_options: { link: SITE_URL }
        }
      };
    };

    const rawSecret = env && env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!rawSecret) {
      return new Response(
        JSON.stringify({ ok: false, error: 'FIREBASE_SERVICE_ACCOUNT_JSON belum diset di Cloudflare.' }),
        { status: 500, headers }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return new Response(JSON.stringify({ ok: false, error: 'Payload tidak valid.' }), { status: 400, headers });
    }

    const serviceAccount = JSON.parse(rawSecret);
    const accessToken = await getGoogleAccessToken(serviceAccount);

    // Mode tes notifikasi khusus pemilik (terverifikasi token Firebase Auth)
    if (body.type === 'test') {
      const authHeader = request.headers.get('Authorization') || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!idToken) {
        return new Response(JSON.stringify({ ok: false, error: 'Login pemilik diperlukan untuk tes notif.' }), { status: 401, headers });
      }
      const verifyResp = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ idToken })
      });
      if (!verifyResp.ok) {
        const errDetail = await verifyResp.text().catch(() => '');
        return new Response(JSON.stringify({ ok: false, error: `Verifikasi login gagal (${verifyResp.status}): ${errDetail.slice(0, 120)}` }), { status: 401, headers });
      }
      const verifyData = await verifyResp.json().catch(() => ({}));
      const authUser = verifyData && Array.isArray(verifyData.users) ? verifyData.users[0] : null;
      const authEmail = authUser && typeof authUser.email === 'string' ? authUser.email.toLowerCase() : '';
      if (!authUser || !authUser.emailVerified || !OWNER_EMAILS.includes(authEmail)) {
        return new Response(JSON.stringify({ ok: false, error: 'Hanya akun pemilik yang boleh mengirim tes notif.' }), { status: 403, headers });
      }
      const ownerTokens = await listActiveOwnerTokens(accessToken);
      if (!ownerTokens.length) {
        return new Response(JSON.stringify({ ok: false, error: 'Belum ada token HP tersimpan di admin_push_tokens.' }), { status: 404, headers });
      }
      let sent = 0;
      let failed = 0;
      let lastErr = '';
      const fcmUrl = `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`;
      await Promise.all(ownerTokens.map(async ({ name, token, device }) => {
        const resp = await fetch(fcmUrl, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: buildFcmMessage({
              token,
              device,
              title: 'Ada pesanan masuk',
              body: 'Tes berhasil! Nanti notif seperti ini muncul saat customer menekan Saya sudah mengirim.',
              orderCode: 'TEST',
              type: 'test',
              ttl: 300
            })
          })
        });
        if (resp.ok) sent++;
        else {
          failed++;
          lastErr = await resp.text().catch(() => '');
          if (lastErr.includes('UNREGISTERED') || lastErr.includes('NOT_FOUND')) {
            await deleteFirestoreDocByName(accessToken, name);
          }
        }
      }));
      return new Response(JSON.stringify({ ok: sent > 0, sent, failed, error: sent > 0 ? '' : lastErr.slice(0, 180) }), { status: sent > 0 ? 200 : 500, headers });
    }

    const orderCode = String(body.orderCode || '').trim().toUpperCase();
    const isRevision = body.type === 'revision' || Boolean(body.isRevision);
    const revNum = 1;

    if (!/^DBL-[0-9]{6}-[A-Z0-9]{4,6}$/.test(orderCode)) {
      return new Response(JSON.stringify({ ok: false, error: 'Kode pesanan tidak valid.' }), { status: 400, headers });
    }

    // Cegah spam notifikasi berulang untuk orderCode yang sama dalam 60 detik
    const nowMs = Date.now();
    if (_recentNotifies.size > 200) {
      for (const [k, exp] of _recentNotifies) {
        if (exp <= nowMs) _recentNotifies.delete(k);
      }
    }
    const dedupKey = `${orderCode}:${isRevision ? 'rev' : 'new'}:${revNum}`;
    const prevExp = _recentNotifies.get(dedupKey) || 0;
    if (prevExp > nowMs) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: 'cooldown' }), { status: 200, headers });
    }
    _recentNotifies.set(dedupKey, nowMs + NOTIFY_COOLDOWN_MS);

    // Verifikasi langsung ke Firestore agar endpoint ini tidak bisa disalahgunakan untuk spam
    const verifyPath = isRevision
      ? `order_revisions/${orderCode}-R${revNum}`
      : `orders/${orderCode}`;
    let verifiedDoc = await fetchDocFromFirestore(accessToken, verifyPath);
    if (!verifiedDoc || !verifiedDoc.fields) {
      await new Promise((r) => setTimeout(r, 400));
      verifiedDoc = await fetchDocFromFirestore(accessToken, verifyPath);
    }
    if (!verifiedDoc || !verifiedDoc.fields) {
      await new Promise((r) => setTimeout(r, 900));
      verifiedDoc = await fetchDocFromFirestore(accessToken, verifyPath);
    }
    if (!verifiedDoc || !verifiedDoc.fields) {
      return new Response(JSON.stringify({ ok: false, error: 'Pesanan tidak ditemukan di Firestore.' }), { status: 404, headers });
    }
    const status = extractFirestoreString(verifiedDoc.fields.status);
    if (status !== 'pending') {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: `status=${status}` }), { status: 200, headers });
    }

    const total = extractFirestoreNumber(verifiedDoc.fields.total);
    const orderTypeRaw = extractFirestoreString(verifiedDoc.fields.orderType);
    const orderType = orderTypeRaw === 'Ambil di Depot' ? 'Ambil di Depot' : 'Antar';
    const fsItems = (verifiedDoc.fields.items && verifiedDoc.fields.items.arrayValue && verifiedDoc.fields.items.arrayValue.values) || [];
    const items = fsItems.map((entry) => {
      const mf = (entry.mapValue && entry.mapValue.fields) || {};
      return {
        qty: extractFirestoreNumber(mf.qty) || 1,
        name: extractFirestoreString(mf.name) || 'Menu'
      };
    });
    const itemsText = summarizeItems(items);

    const title = isRevision
      ? 'Ada pesanan masuk (Revisi)'
      : 'Ada pesanan masuk';
    const messageBody = isRevision
      ? `Kode ${orderCode} • Ada perubahan pesanan.`
      : `Kode ${orderCode} • Ketuk untuk membuka Panel Pemilik.`;

    const ownerTokens = await listActiveOwnerTokens(accessToken);
    if (!ownerTokens.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0, reason: 'no_active_tokens' }), { status: 200, headers });
    }

    let sent = 0;
    let failed = 0;
    const fcmUrl = `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`;

    await Promise.allSettled(
      ownerTokens.map(async ({ name, token, device }) => {
        try {
          const resp = await fetchWithTimeout(fcmUrl, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              message: buildFcmMessage({
                token,
                device,
                title,
                body: messageBody,
                orderCode,
                type: isRevision ? 'revision' : 'new_order',
                ttl: 86400
              })
            })
          }, 8000);
          if (resp.ok) {
            sent++;
          } else {
            failed++;
            const errText = await resp.text().catch(() => '');
            if (resp.status === 401) {
              _cachedAccessToken = '';
              _cachedAccessTokenExp = 0;
            }
            if (errText.includes('UNREGISTERED') || errText.includes('NOT_FOUND')) {
              await deleteFirestoreDocByName(accessToken, name);
            }
          }
        } catch (_) {
          failed++;
        }
      })
    );

    return new Response(JSON.stringify({ ok: true, sent, failed }), { status: 200, headers });
  } catch (_) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Terjadi kesalahan internal saat mengirim notifikasi.' }),
      { status: 500, headers }
    );
  }
}
