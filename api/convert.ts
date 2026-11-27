type Result = { originalUrl: string; success: boolean; affiliateUrl: string | null; error: string | null };

function json(res: any, status: number, body: unknown) {
  return res.status(status).setHeader('Cache-Control', 'no-store').json(body);
}
function validateUrl(value: unknown): { url?: string; error?: string } {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000) return { error: 'Enter a valid URL (maximum 2,000 characters).' };
  let parsed: URL;
  try { parsed = new URL(value.trim()); } catch { return { error: 'This URL is not valid.' }; }
  if (!['http:', 'https:'].includes(parsed.protocol)) return { error: 'Only HTTP and HTTPS links are accepted.' };
  if (parsed.username || parsed.password) return { error: 'Links containing embedded credentials are not accepted.' };
  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.') || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return { error: 'Please paste a public shopping website URL.' };
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) return { error: 'Private network URLs are not accepted.' };
  if (parsed.port && !['80', '443'].includes(parsed.port)) return { error: 'Custom-port URLs are not accepted.' };
  return { url: parsed.href };
}
function findLink(value: any, depth = 0): string | null {
  if (depth > 6 || value == null) return null;
  if (typeof value === 'string') {
    try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) ? u.href : null; } catch { return null; }
  }
  if (Array.isArray(value)) { for (const item of value) { const found = findLink(item, depth + 1); if (found) return found; } return null; }
  if (typeof value === 'object') {
    const keys = ['affiliate_url','affiliateUrl','profit_link','profitLink','ekaro_link','ekaroLink','converted_url','convertedUrl','short_url','shortUrl','deal_url','dealUrl','url','link'];
    for (const key of keys) if (key in value) { const found = findLink(value[key], depth + 1); if (found) return found; }
    for (const [key, item] of Object.entries(value)) if (!keys.includes(key)) { const found = findLink(item, depth + 1); if (found) return found; }
  }
  return null;
}
async function convertOne(originalUrl: string, token: string): Promise<Result> {
  try {
    const response = await fetch('https://ekaro-api.affiliaters.in/api/converter/public', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ deal: originalUrl, convert_option: 'convert_only' }),
      signal: AbortSignal.timeout(15000),
    });
    const raw = await response.text();
    let payload: any;
    try { payload = JSON.parse(raw); } catch { payload = { response: raw.slice(0, 1000) }; }
    if (!response.ok) return { originalUrl, success: false, affiliateUrl: null, error: `EarnKaro could not convert this link (HTTP ${response.status}). Check retailer support or try another link.` };
    const candidate = findLink(payload);
    if (!candidate || candidate === originalUrl) return { originalUrl, success: false, affiliateUrl: null, error: 'EarnKaro did not return a converted Profit Link for this URL.' };
    return { originalUrl, success: true, affiliateUrl: candidate, error: null };
  } catch (error) {
    const timeout = error instanceof Error && error.name === 'TimeoutError';
    return { originalUrl, success: false, affiliateUrl: null, error: timeout ? 'EarnKaro took too long. Please retry this link.' : 'Could not reach EarnKaro. Please try again.' };
  }
}
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  const token = process.env.EARNKARO_API_TOKEN;
  if (!token) return json(res, 503, { error: 'EarnKaro is not configured yet. Add EARNKARO_API_TOKEN in Vercel Environment Variables, then redeploy.' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawUrls = Array.isArray(body.urls) ? body.urls : (typeof body.deal === 'string' ? [body.deal] : []);
  if (!rawUrls.length) return json(res, 400, { error: 'Paste at least one shopping URL.' });
  if (rawUrls.length > 10) return json(res, 400, { error: 'You can convert up to 10 URLs per batch.' });
  const prepared = rawUrls.map(validateUrl);
  const unique = [...new Set(prepared.map((p: any) => p.url).filter(Boolean))] as string[];
  if (!unique.length) {
    const results = prepared.map((p: any, i: number) => ({ originalUrl: typeof rawUrls[i] === 'string' ? rawUrls[i] : '', success: false, affiliateUrl: null, error: p.error || 'Invalid URL.' }));
    return json(res, 200, { success: false, total: results.length, converted: 0, failed: results.length, results });
  }
  const converted = new Map<string, Result>();
  let cursor = 0;
  const workers = Array.from({ length: Math.min(3, unique.length) }, async () => {
    while (cursor < unique.length) {
      const index = cursor++;
      const url = unique[index];
      converted.set(url, await convertOne(url, token));
    }
  });
  await Promise.all(workers);
  const results = prepared.map((p: any, i: number) => {
    const original = typeof rawUrls[i] === 'string' ? rawUrls[i] : '';
    if (!p.url) return { originalUrl: original, success: false, affiliateUrl: null, error: p.error || 'Invalid URL.' };
    return converted.get(p.url) || { originalUrl: original, success: false, affiliateUrl: null, error: 'Conversion failed.' };
  });
  const count = results.filter((r) => r.success).length;
  return json(res, 200, { success: count > 0, total: results.length, converted: count, failed: results.length - count, results, disclosure: 'Affiliate links may earn the site owner a commission on qualifying purchases. Your purchase price is not increased by this conversion.' });
}
