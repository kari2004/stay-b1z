import type { HotelConfig } from '../shared/types.ts'

function escapeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Generates a zero-dependency, self-hosted guest.html file reading ?r= from the URL.
 */
export function buildStandaloneGuestHtml(config: HotelConfig): string {
  const safeTitle = escapeHtml(config.hotelName || 'Hotel Concierge')
  const embeddedConfig = escapeJsonForScript({
    hotelName: config.hotelName,
    brandColor: config.brandColor,
    logoDataUrl: config.logoDataUrl,
    wifiName: config.wifiName,
    wifiPassword: config.wifiPassword,
    whatsapp: config.whatsapp,
    breakfastHours: config.breakfastHours,
    checkoutHours: config.checkoutHours,
    googleReviewUrl: config.googleReviewUrl,
    buttons: config.buttons,
  })

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${safeTitle} — Guest Concierge</title>
  <style>
    :root { --brand: ${escapeHtml(config.brandColor || '#1E3A34')}; --bg: #F6F3EE; --card: #FFFFFF; --ink: #1A1816; --muted: #686158; --line: #DFD7CC; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 20px 16px 40px; }
    .shell { max-width: 440px; margin: 0 auto; }
    .hero { background: var(--card); border: 1px solid var(--line); border-radius: 22px; overflow: hidden; box-shadow: 0 12px 32px rgba(26,24,22,0.06); }
    .bar { height: 8px; background: var(--brand); }
    .hero-body { padding: 24px 20px 20px; text-align: center; }
    .logo { max-height: 56px; max-width: 160px; object-fit: contain; margin: 0 auto 12px; display: block; }
    h1 { font-family: Georgia, "Times New Roman", serif; font-size: 28px; line-height: 1.15; margin: 0; font-weight: 600; }
    .badge { display: inline-block; margin-top: 12px; padding: 6px 14px; border-radius: 999px; background: var(--brand); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
    .wifi { margin-top: 20px; padding: 14px; border-radius: 14px; background: var(--bg); border: 1px solid var(--line); text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .label { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
    .val { font-size: 14px; font-weight: 600; margin-top: 2px; word-break: break-all; }
    .copy-btn { border: 0; border-radius: 10px; background: var(--brand); color: #fff; padding: 9px 12px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
    .hours { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
    .hour-box { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; text-align: left; background: #FAF8F5; }
    .section-title { margin: 22px 4px 10px; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
    .actions { display: grid; gap: 10px; }
    .action-btn { display: flex; align-items: center; justify-content: space-between; text-decoration: none; color: var(--ink); background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 15px 16px; font-weight: 600; font-size: 15px; }
    .review { display: block; margin-top: 18px; text-align: center; text-decoration: none; padding: 14px 16px; border-radius: 14px; background: var(--brand); color: #fff; font-weight: 600; font-size: 14px; }
    .foot { text-align: center; margin-top: 22px; font-size: 11px; color: var(--muted); }
  </style>
</head>
<body>
  <main class="shell" id="app"></main>
  <script id="hotel-data" type="application/json">${embeddedConfig}</script>
  <script>
    (function () {
      var cfg = JSON.parse(document.getElementById('hotel-data').textContent);
      var params = new URLSearchParams(window.location.search);
      var room = (params.get('r') || '').trim() || 'Guest';
      var roomBadge = /^(room|suite|villa|cabin|apt|apartment|penthouse|loft)\\b/i.test(room) ? room : (room === 'Guest' ? 'Welcome' : 'Room ' + room);
      var digits = String(cfg.whatsapp || '').replace(/\\D/g, '');
      var app = document.getElementById('app');

      function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
      }

      var hero = el('section', 'hero');
      hero.appendChild(el('div', 'bar'));
      var body = el('div', 'hero-body');
      if (cfg.logoDataUrl) {
        var img = el('img', 'logo');
        img.src = cfg.logoDataUrl;
        img.alt = cfg.hotelName || 'Hotel logo';
        body.appendChild(img);
      }
      body.appendChild(el('h1', '', cfg.hotelName || 'Hotel Concierge'));
      body.appendChild(el('div', 'badge', roomBadge));

      if (cfg.wifiName || cfg.wifiPassword) {
        var wifi = el('div', 'wifi');
        var info = el('div');
        info.appendChild(el('div', 'label', 'Wi-Fi · ' + (cfg.wifiName || 'Guest Network')));
        info.appendChild(el('div', 'val', cfg.wifiPassword || 'No password required'));
        wifi.appendChild(info);
        if (cfg.wifiPassword) {
          var copy = el('button', 'copy-btn', 'Copy Password');
          copy.type = 'button';
          copy.onclick = function () {
            navigator.clipboard.writeText(cfg.wifiPassword).then(function () {
              copy.textContent = 'Copied!';
              setTimeout(function () { copy.textContent = 'Copy Password'; }, 1800);
            });
          };
          wifi.appendChild(copy);
        }
        body.appendChild(wifi);
      }

      if (cfg.breakfastHours || cfg.checkoutHours) {
        var hours = el('div', 'hours');
        if (cfg.breakfastHours) {
          var bf = el('div', 'hour-box');
          bf.appendChild(el('div', 'label', 'Breakfast'));
          bf.appendChild(el('div', 'val', cfg.breakfastHours));
          hours.appendChild(bf);
        }
        if (cfg.checkoutHours) {
          var co = el('div', 'hour-box');
          co.appendChild(el('div', 'label', 'Checkout'));
          co.appendChild(el('div', 'val', cfg.checkoutHours));
          hours.appendChild(co);
        }
        body.appendChild(hours);
      }

      hero.appendChild(body);
      app.appendChild(hero);

      if (Array.isArray(cfg.buttons) && cfg.buttons.length > 0 && digits) {
        app.appendChild(el('div', 'section-title', 'Quick Requests'));
        var actions = el('div', 'actions');
        cfg.buttons.forEach(function (btn) {
          if (!btn || !btn.label) return;
          var a = el('a', 'action-btn');
          a.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent('[Room ' + room + '] Request: ' + btn.label);
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.appendChild(el('span', '', btn.label));
          a.appendChild(el('span', '', '→'));
          actions.appendChild(a);
        });
        app.appendChild(actions);
      }

      if (cfg.googleReviewUrl) {
        var review = el('a', 'review', 'Loved your stay? Leave a Google Review');
        review.href = cfg.googleReviewUrl;
        review.target = '_blank';
        review.rel = 'noopener noreferrer';
        app.appendChild(review);
      }

      app.appendChild(el('div', 'foot', 'Concierge powered by stay.b1z.app'));
    })();
  </script>
</body>
</html>
`
}
