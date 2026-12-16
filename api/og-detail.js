// Vercel Edge Function — server-renders OG tags for product detail pages.
// Bots (Facebook, WhatsApp, Telegram, Twitter) don't run JS, so we fetch the
// product server-side and inject the correct meta tags into the HTML response.

export const config = { runtime: 'edge' };

const SUPPLIER_API = 'https://script.google.com/macros/s/AKfycbwgJ2gyI893liW8GyjziKDYaOXgO_Lv6trq1XK9gqdyN9ZzXzmZO3DrwranJ_y6CQWz/exec';

const BOT_RE = /facebookexternalhit|Facebot|Twitterbot|WhatsApp|TelegramBot|LinkedInBot|Slackbot|Discordbot|Pinterest|Googlebot|bingbot/i;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export default async function handler(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  const ua = request.headers.get('user-agent') || '';
  const isBot = BOT_RE.test(ua);

  // Fetch the raw detail.html from our own deployment (or origin)
  const origin = url.origin;
  let html = '';
  try {
    const res = await fetch(`${origin}/detail.html${url.search}`);
    html = await res.text();
  } catch (e) {
    return new Response('Not found', { status: 404 });
  }

  if (!isBot || !id) {
    // Real user — just pass through the original HTML
    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8' }
    });
  }

  // Bot — fetch the product so we can build real OG tags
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

  // Build OG tags from the product
  const title = `${product.title || 'Product'} – Zaure`;
  const price = (() => {
    if (product.retail?.enabled && product.retail.price) return Number(product.retail.price);
    if (product.wholesale?.enabled && Array.isArray(product.wholesale.tiers) && product.wholesale.tiers.length) {
      return Math.min(...product.wholesale.tiers.map(t => Number(t.price) || 0).filter(n => n > 0));
    }
    return Number(product.price) || 0;
  })();
  const priceText = price >= 1e6 ? `₦${(price/1e6).toFixed(1)}M` : (price ? `₦${price.toLocaleString()}` : '');
  const desc = [priceText, product.location, product.category].filter(Boolean).join(' · ') || 'View product details on Zaure.';

  let image = 'https://zauretech.xyz/assets/logo-icon.svg';
  const imgs = Array.isArray(product.images) ? product.images : (product.images ? String(product.images).split(',') : []);
  if (imgs[0]) {
    image = String(imgs[0]).replace(/drive\.google\.com\/uc\?id=([A-Za-z0-9_-]+)/, 'https://lh3.googleusercontent.com/d/$1=w1600')
                           .replace(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/, 'https://lh3.googleusercontent.com/d/$1=w1600');
  }

  // Inject/replace the OG tags in the HTML <head>
  const ogBlock = `
<meta property="og:type" content="website">
<meta property="og:site_name" content="Zaure">
<meta property="og:url" content="${esc(url.href)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
`;
  // Remove any existing generic OG block from detail.html, then inject ours before </head>
  html = html.replace(/<meta[^>]+(?:property|name)="(?:og:|twitter:)[^"]*"[^>]*>/gi, '');
  html = html.replace(/<\/head>/i, ogBlock + '</head>');

  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8' }
  });
}