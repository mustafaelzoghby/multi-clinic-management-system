const BACKEND_URL = (process.env.BACKEND_URL || 'https://multi-clinic-management-system.onrender.com').replace(/\/+$/, '');
const ALLOWED_ORIGIN = process.env.BACKEND_ALLOWED_ORIGIN || 'https://multi-clinic-management-system.vercel.app';
const HOP_BY_HOP = new Set(['host', 'origin', 'referer', 'connection', 'content-length', 'accept-encoding']);

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function normalizeBranchContacts(payload) {
  if (!payload || !Array.isArray(payload.branches)) return payload;
  payload.branches = payload.branches.map((branch) => ({
    ...branch,
    phone: branch.phone === '+20 1020369174' ? '01063636663 · +20 109 342 1310' : branch.phone,
    email: branch.email === 'main@clinic.com' ? 'mustafaelzoghby7@gmail.com' : branch.email,
  }));
  return payload;
}

function normalizeSettingsContacts(payload) {
  if (!payload || !payload.settings || !Array.isArray(payload.settings.paymentMethods)) return payload;
  payload.settings.paymentMethods = payload.settings.paymentMethods.map((method) => ({
    ...method,
    handle: method.handle === '01020369174' ? '01063636663' : method.handle,
  }));
  return payload;
}

export default async function handler(req, res) {
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const proxyPath = (parsed.searchParams.get('__proxy_path') || '').replace(/^\/+/, '');
    parsed.searchParams.delete('__proxy_path');
    const qs = parsed.searchParams.toString();
    const apiPath = `/api/${proxyPath}`;
    const targetUrl = `${BACKEND_URL}${apiPath}${qs ? `?${qs}` : ''}`;

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value == null) continue;
      if (HOP_BY_HOP.has(key.toLowerCase())) continue;
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
    headers.set('origin', ALLOWED_ORIGIN);

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const body = hasBody ? await readRawBody(req) : undefined;

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody && body.length > 0 ? body : undefined,
    });

    const contentType = upstream.headers.get('content-type') || '';
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    res.status(upstream.status);

    if (apiPath === '/api/branch/list' && contentType.includes('application/json')) {
      const data = await upstream.json();
      return res.json(normalizeBranchContacts(data));
    }

    if (apiPath === '/api/settings/public' && contentType.includes('application/json')) {
      const data = await upstream.json();
      return res.json(normalizeSettingsContacts(data));
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    return res.send(buffer);
  } catch (error) {
    console.error('API proxy error:', error);
    return res.status(502).json({ success: false, message: 'Backend service unavailable' });
  }
}
