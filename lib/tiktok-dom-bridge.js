// Bidirectional TikTok LIVE Manager / Seller Center LIVE Console DOM Bridge & Keyword Auto-Reply Engine

const LIVE_MANAGER_OBSERVER_V3_SCRIPT = `
  (function() {
    try {
      var out = { managerLinked: true, newChats: [], shopProducts: [] };
      var host = location.hostname || '';
      if (/login|passport/i.test(location.pathname || '')) {
        out.statusText = 'Sign in to TikTok LIVE Manager window...';
        return out;
      }
      out.statusText = host.indexOf('seller') !== -1 ? 'TikTok Shop Console Linked' : 'TikTok LIVE Manager Linked';

      var parseCompactInt = function(raw) {
        var s = String(raw || '').replace(/,/g, '').trim();
        var m = s.match(/^([0-9]+(?:\\.[0-9]+)?)\\s*([kKmM])?$/);
        if (!m) return null;
        var n = parseFloat(m[1]);
        if (!isFinite(n)) return null;
        var suf = (m[2] || '').toLowerCase();
        if (suf === 'k') n *= 1000;
        if (suf === 'm') n *= 1000000;
        return Math.round(n);
      };

      var allLeaf = Array.from(document.querySelectorAll('div, span, p, dt, th, label'));
      for (var i = 0; i < allLeaf.length && i < 1800; i++) {
        var el = allLeaf[i];
        if (el.children.length > 1) continue;
        var t = (el.textContent || '').trim();
        if (!t || t.length > 36) continue;

        if (/^(LIVE orders|Paid orders|Created orders|Orders|Items sold|Units sold)$/i.test(t)) {
          var sib = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
          var parsedOrd = parseCompactInt(sib ? sib.textContent : '');
          if (parsedOrd !== null) out.ordersTotal = parsedOrd;
        } else if (/^(Current viewers|Concurrent viewers|Viewers)$/i.test(t)) {
          var sibV = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
          var parsedV = parseCompactInt(sibV ? sibV.textContent : '');
          if (parsedV !== null) out.viewers = parsedV;
        } else if (/^(Buyers|Customers)$/i.test(t)) {
          var sibB = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
          var parsedB = parseCompactInt(sibB ? sibB.textContent : '');
          if (parsedB !== null) out.buyersTotal = parsedB;
        } else if (/^(GMV|LIVE GMV|Direct GMV)$/i.test(t)) {
          var sibG = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
          var gTxt = sibG ? (sibG.textContent || '').trim() : '';
          if (/^\\$[0-9,.]+/.test(gTxt)) out.gmvText = gTxt.split(/\\s+/)[0];
        }
      }

      // Scrape Shopping Bag Product Rows (#01 .. #N, Title, Price, Stock, Sold, Pinned & Flash State)
      var candidateRows = Array.from(document.querySelectorAll(
        '[data-shop-sku-row], [data-e2e*="product-item"], [class*="ProductItem"], [class*="product-item"], [class*="goods-item"], tr[class*="table-row"]'
      ));
      var seenTitles = {};
      for (var r = 0; r < candidateRows.length && out.shopProducts.length < 40; r++) {
        var row = candidateRows[r];
        var lines = (row.innerText || '').split(/\\r?\\n/).map(function(s){ return s.trim(); }).filter(Boolean);
        if (lines.length < 2) continue;
        var priceM = (row.innerText || '').match(/\\$[0-9]+(?:\\.[0-9]{2})?/);
        if (!priceM) continue;
        var titleCand = lines.find(function(s) {
          return s.length >= 6 && !/^(Pin|Unpin|Pinned|Pinning|Promoting|Flash|Deal|Sale|Stock|Sold|Edit|Remove|\\$|[0-9]+)$/i.test(s);
        }) || '';
        if (!titleCand || seenTitles[titleCand]) continue;
        seenTitles[titleCand] = true;

        var idxCand = lines.find(function(s){ return /^#?[0-9]{1,3}$/.test(s); });
        var idxStr = idxCand ? idxCand.replace('#', '') : String(out.shopProducts.length + 1);
        var isPinned = /\\b(Unpin|Pinned|Pinning|CurrentPinned)\\b/i.test(row.innerText || '') || row.getAttribute('data-pinned') === 'true';
        var hasFlash = /\\b(Flash\\s*Sale|Flash\\s*Deal|End\\s*Flash)\\b/i.test(row.innerText || '');
        var stockM = (row.innerText || '').match(/Stock\\s*:?\\s*([0-9,]+)/i);
        var soldM = (row.innerText || '').match(/(?:Sold|Orders)\\s*:?\\s*([0-9,]+)/i);

        var prodObj = {
          index: idxStr,
          title: titleCand.slice(0, 72),
          price: priceM[0],
          stock: stockM ? parseInt(stockM[1].replace(/,/g, ''), 10) : null,
          sold: soldM ? parseInt(soldM[1].replace(/,/g, ''), 10) : null,
          isPinned: Boolean(isPinned),
          hasFlash: Boolean(hasFlash)
        };
        out.shopProducts.push(prodObj);
        if (isPinned && !out.pinnedProduct) {
          out.pinnedProduct = { index: idxStr, title: prodObj.title, price: prodObj.price };
        }
      }
      if (out.shopProducts.length > 0) {
        out.bagProductCount = out.shopProducts.length;
      }

      // Fallback single pinned badge check if custom layout
      if (!out.pinnedProduct) {
        var pinBadges = allLeaf.filter(function(n) {
          return /^(Pinned|Pinning|Promoting|CurrentPinned)$/i.test((n.textContent || '').trim());
        });
        if (pinBadges.length > 0) {
          var card = pinBadges[0].closest('tr, li, [class*="product"], [class*="item"], [class*="card"]') || pinBadges[0].parentElement?.parentElement;
          if (card) {
            var cardText = (card.innerText || '').split(/\\r?\\n/).map(function(s){ return s.trim(); }).filter(Boolean);
            var priceLine = cardText.find(function(s){ return /^\\$[0-9]+(?:\\.[0-9]{2})?/.test(s); }) || '';
            var titleLine = cardText.find(function(s){
              return s.length >= 8 && !/^(Pinned|Pinning|Promoting|Unpin|Flash|Stock|Sold|\\$)/i.test(s);
            }) || '';
            var numLine = cardText.find(function(s){ return /^#?[0-9]{1,3}$/.test(s); }) || '';
            if (titleLine) {
              out.pinnedProduct = {
                title: titleLine.slice(0, 72),
                price: priceLine.match(/^\\$[0-9]+(?:\\.[0-9]{2})?/)?.[0] || '',
                index: numLine.replace('#', '')
              };
            }
          }
        }
      }

      // Active Flash Sale Countdown
      var bodyTxt = document.body ? (document.body.innerText || '') : '';
      var flashMatch = bodyTxt.match(/Flash\\s*(?:Sale|Deal|Price)[\\s\\S]{0,60}?\\b(?:(\\d{1,2}):)?(\\d{2}):(\\d{2})\\b/i);
      if (flashMatch) {
        var hh = parseInt(flashMatch[1] || '0', 10) || 0;
        var mm = parseInt(flashMatch[2] || '0', 10) || 0;
        var ss = parseInt(flashMatch[3] || '0', 10) || 0;
        var rem = hh * 3600 + mm * 60 + ss;
        if (rem > 0 && rem < 86400) out.flashRemainingSec = rem;
      }

      // Extract Recent Chat Rows
      window.__xlSeenDomChatIds = window.__xlSeenDomChatIds || [];
      var chatNodes = document.querySelectorAll('[data-e2e*="chat-message"], [class*="ChatMessage"], [class*="chat-item"], [class*="comment-item"]');
      for (var c = Math.max(0, chatNodes.length - 25); c < chatNodes.length; c++) {
        var cn = chatNodes[c];
        var rawLine = (cn.innerText || '').replace(/\\s+/g, ' ').trim();
        if (!rawLine || rawLine.length > 180) continue;
        if (window.__xlSeenDomChatIds.indexOf(rawLine) !== -1) continue;
        window.__xlSeenDomChatIds.push(rawLine);
        if (window.__xlSeenDomChatIds.length > 120) window.__xlSeenDomChatIds.shift();
        var parts = rawLine.split(':');
        var author = parts.length > 1 ? parts[0].trim().slice(0, 32) : 'viewer';
        var msg = parts.length > 1 ? parts.slice(1).join(':').trim() : rawLine;
        if (msg) out.newChats.push({ author: author, comment: msg });
      }

      // Detect RTMPS Server URL & Stream Key if Stream Setup Modal is Open
      var inputs = Array.from(document.querySelectorAll('input'));
      for (var k = 0; k < inputs.length; k++) {
        var val = (inputs[k].value || '').trim();
        if (/^rtmps?:\\/\\//i.test(val)) {
          out.detectedRtmpsUrl = val;
          if (inputs[k + 1] && (inputs[k + 1].value || '').trim().length >= 8) {
            out.detectedStreamKey = (inputs[k + 1].value || '').trim();
          }
        }
      }
      return out;
    } catch (err) {
      return null;
    }
  })();
`;

function buildShopBagDomActionScript({ action, index, title }) {
  const safeAct = String(action || 'pin').toLowerCase();
  const safeIdx = String(index || '').replace('#', '').trim();
  const safeTitle = String(title || '').trim().toLowerCase();
  return `
    (function() {
      var act = ${JSON.stringify(safeAct)};
      var targetIdx = ${JSON.stringify(safeIdx)};
      var targetTitle = ${JSON.stringify(safeTitle)};
      var rows = Array.from(document.querySelectorAll(
        '[data-shop-sku-row], [data-e2e*="product-item"], [class*="ProductItem"], [class*="product-item"], [class*="goods-item"], tr[class*="table-row"]'
      ));
      var matched = rows.find(function(r) {
        var txt = (r.innerText || '').toLowerCase();
        if (targetTitle && txt.indexOf(targetTitle.slice(0, 18)) !== -1) return true;
        if (targetIdx && r.getAttribute('data-sku-index') === targetIdx) return true;
        return false;
      }) || rows[Math.max(0, (parseInt(targetIdx, 10) || 1) - 1)];

      if (!matched) {
        return { ok: false, relayed: false, note: 'Updated in Studio • Open Shop Bag in LIVE Manager to sync TikTok pin' };
      }

      var btns = Array.from(matched.querySelectorAll('button, [role="button"], a'));
      var wantPattern = act === 'unpin'
        ? /^(unpin|pinned)$/i
        : act === 'flash'
        ? /flash/i
        : /^(pin|promote|highlight)$/i;

      var targetBtn = btns.find(function(b) {
        return wantPattern.test((b.textContent || '').trim()) || wantPattern.test(b.getAttribute('aria-label') || '');
      });
      if (targetBtn) {
        targetBtn.click();
        return { ok: true, relayed: true, note: 'Synced ' + act.toUpperCase() + ' to TikTok LIVE Manager' };
      }
      return { ok: true, relayed: false, note: 'Updated in Studio' };
    })();
  `;
}

const DEFAULT_AUTO_REPLY_RULES = [
  {
    id: 'shipping',
    enabled: true,
    pattern: '\\b(ship|ships|shipping|delivery|how\\s+long|arrive)\\b',
    reply: 'All orders ship within 24 hours directly from our US warehouse!'
  },
  {
    id: 'sizing',
    enabled: true,
    pattern: '\\b(cupholder|cup\\s*holder|fit|fits|size|ounces|oz)\\b',
    reply: 'Yes! Tapered base fits standard car cupholders cleanly.'
  },
  {
    id: 'bundle',
    enabled: false,
    pattern: '\\b(bundle|discount|coupon|code|deal)\\b',
    reply: 'Tap the orange Shop Bag below to grab the LIVE Flash Price & Free US Shipping!'
  }
];

function evaluateAutoReplyRules(chatItem, rules, lastFiredByRuleId, cooldownMs = 45000) {
  if (!chatItem || !chatItem.comment || chatItem.kind === 'host' || chatItem.kind === 'order' || chatItem.kind === 'gift' || chatItem.kind === 'join') {
    return null;
  }
  const msg = String(chatItem.comment || '').trim();
  if (!msg || msg.length < 3) return null;
  const now = Date.now();
  const activeRules = Array.isArray(rules) ? rules : DEFAULT_AUTO_REPLY_RULES;
  for (const rule of activeRules) {
    if (!rule || !rule.enabled || !rule.pattern || !rule.reply) continue;
    const prevTs = lastFiredByRuleId.get(rule.id) || 0;
    if (now - prevTs < cooldownMs) continue;
    try {
      const re = new RegExp(rule.pattern, 'i');
      if (re.test(msg)) {
        lastFiredByRuleId.set(rule.id, now);
        const tag = chatItem.uniqueId ? `@${String(chatItem.uniqueId).replace(/^@+/, '')} ` : '';
        return `${tag}${rule.reply}`.trim();
      }
    } catch (e) {}
  }
  return null;
}

module.exports = {
  LIVE_MANAGER_OBSERVER_V3_SCRIPT,
  buildShopBagDomActionScript,
  DEFAULT_AUTO_REPLY_RULES,
  evaluateAutoReplyRules
};
