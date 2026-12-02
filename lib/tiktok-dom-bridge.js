// Bidirectional TikTok LIVE Manager / Seller Center LIVE Console DOM Bridge & Keyword Auto-Reply Engine
const { sanitizeLiveOverlayText } = require('./live-compliance-guard');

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

      var parsePercentVal = function(raw) {
        var s = String(raw || '').replace(/,/g, '').trim();
        var m = s.match(/([0-9]+(?:\\.[0-9]+)?)\\s*%/);
        if (!m) return null;
        var v = parseFloat(m[1]);
        return (isFinite(v) && v >= 0 && v <= 100) ? Number(v.toFixed(2)) : null;
      };

      var parseDurationSec = function(raw) {
        var s = String(raw || '').trim();
        if (!s) return null;
        var colon = s.match(/^(?:(\\d{1,2}):)?(\\d{1,2}):(\\d{2})$/);
        if (colon) {
          return (parseInt(colon[1] || '0', 10) * 3600) + (parseInt(colon[2], 10) * 60) + parseInt(colon[3], 10);
        }
        var hm = s.match(/(?:(\\d+)\\s*m(?:in)?s?)?\\s*(?:(\\d+(?:\\.\\d+)?)\\s*s(?:ec)?s?)?/i);
        if (hm && (hm[1] || hm[2])) {
          return Math.round((parseFloat(hm[1] || '0') * 60) + parseFloat(hm[2] || '0'));
        }
        return null;
      };

      var allLeaf = Array.from(document.querySelectorAll('div, span, p, dt, th, label'));
      for (var i = 0; i < allLeaf.length && i < 2200; i++) {
        var el = allLeaf[i];
        if (el.children.length > 1) continue;
        var t = (el.textContent || '').trim();
        if (!t || t.length > 44) continue;
        var sib = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
        var sibTxt = sib ? (sib.textContent || '').trim() : '';

        if (/^(LIVE orders|Paid orders|Created orders|Orders|Items sold|Units sold)$/i.test(t)) {
          var parsedOrd = parseCompactInt(sibTxt);
          if (parsedOrd !== null) out.ordersTotal = parsedOrd;
        } else if (/^(Current viewers|Concurrent viewers|Viewers)$/i.test(t)) {
          var parsedV = parseCompactInt(sibTxt);
          if (parsedV !== null) out.viewers = parsedV;
        } else if (/^(Buyers|Customers)$/i.test(t)) {
          var parsedB = parseCompactInt(sibTxt);
          if (parsedB !== null) out.buyersTotal = parsedB;
        } else if (/^(GMV|LIVE GMV|Direct GMV)$/i.test(t)) {
          if (/^\\$[0-9,.]+/.test(sibTxt)) out.gmvText = sibTxt.split(/\\s+/)[0];
        } else if (/^(GPM|GMV per 1,000 views|GMV per thousand)$/i.test(t)) {
          if (/^\\$[0-9,.]+/.test(sibTxt)) out.gpmText = sibTxt.split(/\\s+/)[0];
        } else if (/^(Product CTR|Product click-through rate|Click-through rate|CTR)$/i.test(t)) {
          var ctr = parsePercentVal(sibTxt);
          if (ctr !== null) out.productCtrPct = ctr;
        } else if (/^(CTOR|Click-to-order rate|Order conversion rate|Conversion rate)$/i.test(t)) {
          var ctor = parsePercentVal(sibTxt);
          if (ctor !== null) out.ctorPct = ctor;
        } else if (/^(Avg\\.? watch duration|Average watch duration|Avg\\.? watch time|Watch duration)$/i.test(t)) {
          var wSec = parseDurationSec(sibTxt);
          if (wSec !== null && wSec > 0) out.avgWatchSec = wSec;
        } else if (/^(Shares|LIVE shares)$/i.test(t)) {
          var sh = parseCompactInt(sibTxt);
          if (sh !== null) out.shares = sh;
        } else if (/^(New followers|Followers gained|LIVE followers)$/i.test(t)) {
          var fl = parseCompactInt(sibTxt);
          if (fl !== null) out.follows = fl;
        } else if (/^(Likes|LIVE likes)$/i.test(t)) {
          var lk = parseCompactInt(sibTxt);
          if (lk !== null) out.likes = lk;
        }
      }

      // Scrape Shopping Bag Product Rows (#01 .. #N, Title, Price, Stock, Sold, Pinned & Flash State)
      var candidateRows = Array.from(document.querySelectorAll(
        '[data-shop-sku-row], [data-e2e*="product-item"], [class*="ProductItem"], [class*="product-item"], [class*="goods-item"], tr[class*="table-row"]'
      ));
      var seenTitles = {};
      for (var r = 0; r < candidateRows.length && out.shopProducts.length < 60; r++) {
        var row = candidateRows[r];
        var lines = (row.innerText || '').split(/\\r?\\n/).map(function(s){ return s.trim(); }).filter(Boolean);
        if (lines.length < 2) continue;
        var priceM = (row.innerText || '').match(/\\$[0-9]+(?:\\.[0-9]{2})?/);
        if (!priceM) continue;
        var titleCand = lines.find(function(s) {
          return s.length >= 6 && !/^(Pin|Unpin|Re-pin|Repin|Pinned|Pinning|Promoting|Flash|Deal|Sale|Stock|Sold|Edit|Remove|\\$|[0-9]+)$/i.test(s);
        }) || '';
        if (!titleCand || seenTitles[titleCand]) continue;
        seenTitles[titleCand] = true;

        var idxCand = lines.find(function(s){ return /^#?[0-9]{1,3}$/.test(s); });
        var idxStr = idxCand ? idxCand.replace('#', '') : String(out.shopProducts.length + 1);
        var isPinned = /\\b(Unpin|Pinned|Pinning|CurrentPinned)\\b/i.test(row.innerText || '') || row.getAttribute('data-pinned') === 'true';
        var hasFlash = /\\b(Flash\\s*Sale|Flash\\s*Deal|End\\s*Flash)\\b/i.test(row.innerText || '');
        var stockM = (row.innerText || '').match(/(?:Stock|Inventory|Left)\\s*:?\\s*([0-9,]+)/i);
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

      // Active Native TikTok Shop Auction Widget Detection (Highest Bid, Bidder Count, Leading Bidder)
      var aucMatch = bodyTxt.match(/(?:Current\\s*bid|Highest\\s*bid|Winning\\s*bid|Top\\s*bid)[\\s\\S]{0,48}?\\$([0-9,]+(?:\\.[0-9]{2})?)/i);
      if (aucMatch) {
        var parsedBid = parseFloat(aucMatch[1].replace(/,/g, ''));
        if (isFinite(parsedBid) && parsedBid > 0) {
          var bidderCntMatch = bodyTxt.match(/([0-9,]+)\\s*(?:bids|bidders)/i);
          var leadMatch = bodyTxt.match(/(?:Leading|Highest\\s*bidder|Top\\s*bidder)\\s*:?\\s*@?([A-Za-z0-9_.]{2,24})/i);
          out.nativeAuction = {
            active: true,
            currentBid: parsedBid,
            bidderCount: bidderCntMatch ? parseInt(bidderCntMatch[1].replace(/,/g, ''), 10) : 0,
            leadingBidder: leadMatch ? leadMatch[1] : ''
          };
        }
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

function buildShopBagDomActionScript({ action, index, title, commentText }) {
  const safeAct = String(action || 'pin').toLowerCase();
  const safeIdx = String(index || '').replace('#', '').trim();
  const safeTitle = String(title || '').trim().toLowerCase();
  const safeComment = String(commentText || '').trim().toLowerCase();
  return `
    (function() {
      var act = ${JSON.stringify(safeAct)};
      var targetIdx = ${JSON.stringify(safeIdx)};
      var targetTitle = ${JSON.stringify(safeTitle)};
      var targetComment = ${JSON.stringify(safeComment)};

      // Console-level QoL actions: Official Coupon Drop, Official Native LIVE Giveaway, Official Auction, Quick Product, or Native Pin Chat
      if (act === 'coupon' || act === 'giveaway' || act === 'auction_open' || act === 'quick_product') {
        var allBtns = Array.from(document.querySelectorAll('button, [role="button"], a, [class*="tool-item"], [class*="promotion"], [class*="auction"]'));
        var pat = act === 'coupon'
          ? /\\b(coupon|voucher|drop\\s*coupon|send\\s*coupon|live\\s*coupon)\\b/i
          : act === 'giveaway'
          ? /\\b(giveaway|live\\s*giveaway)\\b/i
          : act === 'auction_open'
          ? /\\b(auction|start\\s*auction|create\\s*auction|live\\s*auction)\\b/i
          : /\\b(quick\\s*product|quick\\s*link|add\\s*custom|temporary\\s*product)\\b/i;
        var foundGlobal = allBtns.find(function(b) {
          var txt = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).trim();
          return txt.length <= 44 && pat.test(txt);
        });
        if (foundGlobal) {
          foundGlobal.click();
          return {
            ok: true,
            relayed: true,
            note: act === 'coupon'
              ? 'Opened Seller Center LIVE Coupon Drop'
              : act === 'giveaway'
              ? 'Opened Official TikTok Native LIVE Giveaway Tool'
              : act === 'auction_open'
              ? 'Opened Official TikTok Shop LIVE Auction Tool'
              : 'Opened TikTok Shop Quick Product Link Creator'
          };
        }
        return {
          ok: true,
          relayed: false,
          note: act === 'coupon'
            ? 'Open Promotions tab in Seller Console to drop LIVE Coupon'
            : act === 'giveaway'
            ? 'Open Official TikTok LIVE Giveaway panel in LIVE Manager'
            : act === 'auction_open'
            ? 'Staged in Studio • Open Auction tab in Seller Console if enabled for your category'
            : 'Staged in Studio • Use Quick Product in Seller Console to generate instant checkout link'
        };
      }

      if (act === 'pin_chat' && targetComment) {
        var chatItems = Array.from(document.querySelectorAll('[data-e2e*="chat-message"], [class*="ChatMessage"], [class*="chat-item"], [class*="comment-item"]'));
        var hitChat = chatItems.find(function(ci) {
          return (ci.innerText || '').toLowerCase().indexOf(targetComment.slice(0, 24)) !== -1;
        });
        if (hitChat) {
          var pinBtn = Array.from(hitChat.querySelectorAll('button, [role="button"], [aria-label*="Pin" i]')).find(function(b) {
            return /pin/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || ''));
          });
          if (pinBtn) {
            pinBtn.click();
            return { ok: true, relayed: true, note: 'Pinned comment in TikTok LIVE room' };
          }
        }
        return { ok: true, relayed: false, note: 'Pinned on Studio 9:16 Stage' };
      }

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

      // Explicit Re-Pin: refreshes product card popup on viewers' screens even if already pinned
      if (act === 'repin') {
        var directRepin = btns.find(function(b) {
          var lbl = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).trim();
          return /^(re-?pin|promote\\s*again|push)$/i.test(lbl);
        });
        if (directRepin) {
          directRepin.click();
          return { ok: true, relayed: true, note: 'Re-pinned active product card in TikTok LIVE' };
        }
        var unpinBtn = btns.find(function(b) {
          var lbl = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).trim();
          return /^(unpin|pinned)$/i.test(lbl);
        });
        if (unpinBtn) {
          unpinBtn.click();
          setTimeout(function() {
            var freshBtns = Array.from(matched.querySelectorAll('button, [role="button"], a'));
            var rePinBtn = freshBtns.find(function(b) {
              var lbl = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).trim();
              return /^(pin|promote|highlight)$/i.test(lbl);
            });
            if (rePinBtn) rePinBtn.click();
          }, 340);
          return { ok: true, relayed: true, note: 'Refreshed active product pin in TikTok LIVE' };
        }
      }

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
        const cleanReply = sanitizeLiveOverlayText(rule.reply, 'Tap the orange Shop Bag below for current LIVE pricing.');
        return `${tag}${cleanReply}`.trim();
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
