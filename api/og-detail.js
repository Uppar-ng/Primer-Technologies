// Vercel Edge Function — server-renders OG tags for product detail pages.
// Bots (Facebook, WhatsApp, Telegram, Twitter, LinkedIn) don't execute JS,
// so we fetch the product server-side and inject the correct meta tags into
// the HTML response. Real users get the untouched page.

export const config = { runtime: 'edge' };

const SUPPLIER_API = 'https://script.google.com/macros/s/AKfycbwgJ2gyI893liW8GyjziKDYaOXgO_Lv6trq1XK9gqdyN9ZzXzmZO3DrwranJ_y6CQWz/exec';

const BOT_RE = /facebookexternalhit|Facebot|Twitterbot|WhatsApp|TelegramBot|LinkedInBot|Slackbot|Discordbot|Pinterest|Googlebot|bingbot|Skype|Yahoo|DuckDuckBot/i;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fixDriveUrl(url) {
  if (!url) return url;
  const s = String(url);
  const uc = s.match(/drive\.google\.com\/uc\?.*?id=([A-Za-z0-9_-]+)/);
  if (uc) return `https://lh3.googleusercontent.com/d/${uc[1]}=w1600`;
  const file = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
  if (file) return `https://lh3.googleusercontent.com/d/${file[1]}=w1600`;
  const thumb = s.match(/drive\.google\.com\/thumbnail\?.*?id=([A-Za-z0-9_-]+)/);
  if (thumb) return `https://lh3.googleusercontent.com/d/${thumb[1]}=w1600`;
  return s;
}

function getPrice(p) {
  if (!p) return 0;
  if (p.retail && p.retail.enabled && p.retail.price) return Number(p.retail.price) || 0;
  if (p.wholesale && p.wholesale.enabled && Array.isArray(p.wholesale.tiers) && p.wholesale.tiers.length) {
    const nums = p.wholesale.tiers.map(t => Number(t.price) || 0).filter(n => n > 0);
    if (nums.length) return Math.min(...nums);
  }
  return Number(p.price) || 0;
}

export default async function handler(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  const ua = request.headers.get('user-agent') || '';
  const isBot = BOT_RE.test(ua);
  const origin = url.origin;

  // Fetch the raw HTML — from /detail-raw.html (in /public), which Vercel
  // serves statically without applying any rewrite. This avoids the loop.
  let html = '';
  try {
    const res = await fetch(`${origin}/detail-raw.html${url.search}`);
    html = await res.text();
  } catch (e) {
    return new Response('Not found', { status: 404 });
  }

  // Real user — pass through unchanged
  if (!isBot || !id) {
    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8' }
    });
  }

  // Bot — fetch the product to build real OG tags
  let product = null;
  try {
    const body = new URLSearchParams({ action: 'public_list_products' });
    const apiRes = await fetch(SUPPLIER_API, { method: 'POST', body });
    const data = await apiRes.json();
    if (data.result === 'success' && Array.isArray(data.products)) {
      product = data.products.find(p => String(p.id) === String(id)) || null;
    }
  } catch (e) {}

  if (!product) {
    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8' }
    });
  }

  // Build OG tag values from the product
  const title = `${product.title || 'Product'} – Zaure`;
  const price = getPrice(product);
  const priceText = price >= 1e6 ? `₦${(price/1e6).toFixed(1)}M` : (price ? `₦${price.toLocaleString()}` : '');
  const desc = [priceText, product.location, product.category].filter(Boolean).join(' · ')
    || 'View product details on Zaure.';

  let image = 'https://zauretech.xyz/assets/logo-icon.svg';
  const imgs = Array.isArray(product.images)
    ? product.images
    : (product.images ? String(product.images).split(',').map(s => s.trim()).filter(Boolean) : []);
  if (imgs[0]) image = fixDriveUrl(imgs[0]);

  // Strip any existing generic OG / Twitter tags from detail-raw.html
  html = html.replace(/<meta[^>]+(?:property|name)="(?:og:|twitter:)[^"]*"[^>]*>\s*/gi, '');

  // Inject our product-specific OG block right before </head>
  const ogBlock = `
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Zaure">
    <meta property="og:url" content="${esc(url.href)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:image" content="${esc(image)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(product.title || 'Product')}">
    <meta property="og:locale" content="en_NG">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@zauretech">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(desc)}">
    <meta name="twitter:image" content="${esc(image)}">
  `;

  html = html.replace(/<\/head>/i, ogBlock + '</head>');

  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8' }
  });
}