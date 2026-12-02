// ============================================================================
// XL CREATOR STUDIO v3.0 — DUAL-MODE (EZ | ADVANCED), KEYLESS VIRTUAL CAMERA,
// SHOP BAG PIN/FLASH HUB, SMART NETWORK SHIELD, S1-S4 SCENES, & CLIP LAST 30S
// ============================================================================
(function initXlCreatorStudioV3() {
  const baseHost = window.location.origin;

  // 1. UI Level State ("ez" default vs "advanced")
  let uiLevel = "ez";
  try {
    const savedLvl = localStorage.getItem("xl_v3_ui_level");
    if (savedLvl === "advanced" || savedLvl === "ez") uiLevel = savedLvl;
  } catch (e) {}

  const uiLevelBtns = Array.from(document.querySelectorAll("[data-ui-level-btn]"));
  const ezQuickCamSelect = document.getElementById("ezQuickCamSelect");
  const ezQuickMicSelect = document.getElementById("ezQuickMicSelect");
  const ezQuickMusicSelect = document.getElementById("ezQuickMusicSelect");
  const realCamSelect = document.getElementById("camSelect");
  const realMicSelect = document.getElementById("micSelect");
  const realMusicSelect = document.getElementById("liveMusicSourceSelect");
  const goLiveStreamBtn = document.getElementById("goLiveStreamBtn");

  let lastSyncedCamSig = "";
  let lastSyncedMicSig = "";

  function getSelectOptionsSig(sel) {
    if (!sel || !sel.options) return "";
    return Array.from(sel.options)
      .map((o) => `${o.value}::${o.textContent}`)
      .join("||");
  }

  function syncEzQuickDropdownsFromReal() {
    if (ezQuickCamSelect && realCamSelect && document.activeElement !== ezQuickCamSelect) {
      const sig = getSelectOptionsSig(realCamSelect);
      if (sig !== lastSyncedCamSig) {
        ezQuickCamSelect.innerHTML = realCamSelect.innerHTML;
        lastSyncedCamSig = sig;
      }
      if (realCamSelect.value && ezQuickCamSelect.value !== realCamSelect.value) {
        ezQuickCamSelect.value = realCamSelect.value;
      }
    }
    if (ezQuickMicSelect && realMicSelect && document.activeElement !== ezQuickMicSelect) {
      const mSig = getSelectOptionsSig(realMicSelect);
      if (mSig !== lastSyncedMicSig) {
        ezQuickMicSelect.innerHTML = realMicSelect.innerHTML;
        lastSyncedMicSig = mSig;
      }
      if (realMicSelect.value && ezQuickMicSelect.value !== realMicSelect.value) {
        ezQuickMicSelect.value = realMicSelect.value;
      }
    }
    if (ezQuickMusicSelect && realMusicSelect && document.activeElement !== ezQuickMusicSelect) {
      if (ezQuickMusicSelect.value !== realMusicSelect.value) {
        ezQuickMusicSelect.value = realMusicSelect.value;
      }
    }
  }

  function applyUiLevel(nextLevel) {
    uiLevel = nextLevel === "advanced" ? "advanced" : "ez";
    document.body.setAttribute("data-ui-level", uiLevel);
    try {
      localStorage.setItem("xl_v3_ui_level", uiLevel);
    } catch (e) {}
    uiLevelBtns.forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ui-level-btn") === uiLevel);
    });
    if (goLiveStreamBtn && !window.__xlV3IsLiveActive) {
      goLiveStreamBtn.textContent = uiLevel === "ez" ? "Go LIVE" : "Go LIVE";
    }
    syncEzQuickDropdownsFromReal();
  }

  uiLevelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyUiLevel(btn.getAttribute("data-ui-level-btn"));
    });
  });

  if (ezQuickCamSelect && realCamSelect) {
    ezQuickCamSelect.addEventListener("change", () => {
      realCamSelect.value = ezQuickCamSelect.value;
      realCamSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  if (ezQuickMicSelect && realMicSelect) {
    ezQuickMicSelect.addEventListener("change", () => {
      realMicSelect.value = ezQuickMicSelect.value;
      realMicSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  if (ezQuickMusicSelect && realMusicSelect) {
    ezQuickMusicSelect.addEventListener("change", () => {
      realMusicSelect.value = ezQuickMusicSelect.value;
      realMusicSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  setInterval(syncEzQuickDropdownsFromReal, 900);
  window.addEventListener("xl-devices-updated", syncEzQuickDropdownsFromReal);
  applyUiLevel(uiLevel);

  // 2. EZ Mode 4-Card 1-Click Deal Boosters <-> Synced Two-Way with Real Stream Widgets
  const ezBoosterBtns = Array.from(document.querySelectorAll("[data-ez-toggle-widget]"));
  const ezInputLinks = [
    { ezId: "ezSpotlightInput", realId: "wSpotlightInput" },
    { ezId: "ezGroupGoalInput", realId: "wGroupGoalInput" },
    { ezId: "ezFlashMinsInput", realId: "wFlashMinsInput" },
    { ezId: "ezCtaTextInput", realId: "wCtaTextInput" }
  ];

  ezInputLinks.forEach(({ ezId, realId }) => {
    const ezEl = document.getElementById(ezId);
    const realEl = document.getElementById(realId);
    if (!ezEl || !realEl) return;
    ezEl.value = realEl.value;
    ezEl.addEventListener("input", () => {
      realEl.value = ezEl.value;
      realEl.dispatchEvent(new Event("input", { bubbles: true }));
    });
    realEl.addEventListener("input", () => {
      if (document.activeElement !== ezEl) ezEl.value = realEl.value;
    });
  });

  // EZ Mode Group Deal +1, Reset & Auto-Flash Shop two-way sync
  const ezGroupPlus1Btn = document.getElementById("ezGroupPlus1Btn");
  const ezGroupResetBtn = document.getElementById("ezGroupResetBtn");
  const ezGroupAutoFlashCheck = document.getElementById("ezGroupAutoFlashCheck");
  const wGroupAutoFlashCheck = document.getElementById("wGroupAutoFlashCheck");
  if (ezGroupPlus1Btn) {
    ezGroupPlus1Btn.addEventListener("click", () => {
      const realPlus1 = document.getElementById("wGroupPlus1Btn");
      if (realPlus1) realPlus1.click();
    });
  }
  if (ezGroupResetBtn) {
    ezGroupResetBtn.addEventListener("click", () => {
      const realReset = document.getElementById("wGroupResetBtn");
      if (realReset) realReset.click();
    });
  }
  if (ezGroupAutoFlashCheck && wGroupAutoFlashCheck) {
    ezGroupAutoFlashCheck.checked = wGroupAutoFlashCheck.checked;
    ezGroupAutoFlashCheck.addEventListener("change", () => {
      wGroupAutoFlashCheck.checked = ezGroupAutoFlashCheck.checked;
      wGroupAutoFlashCheck.dispatchEvent(new Event("change", { bubbles: true }));
    });
    wGroupAutoFlashCheck.addEventListener("change", () => {
      ezGroupAutoFlashCheck.checked = wGroupAutoFlashCheck.checked;
    });
  }

  ezBoosterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const wId = btn.getAttribute("data-ez-toggle-widget");
      if (window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
        const card = document.querySelector(`.midi-pad-btn[data-widget-card="${wId}"]`);
        const isLive = card && card.classList.contains("live-pad");
        window.xlStudioV2.setWidgetActive(wId, !isLive);
      }
    });
  });

  setInterval(() => {
    ezBoosterBtns.forEach((btn) => {
      const wId = btn.getAttribute("data-ez-toggle-widget");
      const pad = document.querySelector(`.midi-pad-btn[data-widget-card="${wId}"]`);
      const isLive = Boolean(pad && pad.classList.contains("live-pad"));
      btn.textContent = isLive ? "On Air" : "Show";
      btn.classList.toggle("on-air-q", isLive);
      const wrap = btn.closest(".ez-booster-row");
      if (wrap) wrap.classList.toggle("ez-booster-live", isLive);
    });
    ezInputLinks.forEach(({ ezId, realId }) => {
      const ezEl = document.getElementById(ezId);
      const realEl = document.getElementById(realId);
      if (ezEl && realEl && document.activeElement !== ezEl && ezEl.value !== realEl.value) {
        ezEl.value = realEl.value;
      }
    });
  }, 250);

  // 3. Compact LIVE Sync Auto-Collapse Bar + Comments | Shop Bag 2-Tab Hub + Auto-Reply Bot
  const modLiveSync = document.getElementById("module-live-sync");
  const liveSyncCollapsedBar = document.getElementById("liveSyncCollapsedBar");
  const liveSyncCollapsedText = document.getElementById("liveSyncCollapsedText");
  const liveSyncExpandEditBtn = document.getElementById("liveSyncExpandEditBtn");
  let syncManuallyExpanded = false;

  if (liveSyncExpandEditBtn && modLiveSync) {
    liveSyncExpandEditBtn.addEventListener("click", () => {
      syncManuallyExpanded = !syncManuallyExpanded;
      modLiveSync.classList.toggle("sync-compact-mode", !syncManuallyExpanded);
    });
  }

  const commerceTabBtns = Array.from(document.querySelectorAll("[data-commerce-tab]"));
  const commerceCommentsPane = document.getElementById("commerceCommentsPane");
  const commerceShopBagPane = document.getElementById("commerceShopBagPane");
  const shopBagCountLabel = document.getElementById("shopBagCountLabel");
  const shopBagListEl = document.getElementById("shopBagList");
  const addLocalSkuForm = document.getElementById("addLocalSkuForm");
  const addLocalSkuTitle = document.getElementById("addLocalSkuTitle");
  const addLocalSkuPrice = document.getElementById("addLocalSkuPrice");
  const loadDemoBagBtn = document.getElementById("loadDemoBagBtn");
  const practiceSimBtn = document.getElementById("practiceSimBtn");

  const modLiveChat = document.getElementById("module-live-chat");
  const modScript = document.getElementById("module-script");
  const popoutLiveChatBtn = document.getElementById("popoutLiveChatBtn");
  const focusPopoutChatBtn = document.getElementById("focusPopoutChatBtn");
  const dockBackPopoutChatBtn = document.getElementById("dockBackPopoutChatBtn");

  let activeCommerceTab = "comments";
  let chatPoppedOut = false;
  let browserFallbackPopoutWin = null;
  let currentShopProducts = [];
  let practiceSimTimer = null;

  function syncRightCommerceAndScriptVisibility() {
    const isLiveMode = modLiveChat && !modLiveChat.classList.contains("ws-hidden");
    commerceTabBtns.forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-commerce-tab") === activeCommerceTab);
    });

    if (modLiveChat) {
      modLiveChat.classList.toggle("chat-popped-out", Boolean(chatPoppedOut));
      modLiveChat.classList.toggle("script-tab-open", !chatPoppedOut && activeCommerceTab === "script");
    }
    if (popoutLiveChatBtn) {
      popoutLiveChatBtn.textContent = chatPoppedOut ? "2nd Screen" : "Pop Out ↗";
      popoutLiveChatBtn.classList.toggle("active", Boolean(chatPoppedOut));
    }

    if (chatPoppedOut) {
      if (commerceCommentsPane) commerceCommentsPane.style.display = "none";
      if (commerceShopBagPane) commerceShopBagPane.style.display = "none";
      if (modScript && isLiveMode) {
        modScript.classList.remove("live-script-tab-hidden");
      }
      return;
    }

    if (commerceCommentsPane) {
      commerceCommentsPane.style.display = activeCommerceTab === "comments" ? "flex" : "none";
    }
    if (commerceShopBagPane) {
      commerceShopBagPane.style.display = activeCommerceTab === "bag" ? "flex" : "none";
    }
    if (modScript) {
      if (!isLiveMode) {
        modScript.classList.remove("live-script-tab-hidden");
      } else {
        modScript.classList.toggle("live-script-tab-hidden", activeCommerceTab !== "script");
      }
    }
  }

  window.xlSyncRightCommerceTabVisibility = syncRightCommerceAndScriptVisibility;

  function switchCommerceTab(tab) {
    activeCommerceTab = tab === "bag" ? "bag" : tab === "script" ? "script" : "comments";
    if (chatPoppedOut && (activeCommerceTab === "comments" || activeCommerceTab === "bag")) {
      // Clicking Chat or Shop tab while popped out focuses or docks smoothly
      requestChatPopoutAction("open");
    }
    syncRightCommerceAndScriptVisibility();
  }

  commerceTabBtns.forEach((b) => {
    b.addEventListener("click", () => switchCommerceTab(b.getAttribute("data-commerce-tab")));
  });

  async function requestChatPopoutAction(action) {
    try {
      const r = await fetch(`${baseHost}/window/chat-popout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const d = await r.json();
      if (d && d.ok && !d.browserFallback) {
        chatPoppedOut = Boolean(d.open);
        syncRightCommerceAndScriptVisibility();
        return d;
      }
    } catch (e) {}

    // Browser fallback if opened outside Electron
    if (action === "open") {
      if (!browserFallbackPopoutWin || browserFallbackPopoutWin.closed) {
        browserFallbackPopoutWin = window.open("/chat-popout", "xl_chat_popout", "width=460,height=820");
      } else {
        browserFallbackPopoutWin.focus();
      }
      chatPoppedOut = Boolean(browserFallbackPopoutWin && !browserFallbackPopoutWin.closed);
    } else if (action === "dock") {
      if (browserFallbackPopoutWin && !browserFallbackPopoutWin.closed) {
        browserFallbackPopoutWin.close();
      }
      chatPoppedOut = false;
    }
    syncRightCommerceAndScriptVisibility();
    return { ok: true, open: chatPoppedOut };
  }

  window.onXlChatPopoutState = function (st) {
    chatPoppedOut = Boolean(st && st.open);
    syncRightCommerceAndScriptVisibility();
  };

  if (popoutLiveChatBtn) {
    popoutLiveChatBtn.addEventListener("click", () => {
      requestChatPopoutAction(chatPoppedOut ? "dock" : "open");
    });
  }
  if (focusPopoutChatBtn) {
    focusPopoutChatBtn.addEventListener("click", () => requestChatPopoutAction("open"));
  }
  if (dockBackPopoutChatBtn) {
    dockBackPopoutChatBtn.addEventListener("click", () => requestChatPopoutAction("dock"));
  }

  // Hydrate pop-out state on boot
  fetch(`${baseHost}/window/chat-popout`)
    .then((r) => r.json())
    .then((d) => {
      if (d && typeof d.open === "boolean") {
        chatPoppedOut = d.open;
      }
      syncRightCommerceAndScriptVisibility();
    })
    .catch(() => {
      syncRightCommerceAndScriptVisibility();
    });

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let lastShopPinAtMs = 0;
  let latestTelemetrySnapshot = {};

  function notifyShopProductsUpdated() {
    if (currentShopProducts.length > 0) {
      const hero = currentShopProducts.find((p) => p.isPinned) || currentShopProducts[0];
      if (hero && hero.title) {
        const wIn = document.getElementById("wSpotlightInput");
        const ezIn = document.getElementById("ezSpotlightInput");
        const bIn = document.getElementById("wSpotlightBadgeInput");
        const formatted = hero.price ? `${hero.title} • ${hero.price}` : hero.title;
        if (wIn && (!wIn.value || /^(Featured Drop|ITEM #01|Insulated 30oz)/i.test(wIn.value.trim()))) {
          wIn.value = formatted;
        }
        if (ezIn && (!ezIn.value || /^(Featured Drop|ITEM #01|Insulated 30oz)/i.test(ezIn.value.trim()))) {
          ezIn.value = formatted;
        }
        if (bIn && (!bIn.value || bIn.value === "LIVE")) {
          bIn.value = `#${String(hero.index || "1").padStart(2, "0")} LIVE`;
        }
      }
    }
    try {
      window.dispatchEvent(new CustomEvent("xl-shop-products-updated", { detail: { products: currentShopProducts.slice() } }));
    } catch (e) {}
  }

  function renderShopBagList() {
    if (shopBagCountLabel) shopBagCountLabel.textContent = String(currentShopProducts.length);
    notifyShopProductsUpdated();
    if (!shopBagListEl) return;
    if (!currentShopProducts.length) {
      shopBagListEl.innerHTML = `
        <div class="live-chat-empty" style="padding:10px 8px;">
          Open LIVE Manager to load your live TikTok Shopping Bag automatically, or add items below to pin on stream.
        </div>
      `;
      return;
    }
    const searchQ = String(document.getElementById("shopBagSearchInput")?.value || "").trim().toLowerCase();
    shopBagListEl.innerHTML = currentShopProducts
      .map((p, i) => {
        const idx = p.index || String(i + 1);
        const pinned = Boolean(p.isPinned);
        const lowStock = typeof p.stock === "number" && p.stock > 0 && p.stock <= 10;
        const subMeta = [
          p.price || "$29.99",
          typeof p.sold === "number" ? `${p.sold} sold` : null,
          typeof p.stock === "number" ? `${p.stock} left` : null
        ].filter(Boolean).join(" • ");
        const matchesSearch = !searchQ || `${idx} ${p.title || ""} ${subMeta}`.toLowerCase().includes(searchQ);
        return `
          <div class="shop-sku-row${pinned ? " sku-pinned" : ""}" data-sku-idx="${esc(idx)}" style="${matchesSearch ? "" : "display:none;"}${lowStock ? "border-color:rgba(245,158,11,0.55);" : ""}">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="midi-keycap">#${esc(String(idx).padStart(2, "0"))}</span>
                <span style="font-size:13px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.title)}</span>
              </div>
              <div style="font-size:12px;color:${lowStock ? "#fcd34d" : "#cbd5e1"};font-family:var(--font-mono);margin-top:2px;">${esc(subMeta)}</div>
            </div>
            <div style="display:flex;gap:3px;flex-shrink:0;">
              <button type="button" class="live-chat-act-btn${pinned ? " on-air-q" : ""}" data-bag-act="${pinned ? "unpin" : "pin"}" data-bag-idx="${esc(idx)}" data-bag-title="${esc(p.title)}" data-bag-price="${esc(p.price || "")}">
                ${pinned ? "Pinned" : "Pin"}
              </button>
              ${pinned ? `<button type="button" class="live-chat-act-btn" data-bag-act="repin" data-bag-idx="${esc(idx)}" data-bag-title="${esc(p.title)}" data-bag-price="${esc(p.price || "")}" title="Re-push pinned product card to viewers">Re-Pin</button>` : ""}
              <button type="button" class="live-chat-act-btn" data-bag-act="flash" data-bag-idx="${esc(idx)}" data-bag-title="${esc(p.title)}" style="color:#fdba74;border-color:rgba(251,146,60,0.4);">
                Flash
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function triggerShopBagAction(action, idx, title, price, skipWidgetToggle = false) {
    try {
      const fMins = Math.max(0, Math.min(99, parseInt(document.getElementById("wFlashMinsInput")?.value || "3", 10) || 0));
      const fSecs = Math.max(0, Math.min(59, parseInt(document.getElementById("wFlashSecsInput")?.value || "0", 10) || 0));
      const durationSec = (fMins * 60 + fSecs) > 0 ? (fMins * 60 + fSecs) : 180;
      const r = await fetch(`${baseHost}/live-telemetry/shop-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, index: idx, title, price, durationSec })
      });
      const d = await r.json();
      if (d && d.telemetry && Array.isArray(d.telemetry.shopProducts)) {
        currentShopProducts = d.telemetry.shopProducts;
        renderShopBagList();
      }
      if (action === "pin" || action === "repin" || action === "flash") {
        lastShopPinAtMs = Date.now();
        try {
          window.dispatchEvent(new CustomEvent("xl-last-pin-updated", { detail: { atMs: lastShopPinAtMs, action, idx, title, price } }));
        } catch (e) {}
      }
      if ((action === "pin" || action === "repin") && title && !skipWidgetToggle) {
        const bIn = document.getElementById("wSpotlightBadgeInput");
        const tIn = document.getElementById("wSpotlightInput");
        const ezIn = document.getElementById("ezSpotlightInput");
        const padIdx = String(idx || "1").padStart(2, "0");
        const formatted = price ? `${title} • ${price}` : title;
        if (bIn) bIn.value = `#${padIdx} LIVE`;
        if (tIn) tIn.value = formatted;
        if (ezIn) ezIn.value = formatted;
        if (window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
          window.xlStudioV2.setWidgetActive("spotlight", true);
        }
      } else if (action === "flash" && !skipWidgetToggle) {
        if (window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
          window.xlStudioV2.setWidgetActive("flash_timer", true);
        }
      }
    } catch (e) {}
  }

  // Auto-click Flash in TikTok Shop Bag when Group Deal hits 100% (if Auto-Flash Shop is enabled)
  window.xlTriggerAutoShopFlashOnUnlock = function () {
    const lbl = String(document.getElementById("wGroupLabelInput")?.value || "");
    const hashMatch = lbl.match(/#0*(\d+)/);
    const wantedIdx = hashMatch ? String(parseInt(hashMatch[1], 10)) : "";
    let targetSku = null;
    if (wantedIdx && currentShopProducts.length > 0) {
      targetSku = currentShopProducts.find((p) => String(parseInt(p.index, 10)) === wantedIdx) || null;
    }
    if (!targetSku && currentShopProducts.length > 0) {
      targetSku = currentShopProducts.find((p) => p.isPinned) || currentShopProducts[0];
    }
    const idx = targetSku ? String(targetSku.index || "1") : (wantedIdx || "1");
    const title = targetSku ? String(targetSku.title || "") : "";
    const price = targetSku ? String(targetSku.price || "") : "";
    return triggerShopBagAction("flash", idx, title, price, true);
  };

  if (shopBagListEl) {
    shopBagListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bag-act]");
      if (!btn) return;
      triggerShopBagAction(
        btn.getAttribute("data-bag-act"),
        btn.getAttribute("data-bag-idx"),
        btn.getAttribute("data-bag-title"),
        btn.getAttribute("data-bag-price")
      );
    });
  }

  async function addLocalShopSku(rawTitle, rawPrice, makePinned = false) {
    const title = String(rawTitle || "").trim();
    if (!title) return null;
    let price = String(rawPrice || "").trim() || "$29.99";
    if (!price.startsWith("$")) price = `$${price}`;
    const existingIdx = currentShopProducts.findIndex((p) => String(p.title || "").toLowerCase() === title.toLowerCase());
    let nextList;
    let savedItem;
    if (existingIdx >= 0) {
      nextList = currentShopProducts.map((p, i) => {
        if (i === existingIdx) {
          savedItem = Object.assign({}, p, { title, price, isPinned: makePinned ? true : Boolean(p.isPinned) });
          return savedItem;
        }
        return makePinned ? Object.assign({}, p, { isPinned: false }) : p;
      });
    } else {
      const nextIdx = String(currentShopProducts.length + 1);
      const shouldPin = Boolean(makePinned || currentShopProducts.length === 0);
      savedItem = { index: nextIdx, title, price, isPinned: shouldPin };
      nextList = (shouldPin ? currentShopProducts.map((p) => Object.assign({}, p, { isPinned: false })) : currentShopProducts.slice()).concat([savedItem]);
    }
    const ingestPayload = {
      managerLinked: Boolean(latestTelemetrySnapshot && latestTelemetrySnapshot.managerLinked),
      shopProducts: nextList
    };
    if (savedItem && savedItem.isPinned) {
      ingestPayload.pinnedProduct = {
        index: String(savedItem.index || "1"),
        title: savedItem.title,
        price: savedItem.price
      };
    }
    await fetch(`${baseHost}/live-telemetry/ingest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ingestPayload)
    }).catch(() => {});
    currentShopProducts = nextList;
    if (savedItem && savedItem.isPinned) {
      lastShopPinAtMs = Date.now();
      const formatted = savedItem.price ? `${savedItem.title} • ${savedItem.price}` : savedItem.title;
      const wIn = document.getElementById("wSpotlightInput");
      const ezIn = document.getElementById("ezSpotlightInput");
      const bIn = document.getElementById("wSpotlightBadgeInput");
      if (wIn) wIn.value = formatted;
      if (ezIn) ezIn.value = formatted;
      if (bIn) bIn.value = `#${String(savedItem.index || "1").padStart(2, "0")} LIVE`;
    }
    renderShopBagList();
    return savedItem;
  }

  if (addLocalSkuForm) {
    addLocalSkuForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (addLocalSkuTitle && addLocalSkuTitle.value.trim()) || "";
      if (!title) return;
      const price = (addLocalSkuPrice && addLocalSkuPrice.value.trim()) || "$29.99";
      if (addLocalSkuTitle) addLocalSkuTitle.value = "";
      if (addLocalSkuPrice) addLocalSkuPrice.value = "";
      await addLocalShopSku(title, price, currentShopProducts.length === 0);
    });
  }

  if (loadDemoBagBtn) {
    loadDemoBagBtn.addEventListener("click", async () => {
      if (loadDemoBagBtn.disabled) return;
      loadDemoBagBtn.disabled = true;
      try {
        await fetch(`${baseHost}/live-telemetry/practice-sim`, { method: "POST" }).catch(() => {});
      } finally {
        loadDemoBagBtn.disabled = false;
      }
    });
  }

  if (practiceSimBtn) {
    practiceSimBtn.addEventListener("click", () => {
      if (practiceSimTimer) {
        clearInterval(practiceSimTimer);
        practiceSimTimer = null;
        practiceSimBtn.classList.remove("active");
        practiceSimBtn.textContent = "Sim";
      } else {
        practiceSimBtn.classList.add("active");
        practiceSimBtn.textContent = "Sim ON";
        fetch(`${baseHost}/live-telemetry/practice-sim`, { method: "POST" }).catch(() => {});
        practiceSimTimer = setInterval(() => {
          fetch(`${baseHost}/live-telemetry/practice-sim`, { method: "POST" }).catch(() => {});
        }, 2800);
      }
    });
  }

  // Keyword Auto-Reply Drawer
  const autoReplyToggleBtn = document.getElementById("autoReplyToggleBtn");
  const autoReplyDrawer = document.getElementById("autoReplyDrawer");
  const autoReplyMasterCheck = document.getElementById("autoReplyMasterCheck");
  const saveAutoReplyRulesBtn = document.getElementById("saveAutoReplyRulesBtn");
  let loadedAutoReplyRules = [];

  async function loadAutoReplyConfig() {
    try {
      const r = await fetch(`${baseHost}/live-telemetry/auto-reply`);
      const d = await r.json();
      if (d && d.ok) {
        loadedAutoReplyRules = Array.isArray(d.rules) ? d.rules : [];
        if (autoReplyMasterCheck) autoReplyMasterCheck.checked = Boolean(d.enabled);
        if (autoReplyToggleBtn) autoReplyToggleBtn.classList.toggle("active", Boolean(d.enabled));
        const shipIn = document.getElementById("arRuleShippingInput");
        const sizeIn = document.getElementById("arRuleSizingInput");
        if (shipIn && loadedAutoReplyRules[0]) shipIn.value = loadedAutoReplyRules[0].reply || "";
        if (sizeIn && loadedAutoReplyRules[1]) sizeIn.value = loadedAutoReplyRules[1].reply || "";
      }
    } catch (e) {}
  }

  if (autoReplyToggleBtn && autoReplyDrawer) {
    autoReplyToggleBtn.addEventListener("click", () => {
      const open = autoReplyDrawer.style.display !== "none";
      autoReplyDrawer.style.display = open ? "none" : "flex";
    });
  }

  async function persistAutoReplyConfig() {
    const enabled = Boolean(autoReplyMasterCheck && autoReplyMasterCheck.checked);
    const shipIn = document.getElementById("arRuleShippingInput");
    const sizeIn = document.getElementById("arRuleSizingInput");
    if (loadedAutoReplyRules[0] && shipIn) loadedAutoReplyRules[0].reply = shipIn.value.trim();
    if (loadedAutoReplyRules[1] && sizeIn) loadedAutoReplyRules[1].reply = sizeIn.value.trim();
    if (autoReplyToggleBtn) autoReplyToggleBtn.classList.toggle("active", enabled);
    await fetch(`${baseHost}/live-telemetry/auto-reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled, rules: loadedAutoReplyRules })
    }).catch(() => {});
  }

  if (autoReplyMasterCheck) autoReplyMasterCheck.addEventListener("change", persistAutoReplyConfig);
  if (saveAutoReplyRulesBtn) {
    saveAutoReplyRulesBtn.addEventListener("click", async () => {
      if (saveAutoReplyRulesBtn.disabled) return;
      saveAutoReplyRulesBtn.disabled = true;
      try {
        await persistAutoReplyConfig();
        if (autoReplyDrawer) autoReplyDrawer.style.display = "none";
      } finally {
        saveAutoReplyRulesBtn.disabled = false;
      }
    });
  }
  loadAutoReplyConfig();

  // 4. BRB / Starting Slate Hook into camCanvas (Order toast pill & order chime removed per v3.5.1)
  let lastCelebratedOrderCount = null;
  let activeSlateMode = "none"; // "none" | "brb" | "starting"

  const origDrawV2 = window.drawV2BroadcastLayersAndWidgets;
  window.drawV2BroadcastLayersAndWidgets = function (tCtx) {
    if (typeof origDrawV2 === "function") {
      origDrawV2(tCtx);
    }
    const W = tCtx.canvas.width;
    const H = tCtx.canvas.height;
    const s = W / 540;

    // S4: Full-Frame Animated "Be Right Back / Starting Soon" Broadcast Slate
    if (activeSlateMode !== "none") {
      tCtx.save();
      const grad = tCtx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#070b14");
      grad.addColorStop(0.5, "#111827");
      grad.addColorStop(1, "#090d16");
      tCtx.fillStyle = grad;
      tCtx.fillRect(0, 0, W, H);

      const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 360);
      tCtx.strokeStyle = `rgba(37, 244, 238, ${0.35 + pulse * 0.35})`;
      tCtx.lineWidth = 2.5 * s;
      tCtx.beginPath();
      tCtx.roundRect(38 * s, 300 * s, W - 76 * s, 260 * s, 20 * s);
      tCtx.stroke();

      tCtx.fillStyle = "#fe2c55";
      tCtx.beginPath();
      tCtx.roundRect(W / 2 - 72 * s, 336 * s, 144 * s, 28 * s, 14 * s);
      tCtx.fill();
      tCtx.fillStyle = "#ffffff";
      tCtx.textAlign = "center";
      tCtx.textBaseline = "middle";
      tCtx.font = `800 ${Math.round(11.5 * s)}px 'Plus Jakarta Sans', sans-serif`;
      tCtx.fillText("LIVE SHOP STREAM", W / 2, 350.5 * s);

      tCtx.font = `800 ${Math.round(28 * s)}px 'Plus Jakarta Sans', sans-serif`;
      tCtx.fillText(activeSlateMode === "starting" ? "STARTING SOON" : "BE RIGHT BACK", W / 2, 412 * s);

      tCtx.fillStyle = "#94a3b8";
      tCtx.font = `600 ${Math.round(14 * s)}px 'Plus Jakarta Sans', sans-serif`;
      tCtx.fillText("Restocking Flash Deal inventory — tap Shop Bag below!", W / 2, 456 * s, W - 110 * s);

      tCtx.fillStyle = "#25f4ee";
      tCtx.font = `700 ${Math.round(12.5 * s)}px 'Plus Jakarta Sans', sans-serif`;
      tCtx.fillText("Next Drop Starts in Seconds", W / 2, 508 * s);
      tCtx.restore();
    }
  };

  // Real-Time SSE Listener (Telemetry, Shop Bag, Network Shield)
  function applyTelemetryUpdateV3(tel) {
    if (!tel) return;
    latestTelemetrySnapshot = Object.assign({}, tel);
    try {
      window.dispatchEvent(new CustomEvent("xl-telemetry-updated", { detail: { telemetry: latestTelemetrySnapshot } }));
    } catch (e) {}
    if (Array.isArray(tel.shopProducts) && tel.shopProducts.length > 0) {
      const changed = JSON.stringify(tel.shopProducts) !== JSON.stringify(currentShopProducts);
      if (changed) {
        currentShopProducts = tel.shopProducts;
        renderShopBagList();
      }
    }
    if (typeof tel.ordersTotal === "number") {
      lastCelebratedOrderCount = tel.ordersTotal;
    }

    // Auto-collapse LIVE Data Sync card once connected so Right Dock stays zero-scroll!
    if (modLiveSync && liveSyncCollapsedBar && liveSyncCollapsedText) {
      if (tel.connected && !syncManuallyExpanded) {
        modLiveSync.classList.add("sync-compact-mode");
        const sumParts = [tel.handle || "LIVE"];
        if (tel.viewers > 0) sumParts.push(`${tel.viewers} Viewers`);
        if (tel.ordersTotal > 0) sumParts.push(`${tel.ordersTotal} Orders`);
        if (tel.gmvText) sumParts.push(tel.gmvText);
        liveSyncCollapsedText.textContent = sumParts.join(" • ");
      } else if (!tel.connected) {
        modLiveSync.classList.remove("sync-compact-mode");
      }
    }
  }

  try {
    const es = typeof window.xlGetStudioEventSource === "function"
      ? window.xlGetStudioEventSource()
      : new EventSource(`${baseHost}/events/stream`);
    if (es) {
      es.addEventListener("telemetry", (ev) => {
        try {
          const d = JSON.parse(ev.data || "{}");
          if (d.telemetry) applyTelemetryUpdateV3(d.telemetry);
        } catch (e) {}
      });
      es.addEventListener("network_shield", (ev) => {
        try {
          const d = JSON.parse(ev.data || "{}");
          const pill = document.getElementById("networkShieldBadge");
          if (pill) {
            pill.style.display = "inline-flex";
            pill.textContent = d.congested ? "Shield: Saving Bandwidth" : `Shield: ${d.kbps || 4200} kbps`;
            pill.style.color = d.congested ? "#fde68a" : "#6ee7b7";
          }
        } catch (e) {}
      });
    }
  } catch (e) {}

  // Initial fetch of shop products if already populated
  fetch(`${baseHost}/live-telemetry/status?sinceSeq=0`)
    .then((r) => r.json())
    .then((d) => { if (d && d.telemetry) applyTelemetryUpdateV3(d.telemetry); })
    .catch(() => {});

  // 5. S1-S4 Multi-Scene Snapshot Bar (F1-F4 Hotkeys in Advanced Mode)
  const sceneSlotBtns = Array.from(document.querySelectorAll("[data-scene-slot]"));
  const savedScenes = {
    s1: { layout: "cam1", slate: "none" },
    s2: { layout: "cam2", slate: "none" },
    s3: { layout: "split", slate: "none" },
    s4: { layout: "cam1", slate: "brb" }
  };
  let activeSceneId = "s1";

  function activateSceneSlot(slotId, saveCurrent = false) {
    if (!savedScenes[slotId]) return;
    if (saveCurrent && slotId !== "s4") {
      const actCamBtn = document.querySelector(".seg-mini-btn.active[data-cam-layout]");
      savedScenes[slotId] = {
        layout: (actCamBtn && actCamBtn.getAttribute("data-cam-layout")) || "cam1",
        slate: "none"
      };
      return;
    }
    activeSceneId = slotId;
    const sc = savedScenes[slotId];
    activeSlateMode = sc.slate || "none";
    const targetCamBtn = document.querySelector(`[data-cam-layout="${sc.layout}"]`);
    if (targetCamBtn) targetCamBtn.click();
    sceneSlotBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-scene-slot") === slotId));
  }

  sceneSlotBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = btn.getAttribute("data-scene-slot");
      if (id === "s4" && activeSceneId === "s4") {
        activateSceneSlot("s1");
      } else {
        activateSceneSlot(id, e.shiftKey);
      }
    });
  });

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.code === "F1") { e.preventDefault(); activateSceneSlot("s1", e.shiftKey); }
    else if (e.code === "F2") { e.preventDefault(); activateSceneSlot("s2", e.shiftKey); }
    else if (e.code === "F3") { e.preventDefault(); activateSceneSlot("s3", e.shiftKey); }
    else if (e.code === "F4") { e.preventDefault(); activateSceneSlot(activeSceneId === "s4" ? "s1" : "s4"); }
    else if (e.code === "KeyC" && !e.ctrlKey && !e.metaKey && !e.altKey && document.querySelector('.ws-mode-btn.active[data-ws-mode="live"]')) {
      const clipBtn = document.getElementById("clipLast30Btn");
      if (clipBtn && !clipBtn.disabled) {
        e.preventDefault();
        clipBtn.click();
      }
    }
  });

  // 6. Camera 2 Extra Sources: Screen/Window Picker Modal + Wireless Phone Macro Cam (QR)
  const cam2Select = document.getElementById("cam2Select");
  const screenPickerModal = document.getElementById("screenPickerModal");
  const screenPickerGrid = document.getElementById("screenPickerGrid");
  const closeScreenPickerBtn = document.getElementById("closeScreenPickerBtn");
  const mobileCamModal = document.getElementById("mobileCamModal");
  const mobileCamQrWrap = document.getElementById("mobileCamQrWrap");
  const mobileCamUrlText = document.getElementById("mobileCamUrlText");
  const closeMobileCamBtn = document.getElementById("closeMobileCamBtn");
  let mobileCamPollTimer = null;

  function ensureExtraCam2Options() {
    if (!cam2Select) return;
    if (!cam2Select.querySelector('option[value="__screen_share__"]')) {
      const optScreen = document.createElement("option");
      optScreen.value = "__screen_share__";
      optScreen.textContent = "Screen or App Window Share...";
      cam2Select.appendChild(optScreen);
    }
    if (!cam2Select.querySelector('option[value="__phone_qr__"]')) {
      const optPhone = document.createElement("option");
      optPhone.value = "__phone_qr__";
      optPhone.textContent = "Wireless Phone Macro Cam (QR)...";
      cam2Select.appendChild(optPhone);
    }
  }
  ensureExtraCam2Options();
  if (cam2Select && typeof MutationObserver !== "undefined") {
    const cam2Obs = new MutationObserver(() => ensureExtraCam2Options());
    cam2Obs.observe(cam2Select, { childList: true });
  }

  if (cam2Select) {
    cam2Select.addEventListener("change", async (e) => {
      const val = cam2Select.value;
      if (val === "__screen_share__") {
        e.stopImmediatePropagation();
        if (mobileCamPollTimer) { clearInterval(mobileCamPollTimer); mobileCamPollTimer = null; }
        try {
          const r = await fetch(`${baseHost}/capture-sources`);
          const d = await r.json();
          const sources = (d && d.sources) || [];
          if (screenPickerModal && screenPickerGrid && sources.length > 0) {
            screenPickerGrid.innerHTML = sources
              .map((s) => `
                <button type="button" class="screen-src-card" data-src-id="${esc(s.id)}">
                  <img src="${esc(s.thumbnailDataUrl)}" alt="${esc(s.name)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:5px;background:#070a12;" />
                  <span style="font-size:12.5px;font-weight:700;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;">${esc(s.name)}</span>
                </button>
              `)
              .join("");
            screenPickerModal.style.display = "flex";
          }
        } catch (err) {}
      } else if (val === "__phone_qr__") {
        e.stopImmediatePropagation();
        try {
          const r = await fetch(`${baseHost}/mobile-cam/qr`);
          const d = await r.json();
          if (d && d.ok && mobileCamModal) {
            if (mobileCamQrWrap) mobileCamQrWrap.innerHTML = d.qrSvg || "";
            if (mobileCamUrlText) mobileCamUrlText.textContent = d.url || "";
            mobileCamModal.style.display = "flex";
            startMobileCamReceiverLoop();
          }
        } catch (err) {}
      } else if (mobileCamPollTimer) {
        clearInterval(mobileCamPollTimer);
        mobileCamPollTimer = null;
      }
    }, true);
  }

  if (screenPickerGrid) {
    screenPickerGrid.addEventListener("click", async (e) => {
      const card = e.target.closest("[data-src-id]");
      if (!card) return;
      const srcId = card.getAttribute("data-src-id");
      if (screenPickerModal) screenPickerModal.style.display = "none";
      await fetch(`${baseHost}/select-capture-source`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: srcId })
      }).catch(() => {});
      try {
        const dispStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        // Attach to secondary camera video element via Split/PiP
        if (window.xlAttachCustomCam2Stream) {
          window.xlAttachCustomCam2Stream(dispStream);
        }
        const splitBtn = document.querySelector('[data-cam-layout="split"]');
        if (splitBtn) splitBtn.click();
      } catch (err) {}
    });
  }
  if (closeScreenPickerBtn && screenPickerModal) {
    closeScreenPickerBtn.addEventListener("click", () => { screenPickerModal.style.display = "none"; });
  }
  if (closeMobileCamBtn && mobileCamModal) {
    closeMobileCamBtn.addEventListener("click", () => { mobileCamModal.style.display = "none"; });
  }

  function startMobileCamReceiverLoop() {
    if (mobileCamPollTimer) clearInterval(mobileCamPollTimer);
    const mCanvas = document.createElement("canvas");
    mCanvas.width = 540;
    mCanvas.height = 960;
    const mCtx = mCanvas.getContext("2d");
    const mStream = mCanvas.captureStream(20);
    if (window.xlAttachCustomCam2Stream) {
      window.xlAttachCustomCam2Stream(mStream);
    }
    let busy = false;
    mobileCamPollTimer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const r = await fetch(`${baseHost}/mobile-cam/latest?t=${Date.now()}`);
        if (r.status === 200) {
          const blob = await r.blob();
          const bmp = await createImageBitmap(blob);
          mCtx.drawImage(bmp, 0, 0, 540, 960);
          bmp.close();
          if (mobileCamModal && mobileCamModal.style.display !== "none") {
            mobileCamModal.style.display = "none";
            const pipBtn = document.querySelector('[data-cam-layout="pip"]');
            if (pipBtn) pipBtn.click();
          }
        }
      } catch (e) {}
      busy = false;
    }, 80);
  }

  // 7. Keyless WebRTC Virtual Camera Responder (Streams Studio Output -> TikTok LIVE Manager Preload!)
  let vcamPeerConn = null;
  window.onXlVcamSignalFromMgr = async function (payload) {
    if (!payload || !payload.type) return;
    try {
      const camCanvas = document.getElementById("camCanvas");
      if (!camCanvas) return;
      if (payload.type === "mgr-offer" && payload.sdp) {
        if (vcamPeerConn) {
          try { vcamPeerConn.close(); } catch (e) {}
        }
        const pc = new RTCPeerConnection({ iceServers: [] });
        vcamPeerConn = pc;

        const outStream = camCanvas.captureStream(30);
        if (window.xlLiveBroadcastDest && window.xlLiveBroadcastDest.stream.getAudioTracks().length > 0) {
          window.xlLiveBroadcastDest.stream.getAudioTracks().forEach((t) => outStream.addTrack(t));
        }
        outStream.getTracks().forEach((track) => pc.addTrack(track, outStream));

        pc.onicecandidate = (ev) => {
          if (ev.candidate) {
            fetch(`${baseHost}/vcam/signal-to-mgr`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: "studio-ice", candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate })
            }).catch(() => {});
          }
        };

        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await fetch(`${baseHost}/vcam/signal-to-mgr`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "studio-answer",
            sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
          })
        });
      } else if (payload.type === "mgr-ice" && payload.candidate && vcamPeerConn) {
        await vcamPeerConn.addIceCandidate(new RTCIceCandidate(payload.candidate));
      }
    } catch (e) {}
  };

  // 8. Beginner-First Go LIVE Modal (2.5s Auto Speed Check + Keyless Account Mode vs Direct RTMPS)
  const goLiveModeBtns = Array.from(document.querySelectorAll("[data-golive-mode]"));
  const goLiveKeylessPane = document.getElementById("goLiveKeylessPane");
  const goLiveRtmpsPane = document.getElementById("goLiveRtmpsPane");
  const startKeylessLiveBtn = document.getElementById("startKeylessLiveBtn");
  const netProbeStatusBox = document.getElementById("netProbeStatusBox");
  const netProbeSummaryText = document.getElementById("netProbeSummaryText");
  const netProbeDetailText = document.getElementById("netProbeDetailText");
  const retestNetworkBtn = document.getElementById("retestNetworkBtn");
  const scorecardModal = document.getElementById("scorecardModal");
  const closeScorecardBtn = document.getElementById("closeScorecardBtn");
  const copyScorecardBtn = document.getElementById("copyScorecardBtn");

  let selectedGoLiveMode = "keyless";
  let latestProbedProfile = {
    width: 1080,
    height: 1920,
    fps: 30,
    bitrateKbps: 4200,
    denoise: false
  };
  let keylessSessionActive = false;

  function setGoLiveModalTab(mode) {
    selectedGoLiveMode = mode === "rtmps" ? "rtmps" : "keyless";
    goLiveModeBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-golive-mode") === selectedGoLiveMode));
    if (goLiveKeylessPane) goLiveKeylessPane.style.display = selectedGoLiveMode === "keyless" ? "flex" : "none";
    if (goLiveRtmpsPane) goLiveRtmpsPane.style.display = selectedGoLiveMode === "rtmps" ? "flex" : "none";
  }

  goLiveModeBtns.forEach((b) => {
    b.addEventListener("click", () => setGoLiveModalTab(b.getAttribute("data-golive-mode")));
  });

  async function runModalSpeedProbe() {
    if (!netProbeSummaryText) return;
    netProbeSummaryText.textContent = "Checking upload speed & Wi-Fi stability (2.5s)...";
    netProbeSummaryText.style.color = "#7dd3fc";
    if (netProbeDetailText) netProbeDetailText.textContent = "";
    try {
      const r = await fetch(`${baseHost}/network/speed-check`, { method: "POST" });
      const d = await r.json();
      if (d && d.profile) {
        latestProbedProfile = d.profile;
        window.__xlProbedStreamProfile = d.profile;
        netProbeSummaryText.textContent = d.profile.ezSummary || d.profile.badge;
        netProbeSummaryText.style.color = d.profile.warn ? "#fda4af" : "#6ee7b7";
        if (netProbeDetailText) {
          netProbeDetailText.textContent = `${d.uploadMbps || 0} Mbps Up • Ping ${d.pingMs || 0}ms • Jitter ${d.jitterMs || 0}ms`;
        }
        const brSel = document.getElementById("streamBitrateSelect");
        if (brSel) {
          if (d.profile.bitrateKbps <= 1600) brSel.value = "1400";
          else if (d.profile.bitrateKbps <= 2500) brSel.value = "2100";
          else if (d.profile.bitrateKbps <= 3800) brSel.value = "3500";
          else brSel.value = "4200";
        }
      }
    } catch (e) {
      netProbeSummaryText.textContent = "Smart Network Shield Ready (Auto-Adaptive)";
    }
  }

  if (retestNetworkBtn) retestNetworkBtn.addEventListener("click", runModalSpeedProbe);

  // Trigger speed probe automatically whenever Go LIVE modal opens!
  if (goLiveStreamBtn) {
    goLiveStreamBtn.addEventListener("click", () => {
      if (keylessSessionActive) {
        keylessSessionActive = false;
        window.__xlV3IsLiveActive = false;
        goLiveStreamBtn.textContent = "Go LIVE";
        goLiveStreamBtn.style.background = "";
        fetch(`${baseHost}/live-telemetry/session-stop`, { method: "POST" })
          .then((r) => r.json())
          .then((d) => { if (d && d.scorecard) showPostLiveScorecardModal(d.scorecard); })
          .catch(() => {});
        return;
      }
      setTimeout(() => {
        const modal = document.getElementById("goLiveModal");
        if (modal && modal.style.display !== "none") {
          runModalSpeedProbe();
        }
      }, 40);
    }, true);
  }

  if (startKeylessLiveBtn) {
    startKeylessLiveBtn.addEventListener("click", async () => {
      if (startKeylessLiveBtn.disabled) return;
      startKeylessLiveBtn.disabled = true;
      try {
        const modal = document.getElementById("goLiveModal");
        if (modal) modal.style.display = "none";
        keylessSessionActive = true;
        window.__xlV3IsLiveActive = true;
        if (goLiveStreamBtn) {
          goLiveStreamBtn.textContent = "End LIVE Session";
          goLiveStreamBtn.style.background = "#be123c";
        }
        const statusPrompt = document.getElementById("statusPrompt");
        if (statusPrompt) statusPrompt.textContent = "LIVE • Virtual Camera Active in LIVE Manager";
        await fetch(`${baseHost}/live-telemetry/session-start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "keyless_virtual_cam" })
        }).catch(() => {});
        await fetch(`${baseHost}/vcam/signal-to-mgr`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ forceDefault: true })
        }).catch(() => {});
        await fetch(`${baseHost}/live-telemetry/open-manager`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target: "livecenter", tileSideBySide: true })
        }).catch(() => {});
      } finally {
        startKeylessLiveBtn.disabled = false;
      }
    });
  }

  function showPostLiveScorecardModal(sc) {
    if (!scorecardModal || !sc) return;
    const durMin = Math.max(1, Math.round((sc.durationSec || 60) / 60));
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
    setTxt("scDurationVal", `${durMin} min`);
    setTxt("scPeakViewersVal", sc.peakViewers || 0);
    setTxt("scOrdersVal", `+${sc.ordersGained || 0} (${sc.ordersTotal || 0})`);
    setTxt("scGmvPaceVal", sc.hourlyGmvPace && sc.hourlyGmvPace !== "--" ? sc.hourlyGmvPace : (sc.gmvText || "$0"));
    setTxt("scTopPinVal", sc.topPinnedProduct || "None");
    setTxt("scClipsVal", `${sc.clipsSavedCount || 0} Short Clips`);
    scorecardModal.dataset.summaryText =
      `XL Creator Studio LIVE Scorecard (${sc.handle || "@shop"})\n` +
      `Duration: ${durMin} min | Peak Viewers: ${sc.peakViewers || 0} | Orders Gained: +${sc.ordersGained || 0} | GMV Pace: ${sc.hourlyGmvPace || sc.gmvText} | Top Product: ${sc.topPinnedProduct || "N/A"} | Highlights Clipped: ${sc.clipsSavedCount || 0}`;
    scorecardModal.style.display = "flex";
  }
  window.showPostLiveScorecardModal = showPostLiveScorecardModal;

  if (closeScorecardBtn && scorecardModal) {
    closeScorecardBtn.addEventListener("click", () => { scorecardModal.style.display = "none"; });
  }
  if (copyScorecardBtn && scorecardModal) {
    copyScorecardBtn.addEventListener("click", () => {
      const txt = scorecardModal.dataset.summaryText || "";
      if (navigator.clipboard && txt) navigator.clipboard.writeText(txt).catch(() => {});
      copyScorecardBtn.textContent = "Copied Summary!";
      setTimeout(() => { copyScorecardBtn.textContent = "Copy Scorecard"; }, 1800);
    });
  }

  // 9. Rolling 30-Second Standalone Highlight Buffer + "Clip Last 30s -> Short Video + Phone QR"
  const clipLast30Btn = document.getElementById("clipLast30Btn");
  const instantClipModal = document.getElementById("instantClipModal");
  const closeInstantClipBtn = document.getElementById("closeInstantClipBtn");
  const instantClipQrWrap = document.getElementById("instantClipQrWrap");
  const instantClipDownloadLink = document.getElementById("instantClipDownloadLink");
  const instantClipMetaText = document.getElementById("instantClipMetaText");

  let rollingClipBlob = null;
  let activeSlotRec = null;

  function cycleStandaloneHighlightSlot() {
    try {
      const isLiveMode = Boolean(document.querySelector('.ws-mode-btn.active[data-ws-mode="live"]'));
      const camCanvas = document.getElementById("camCanvas");
      if (!isLiveMode || !camCanvas) return;

      const sStream = camCanvas.captureStream(30);
      if (
        window.xlAudioCtx &&
        window.xlAudioCtx.state === "running" &&
        window.xlLiveBroadcastDest &&
        window.xlLiveBroadcastDest.stream.getAudioTracks().length > 0
      ) {
        window.xlLiveBroadcastDest.stream.getAudioTracks().forEach((t) => {
          if (t.readyState === "live") sStream.addTrack(t);
        });
      }
      const hasAudio = sStream.getAudioTracks().length > 0;
      const mimeCandidates = hasAudio
        ? ["video/webm;codecs=vp8,opus", "video/webm"]
        : ["video/webm;codecs=vp8", "video/webm"];
      const mime = mimeCandidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) || "";
      const rec = new MediaRecorder(sStream, mime ? { mimeType: mime, videoBitsPerSecond: 3600000 } : { videoBitsPerSecond: 3600000 });
      const parts = [];
      const vTrack = sStream.getVideoTracks()[0];
      const rfTimer = setInterval(() => {
        try {
          if (vTrack && vTrack.readyState === "live" && typeof vTrack.requestFrame === "function") {
            vTrack.requestFrame();
          } else {
            clearInterval(rfTimer);
          }
        } catch (e) {
          clearInterval(rfTimer);
        }
      }, 66);
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) parts.push(ev.data);
      };
      rec.onstop = () => {
        clearInterval(rfTimer);
        sStream.getVideoTracks().forEach((t) => t.stop());
        if (parts.length > 0) {
          rollingClipBlob = new Blob(parts, { type: mime || "video/webm" });
        }
      };
      rec.start(1000);
      if (activeSlotRec && activeSlotRec.state !== "inactive") {
        const prev = activeSlotRec;
        setTimeout(() => {
          try { if (prev.state !== "inactive") prev.stop(); } catch (e) {}
        }, 400);
      }
      activeSlotRec = rec;
    } catch (e) {}
  }

  setTimeout(() => {
    cycleStandaloneHighlightSlot();
    setInterval(cycleStandaloneHighlightSlot, 26000);
  }, 2500);

  if (clipLast30Btn) {
    clipLast30Btn.addEventListener("click", async () => {
      if (clipLast30Btn.disabled) return;
      const origLabel = clipLast30Btn.textContent;
      clipLast30Btn.disabled = true;
      clipLast30Btn.textContent = "Clipping...";

      try {
        // Flush current active slot so the exact moment just spoken is included!
        if (activeSlotRec && activeSlotRec.state === "recording") {
          await new Promise((resolve) => {
            const prevStop = activeSlotRec.onstop;
            activeSlotRec.onstop = (ev) => {
              if (prevStop) prevStop(ev);
              resolve();
            };
            try { activeSlotRec.stop(); } catch (e) { resolve(); }
          });
          cycleStandaloneHighlightSlot();
        }

        if (!rollingClipBlob || rollingClipBlob.size < 512) {
          clipLast30Btn.textContent = "Buffering...";
          setTimeout(() => {
            clipLast30Btn.disabled = false;
            clipLast30Btn.textContent = origLabel;
          }, 1400);
          return;
        }

        const buf = await rollingClipBlob.arrayBuffer();
        const r = await fetch(`${baseHost}/live-stream/instant-clip`, {
          method: "POST",
          body: buf
        });
        const d = await r.json();
        if (d && d.ok && instantClipModal) {
          if (instantClipQrWrap) instantClipQrWrap.innerHTML = d.qrSvg || "";
          if (instantClipDownloadLink) {
            instantClipDownloadLink.href = `${d.masteredMp4}${d.masteredMp4.includes("?") ? "&" : "?"}download=1`;
          }
          if (instantClipMetaText) {
            instantClipMetaText.textContent = `Mastered ${Number(d.duration || 26).toFixed(1)}s • -14 LUFS • ${d.captionsCount || 0} Whisper caption lines${d.hookText ? ` • Hook: "${d.hookText}"` : ""}`;
          }
          instantClipModal.style.display = "flex";
        }
      } catch (e) {}
      clipLast30Btn.disabled = false;
      clipLast30Btn.textContent = origLabel;
    });
  }

  if (closeInstantClipBtn && instantClipModal) {
    closeInstantClipBtn.addEventListener("click", () => { instantClipModal.style.display = "none"; });
  }

  // 10. 1-Click TikTok Shop Script Blueprints + Teleprompter Cue Tag Automation ([CAM:2], [PAD:5], [PIN:1])
  const SCRIPT_BLUEPRINTS = {
    hook_30s: [
      "[HOOK | CAM:1 | PAD:1] Stop buying tumblers that sweat all over your car console after twenty minutes.",
      "[PHYSICAL PROOF | CAM:2 | PAD:6] Look inside — solid ice after twenty-four hours in a ninety-degree studio.",
      "[FIT TEST | CAM:1] Tapered base drops straight into any standard cupholder with zero wobble.",
      "[SHOP CTA | CAM:1 | PAD:7] Tap the orange Shop Bag at the bottom left before the Flash Price runs out."
    ].join("\n"),
    compare_45s: [
      "[PROBLEM | CAM:1] Generic bottles leak the second they tip over in your gym bag.",
      "[SIDE-BY-SIDE | CAM:2 | PAD:3] Watch when I flip ours upside down and shake it — not a single drop.",
      "[VALUE MATH | CAM:1 | PAD:5] Grab the two-pack bundle today and unlock free twenty-four hour US shipping.",
      "[ACTION | CAM:1 | PAD:7] Comment A or B for your favorite color and tap the orange Shop Bag below."
    ].join("\n"),
    unbox_60s: [
      "[UNBOX HOOK | CAM:1 | PAD:1] Three reasons twenty thousand shoppers switched to this setup this month.",
      "[CLOSE-UP | CAM:2] First, triple-wall copper vacuum insulation keeps drinks ice-cold all day.",
      "[BONUS | CAM:2 | PAD:6] Second, every box includes the leakproof straw lid and silicone boot free.",
      "[GUARANTEE | CAM:1] Third, it ships in twenty-four hours from our US warehouse with free returns.",
      "[CLOSE | CAM:1 | PAD:7] Tap the orange Shop Bag below right now while inventory is still in stock."
    ].join("\n"),
    live_4m_loop: [
      "[0:00 HOOK | CAM:1 | PAD:1] Hold product in the clear demo zone — prove the number one benefit in ten seconds!",
      "[1:00 OBJECTION DEMO | CAM:2 | PAD:6] Switch to close-up proof — answer cupholder fit, leak test, and US shipping speed.",
      "[2:30 BUNDLE STACK | CAM:1 | PAD:2] Point to the Group Deal bar — two-pack unlocks extra savings plus free shipping!",
      "[3:30 FLASH RESET | CAM:1 | PAD:4] Final thirty seconds on the Flash Timer — tap the orange Shop Bag and hit Buy!"
    ].join("\n")
  };

  const scriptBlueprintSelect = document.getElementById("scriptBlueprintSelect");
  if (scriptBlueprintSelect) {
    scriptBlueprintSelect.addEventListener("change", () => {
      const key = scriptBlueprintSelect.value;
      const tpl = SCRIPT_BLUEPRINTS[key];
      if (!tpl) return;
      const ta = document.getElementById("customScriptTextarea");
      if (ta) ta.value = tpl;
      const saveBtn = document.getElementById("saveCustomScriptBtn");
      if (saveBtn) saveBtn.click();
      scriptBlueprintSelect.value = "";
    });
  }

  // Observe active teleprompter beat changes to execute [CAM:1/2/split/pip], [PAD:1..8], and [PIN:1..N] cue tags!
  let lastExecutedBeatTitle = "";
  const PAD_IDS_BY_NUM = ["spotlight", "group_deal", "ab_vote", "flash_timer", "bundle_math", "proof_badge", "cta_arrow", "up_next"];

  setInterval(() => {
    const activeBeatEl = document.querySelector("#scriptList .script-line.active .beat-pill-tag, #operatorScriptList .op-line-item.active");
    if (!activeBeatEl) return;
    const rawTag = (activeBeatEl.textContent || "").trim();
    if (!rawTag || rawTag === lastExecutedBeatTitle) return;
    lastExecutedBeatTitle = rawTag;

    const camM = rawTag.match(/\bCAM\s*:\s*(1|2|split|pip)\b/i);
    if (camM) {
      const map = { "1": "cam1", "2": "cam2", split: "split", pip: "pip" };
      const layout = map[camM[1].toLowerCase()];
      const b = document.querySelector(`[data-cam-layout="${layout}"]`);
      if (b) b.click();
    }

    const padM = rawTag.match(/\bPAD\s*:\s*([1-8])\b/i);
    if (padM && window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
      const wId = PAD_IDS_BY_NUM[parseInt(padM[1], 10) - 1];
      if (wId) window.xlStudioV2.setWidgetActive(wId, true);
    }

    const pinM = rawTag.match(/\bPIN\s*:\s*([0-9]{1,2})\b/i);
    if (pinM) {
      const targetSku = currentShopProducts.find((p) => String(p.index) === pinM[1]);
      if (targetSku) triggerShopBagAction("pin", targetSku.index, targetSku.title, targetSku.price);
    }
  }, 300);

  // ============================================================================
  // 11. INTERACTIVE WIDGET MOVE & RESIZE + MULTI-PROFILE PERSISTENCE ENGINE
  // ============================================================================
  const PROFILES_STORAGE_KEY = "xl_v31_profiles_store";
  const WIDGET_FIELD_IDS = [
    "wSpotlightBadgeInput",
    "wSpotlightInput",
    "wGroupLabelInput",
    "wGroupCountInput",
    "wGroupGoalInput",
    "wGroupOnCompleteSelect",
    "wVotePromptInput",
    "wVoteAInput",
    "wVoteBInput",
    "wVoteACountInput",
    "wVoteBCountInput",
    "wFlashLabelInput",
    "wFlashMinsInput",
    "wFlashSecsInput",
    "wBundleBadgeInput",
    "wBundleInput",
    "wProofTagInput",
    "wProofInput",
    "wProofDurSelect",
    "wCtaTargetSelect",
    "wCtaTextInput",
    "wCtaDurSelect",
    "wUpNextTagInput",
    "wUpNextInput",
    "widgetStackPosSelect"
  ];

  let widgetTransforms = {};
  let selectedWidgetKey = "spotlight";
  let stageHoverActive = false;
  let widgetDragState = null;
  let isApplyingProfile = false;
  let profileSaveTimer = null;

  let profilesStore = {
    activeProfileId: "default",
    profiles: [
      {
        id: "default",
        name: "Default Studio",
        widgetTransforms: {},
        widgetSettings: {},
        activeWidgets: [],
        studioPrefs: {}
      }
    ]
  };

  function resolveTransformKeyForWidgetId(wId) {
    if (wId === "cta_arrow") {
      const tgt = document.getElementById("wCtaTargetSelect")?.value || "bag";
      return `cta_arrow:${tgt}`;
    }
    return wId || "spotlight";
  }

  window.xlGetWidgetTransform = function (tKey) {
    const rec = widgetTransforms[tKey];
    if (!rec) return { dx: 0, dy: 0, scale: 1 };
    return {
      dx: Number(rec.dx) || 0,
      dy: Number(rec.dy) || 0,
      scale: Math.max(0.55, Math.min(1.65, Number(rec.scale) || 1))
    };
  };

  function setWidgetTransform(tKey, patch, skipSave = false) {
    if (!tKey) return;
    const prev = window.xlGetWidgetTransform(tKey);
    const next = {
      dx: patch.dx !== undefined ? Math.max(-440, Math.min(440, Math.round(Number(patch.dx) || 0))) : prev.dx,
      dy: patch.dy !== undefined ? Math.max(-820, Math.min(820, Math.round(Number(patch.dy) || 0))) : prev.dy,
      scale: patch.scale !== undefined ? Math.max(0.55, Math.min(1.65, Number(Number(patch.scale).toFixed(2)) || 1)) : prev.scale
    };
    widgetTransforms[tKey] = next;
    syncWidgetScaleSlidersUI();
    if (!skipSave) scheduleSaveActiveProfile();
  }

  function resetWidgetTransform(tKey) {
    if (!tKey) return;
    delete widgetTransforms[tKey];
    syncWidgetScaleSlidersUI();
    scheduleSaveActiveProfile();
  }

  const previewFrameEl = document.getElementById("previewFrame");
  const widgetTransformBox = document.getElementById("widgetTransformBox");
  const ezWidgetScaleRange = document.getElementById("ezWidgetScaleRange");
  const ezWidgetScaleVal = document.getElementById("ezWidgetScaleVal");
  const ezResetWidgetsLayoutBtn = document.getElementById("ezResetWidgetsLayoutBtn");
  const advWidgetScaleRange = document.getElementById("advWidgetScaleRange");
  const advWidgetScaleVal = document.getElementById("advWidgetScaleVal");
  const advResetWidgetPosBtn = document.getElementById("advResetWidgetPosBtn");

  function getActiveStagedTransformKey() {
    if (window.xlStudioV2 && typeof window.xlStudioV2.getStagedWidgetId === "function") {
      return resolveTransformKeyForWidgetId(window.xlStudioV2.getStagedWidgetId());
    }
    return selectedWidgetKey || "spotlight";
  }

  function syncWidgetScaleSlidersUI() {
    const advKey = getActiveStagedTransformKey();
    const advTf = window.xlGetWidgetTransform(advKey);
    const advPct = Math.round(advTf.scale * 100);
    if (advWidgetScaleRange && document.activeElement !== advWidgetScaleRange) {
      advWidgetScaleRange.value = String(advPct);
    }
    if (advWidgetScaleVal) advWidgetScaleVal.textContent = `${advPct}%`;

    const ezKey = selectedWidgetKey && window.xlLastWidgetBounds && window.xlLastWidgetBounds[selectedWidgetKey]
      ? selectedWidgetKey
      : "spotlight";
    const ezTf = window.xlGetWidgetTransform(ezKey);
    const ezPct = Math.round(ezTf.scale * 100);
    if (ezWidgetScaleRange && document.activeElement !== ezWidgetScaleRange) {
      ezWidgetScaleRange.value = String(ezPct);
    }
    if (ezWidgetScaleVal) ezWidgetScaleVal.textContent = `${ezPct}%`;
  }

  window.xlSyncWidgetTransformBoxDom = function () {
    if (!widgetTransformBox) return;
    const boundsMap = window.xlLastWidgetBounds || {};
    const keys = Object.keys(boundsMap);
    if (!keys.length) {
      widgetTransformBox.style.display = "none";
      return;
    }
    if (!boundsMap[selectedWidgetKey]) {
      selectedWidgetKey = keys[keys.length - 1];
    }
    const b = boundsMap[selectedWidgetKey];
    const shouldShow = Boolean(b && (stageHoverActive || widgetDragState));
    if (!shouldShow) {
      widgetTransformBox.style.display = "none";
      return;
    }
    widgetTransformBox.style.display = "block";
    widgetTransformBox.style.left = `${(b.x / 540) * 100}%`;
    widgetTransformBox.style.top = `${(b.y / 960) * 100}%`;
    widgetTransformBox.style.width = `${(b.w / 540) * 100}%`;
    widgetTransformBox.style.height = `${(b.h / 960) * 100}%`;
  };

  if (previewFrameEl) {
    previewFrameEl.addEventListener("mouseenter", () => {
      stageHoverActive = true;
      window.xlSyncWidgetTransformBoxDom();
    });
    previewFrameEl.addEventListener("mouseleave", () => {
      stageHoverActive = false;
      window.xlSyncWidgetTransformBoxDom();
    });

    // Capture-phase mousedown so active widgets on top of background layers grab pointer cleanly
    previewFrameEl.addEventListener(
      "mousedown",
      (e) => {
        if (e.target.closest("#liveHookBannerPreview") || e.target.closest("#widgetTransformBox") || e.target.closest("#layerTransformBox")) {
          return;
        }
        const boundsMap = window.xlLastWidgetBounds || {};
        const keys = Object.keys(boundsMap);
        if (!keys.length) return;
        const rect = previewFrameEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const lx = ((e.clientX - rect.left) / rect.width) * 540;
        const ly = ((e.clientY - rect.top) / rect.height) * 960;

        for (let i = keys.length - 1; i >= 0; i--) {
          const b = boundsMap[keys[i]];
          if (b && lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
            selectedWidgetKey = b.tKey;
            if (b.wId && b.wId !== "pinned_qa" && window.xlStudioV2 && typeof window.xlStudioV2.selectStagedPad === "function") {
              window.xlStudioV2.selectStagedPad(b.wId);
            }
            syncWidgetScaleSlidersUI();
            const curTf = window.xlGetWidgetTransform(b.tKey);
            widgetDragState = {
              mode: "move",
              tKey: b.tKey,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startDx: curTf.dx,
              startDy: curTf.dy,
              frameW: rect.width,
              frameH: rect.height
            };
            window.xlSyncWidgetTransformBoxDom();
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
          }
        }
      },
      true
    );

    previewFrameEl.addEventListener("dblclick", (e) => {
      const boundsMap = window.xlLastWidgetBounds || {};
      const keys = Object.keys(boundsMap);
      if (!keys.length) return;
      const rect = previewFrameEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const lx = ((e.clientX - rect.left) / rect.width) * 540;
      const ly = ((e.clientY - rect.top) / rect.height) * 960;
      for (let i = keys.length - 1; i >= 0; i--) {
        const b = boundsMap[keys[i]];
        if (b && lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
          resetWidgetTransform(b.tKey);
          e.preventDefault();
          return;
        }
      }
    });
  }

  if (widgetTransformBox && previewFrameEl) {
    widgetTransformBox.addEventListener("mousedown", (e) => {
      const boundsMap = window.xlLastWidgetBounds || {};
      const b = boundsMap[selectedWidgetKey];
      if (!b) return;
      const rect = previewFrameEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (b.wId && b.wId !== "pinned_qa" && window.xlStudioV2 && typeof window.xlStudioV2.selectStagedPad === "function") {
        window.xlStudioV2.selectStagedPad(b.wId);
      }
      const curTf = window.xlGetWidgetTransform(b.tKey);
      const corner = e.target.closest("[data-wresize-corner]");
      if (corner) {
        const centerClientX = rect.left + (b.cx / 540) * rect.width;
        const centerClientY = rect.top + (b.cy / 960) * rect.height;
        const startDist = Math.max(18, Math.hypot(e.clientX - centerClientX, e.clientY - centerClientY));
        widgetDragState = {
          mode: "resize",
          tKey: b.tKey,
          centerClientX,
          centerClientY,
          startDist,
          startScale: curTf.scale
        };
      } else {
        widgetDragState = {
          mode: "move",
          tKey: b.tKey,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startDx: curTf.dx,
          startDy: curTf.dy,
          frameW: rect.width,
          frameH: rect.height
        };
      }
      e.preventDefault();
      e.stopPropagation();
    });

    widgetTransformBox.addEventListener("dblclick", (e) => {
      if (selectedWidgetKey) resetWidgetTransform(selectedWidgetKey);
      e.preventDefault();
      e.stopPropagation();
    });

    widgetTransformBox.addEventListener(
      "wheel",
      (e) => {
        if (!selectedWidgetKey) return;
        e.preventDefault();
        const curTf = window.xlGetWidgetTransform(selectedWidgetKey);
        const step = e.deltaY < 0 ? 0.05 : -0.05;
        setWidgetTransform(selectedWidgetKey, { scale: curTf.scale + step });
      },
      { passive: false }
    );
  }

  window.addEventListener("mousemove", (e) => {
    if (!widgetDragState) return;
    if (widgetDragState.mode === "move") {
      const ddx = ((e.clientX - widgetDragState.startClientX) / widgetDragState.frameW) * 540;
      const ddy = ((e.clientY - widgetDragState.startClientY) / widgetDragState.frameH) * 960;
      setWidgetTransform(
        widgetDragState.tKey,
        {
          dx: widgetDragState.startDx + ddx,
          dy: widgetDragState.startDy + ddy
        },
        true
      );
    } else if (widgetDragState.mode === "resize") {
      const dist = Math.max(12, Math.hypot(e.clientX - widgetDragState.centerClientX, e.clientY - widgetDragState.centerClientY));
      const nextScale = widgetDragState.startScale * (dist / widgetDragState.startDist);
      setWidgetTransform(widgetDragState.tKey, { scale: nextScale }, true);
    }
  });

  window.addEventListener("mouseup", () => {
    if (widgetDragState) {
      widgetDragState = null;
      scheduleSaveActiveProfile();
      window.xlSyncWidgetTransformBoxDom();
    }
  });

  if (advWidgetScaleRange) {
    advWidgetScaleRange.addEventListener("input", () => {
      const tKey = getActiveStagedTransformKey();
      selectedWidgetKey = tKey;
      const sc = Number(advWidgetScaleRange.value) / 100;
      if (advWidgetScaleVal) advWidgetScaleVal.textContent = `${Math.round(sc * 100)}%`;
      setWidgetTransform(tKey, { scale: sc });
    });
  }
  if (advResetWidgetPosBtn) {
    advResetWidgetPosBtn.addEventListener("click", () => {
      resetWidgetTransform(getActiveStagedTransformKey());
    });
  }

  if (ezWidgetScaleRange) {
    ezWidgetScaleRange.addEventListener("input", () => {
      const sc = Number(ezWidgetScaleRange.value) / 100;
      if (ezWidgetScaleVal) ezWidgetScaleVal.textContent = `${Math.round(sc * 100)}%`;
      const boundsMap = window.xlLastWidgetBounds || {};
      if (selectedWidgetKey && boundsMap[selectedWidgetKey]) {
        setWidgetTransform(selectedWidgetKey, { scale: sc });
      } else {
        ["spotlight", "group_deal", "flash_timer", "cta_arrow:bag"].forEach((k) => {
          setWidgetTransform(k, { scale: sc }, true);
        });
        scheduleSaveActiveProfile();
      }
    });
  }
  if (ezResetWidgetsLayoutBtn) {
    ezResetWidgetsLayoutBtn.addEventListener("click", () => {
      ["spotlight", "group_deal", "flash_timer", "cta_arrow:bag", "cta_arrow:card", "cta_arrow:follow", "cta_arrow:flash_bag"].forEach((k) => {
        delete widgetTransforms[k];
      });
      syncWidgetScaleSlidersUI();
      scheduleSaveActiveProfile();
    });
  }

  // Keep scale slider synced when clicking any MIDI pad or changing Action Pointer target
  document.querySelectorAll("[data-pad-select], #wCtaTargetSelect").forEach((el) => {
    el.addEventListener("click", () => setTimeout(syncWidgetScaleSlidersUI, 20));
    el.addEventListener("change", () => setTimeout(syncWidgetScaleSlidersUI, 20));
  });

  // Multi-Profile Snapshot Capture, Apply & Disk/LocalStorage Sync
  const studioProfileSelect = document.getElementById("studioProfileSelect");
  const newStudioProfileBtn = document.getElementById("newStudioProfileBtn");
  const deleteStudioProfileBtn = document.getElementById("deleteStudioProfileBtn");
  const newStudioProfileForm = document.getElementById("newStudioProfileForm");
  const newStudioProfileInput = document.getElementById("newStudioProfileInput");
  const cancelNewProfileBtn = document.getElementById("cancelNewProfileBtn");

  function captureCurrentProfileSnapshot(existingId, existingName) {
    const settings = {};
    WIDGET_FIELD_IDS.forEach((fid) => {
      const el = document.getElementById(fid);
      if (el) settings[fid] = el.value;
    });
    const curActive = window.xlStudioV2 && typeof window.xlStudioV2.getActiveWidgets === "function"
      ? window.xlStudioV2.getActiveWidgets().filter((w) => {
          if (w === "cta_arrow") return document.getElementById("wCtaDurSelect")?.value === "0";
          if (w === "proof_badge") return document.getElementById("wProofDurSelect")?.value === "0";
          return true;
        })
      : [];
    const camTiltEl = document.getElementById("camTiltRange");
    const autoFlashEl = document.getElementById("wGroupAutoFlashCheck");
    let savedModuleLayout = null;
    try {
      const lKey = (window.xlWorkspaceLayout && window.xlWorkspaceLayout.storageKey) || "xl_tiktok_live_studio_layout_v33";
      const rawL = localStorage.getItem(lKey);
      if (rawL) savedModuleLayout = JSON.parse(rawL);
    } catch (e) {}
    const gamesSnap = window.xlLiveGames && typeof window.xlLiveGames.exportSnapshot === "function"
      ? window.xlLiveGames.exportSnapshot()
      : null;
    const sfxSnap = window.xlCelebrationSfx && typeof window.xlCelebrationSfx.getStats === "function"
      ? window.xlCelebrationSfx.getStats()
      : null;
    const camAudioSnap = window.xlCamAudioPro && typeof window.xlCamAudioPro.exportProfileConfig === "function"
      ? window.xlCamAudioPro.exportProfileConfig()
      : null;
    return {
      id: existingId || "default",
      name: existingName || "Default Studio",
      widgetTransforms: JSON.parse(JSON.stringify(widgetTransforms || {})),
      widgetSettings: settings,
      activeWidgets: curActive,
      moduleLayout: savedModuleLayout,
      gamesSnapshot: gamesSnap,
      sfxSettings: sfxSnap,
      camAudioSettings: camAudioSnap,
      studioPrefs: {
        uiLevel,
        camTilt: camTiltEl ? camTiltEl.value : "0",
        musicSource: realMusicSelect ? realMusicSelect.value : "off",
        groupAutoFlashShop: Boolean(autoFlashEl && autoFlashEl.checked)
      },
      updatedAt: Date.now()
    };
  }

  window.xlPersistGamesToProfile = function () {
    scheduleSaveActiveProfile();
  };

  function applyProfileSnapshotToUI(prof, opts = {}) {
    if (!prof) return;
    const isBootHydration = Boolean(opts && opts.isBootHydration);
    isApplyingProfile = true;
    try {
      widgetTransforms = JSON.parse(JSON.stringify(prof.widgetTransforms || {}));
      if (prof.gamesSnapshot && window.xlLiveGames && typeof window.xlLiveGames.importSnapshot === "function") {
        window.xlLiveGames.importSnapshot(prof.gamesSnapshot, { isBootHydration });
      }
      if (prof.sfxSettings && window.xlCelebrationSfx) {
        if (prof.sfxSettings.sfxVolumePct !== undefined) window.xlCelebrationSfx.setVolume(prof.sfxSettings.sfxVolumePct);
        if (prof.sfxSettings.defaultPreset) window.xlCelebrationSfx.setPreset(prof.sfxSettings.defaultPreset);
        if (prof.sfxSettings.milestoneTicksEnabled !== undefined) window.xlCelebrationSfx.setMilestoneTicks(prof.sfxSettings.milestoneTicksEnabled);
      }
      if (prof.camAudioSettings && window.xlCamAudioPro && typeof window.xlCamAudioPro.importProfileConfig === "function") {
        window.xlCamAudioPro.importProfileConfig(prof.camAudioSettings);
      }
      const ws = prof.widgetSettings || {};
      WIDGET_FIELD_IDS.forEach((fid) => {
        if (ws[fid] !== undefined) {
          const el = document.getElementById(fid);
          if (el) {
            el.value = ws[fid];
            el.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }
      });
      if (ws.wGroupCountInput !== undefined || ws.wGroupGoalInput !== undefined) {
        const cnt = isBootHydration ? 0 : Math.max(0, parseInt(ws.wGroupCountInput ?? "0", 10) || 0);
        const goal = Math.max(1, parseInt(ws.wGroupGoalInput ?? "25", 10) || 25);
        if (window.xlStudioV2 && typeof window.xlStudioV2.setGroupDealCustom === "function") {
          window.xlStudioV2.setGroupDealCustom(cnt, goal);
        }
      }
      if (ws.wVoteACountInput !== undefined || ws.wVoteBCountInput !== undefined) {
        const va = isBootHydration ? 0 : Math.max(0, parseInt(ws.wVoteACountInput ?? "0", 10) || 0);
        const vb = isBootHydration ? 0 : Math.max(0, parseInt(ws.wVoteBCountInput ?? "0", 10) || 0);
        if (window.xlStudioV2 && typeof window.xlStudioV2.setVoteCustom === "function") {
          window.xlStudioV2.setVoteCustom(va, vb);
        }
      }
      // On boot, Stream Pads ALWAYS start Off Air (0 / 2 ON AIR) while keeping all text/positions staged!
      if (window.xlStudioV2 && typeof window.xlStudioV2.setActiveWidgets === "function") {
        window.xlStudioV2.setActiveWidgets(isBootHydration ? [] : (Array.isArray(prof.activeWidgets) ? prof.activeWidgets : []));
      }
      if (prof.studioPrefs) {
        if (prof.studioPrefs.uiLevel === "ez" || prof.studioPrefs.uiLevel === "advanced") {
          applyUiLevel(prof.studioPrefs.uiLevel);
        }
        const tiltEl = document.getElementById("camTiltRange");
        if (tiltEl && prof.studioPrefs.camTilt !== undefined) {
          tiltEl.value = String(prof.studioPrefs.camTilt);
          tiltEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (prof.studioPrefs.groupAutoFlashShop !== undefined) {
          const afOn = Boolean(prof.studioPrefs.groupAutoFlashShop);
          if (wGroupAutoFlashCheck) wGroupAutoFlashCheck.checked = afOn;
          if (ezGroupAutoFlashCheck) ezGroupAutoFlashCheck.checked = afOn;
        }
      }
      if (prof.moduleLayout && typeof prof.moduleLayout === "object" && window.xlWorkspaceLayout) {
        try {
          localStorage.setItem(window.xlWorkspaceLayout.storageKey, JSON.stringify(prof.moduleLayout));
          window.xlWorkspaceLayout.restore();
        } catch (e) {}
      }
      syncWidgetScaleSlidersUI();
    } finally {
      isApplyingProfile = false;
    }
  }

  function renderProfileSelectOptions() {
    if (!studioProfileSelect) return;
    studioProfileSelect.innerHTML = profilesStore.profiles
      .map((p) => `<option value="${esc(p.id)}" ${p.id === profilesStore.activeProfileId ? "selected" : ""}>${esc(p.name)}</option>`)
      .join("");
    if (deleteStudioProfileBtn) {
      deleteStudioProfileBtn.textContent = profilesStore.activeProfileId === "default" ? "Reset" : "Del";
      deleteStudioProfileBtn.title =
        profilesStore.activeProfileId === "default"
          ? "Reset Default Studio profile to factory defaults"
          : "Delete selected custom profile";
    }
  }

  function flushPersistProfilesStore() {
    if (isApplyingProfile) return;
    const idx = profilesStore.profiles.findIndex((p) => p.id === profilesStore.activeProfileId);
    if (idx !== -1) {
      profilesStore.profiles[idx] = captureCurrentProfileSnapshot(
        profilesStore.profiles[idx].id,
        profilesStore.profiles[idx].name
      );
    } else if (profilesStore.profiles.length > 0) {
      profilesStore.activeProfileId = profilesStore.profiles[0].id;
    }
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profilesStore));
    } catch (e) {}
    fetch(`${baseHost}/studio-profiles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profilesStore)
    }).catch(() => {});
  }

  function scheduleSaveActiveProfile() {
    if (isApplyingProfile) return;
    if (profileSaveTimer) clearTimeout(profileSaveTimer);
    profileSaveTimer = setTimeout(flushPersistProfilesStore, 300);
  }

  function createNewStudioProfile(rawName) {
    const cleanName = String(rawName || "").trim().slice(0, 40);
    if (!cleanName) return null;
    flushPersistProfilesStore();
    const newId = `prof_${Date.now().toString(36)}`;
    const snap = captureCurrentProfileSnapshot(newId, cleanName);
    profilesStore.profiles.push(snap);
    profilesStore.activeProfileId = newId;
    renderProfileSelectOptions();
    flushPersistProfilesStore();
    return snap;
  }

  function switchStudioProfile(targetId) {
    const found = profilesStore.profiles.find((p) => p.id === targetId);
    if (!found) return false;
    flushPersistProfilesStore();
    profilesStore.activeProfileId = found.id;
    applyProfileSnapshotToUI(found);
    renderProfileSelectOptions();
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profilesStore));
    } catch (e) {}
    fetch(`${baseHost}/studio-profiles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profilesStore)
    }).catch(() => {});
    return true;
  }

  if (studioProfileSelect) {
    studioProfileSelect.addEventListener("change", () => {
      switchStudioProfile(studioProfileSelect.value);
    });
  }

  if (newStudioProfileBtn && newStudioProfileForm) {
    newStudioProfileBtn.addEventListener("click", () => {
      const open = newStudioProfileForm.style.display === "grid";
      newStudioProfileForm.style.display = open ? "none" : "grid";
      if (!open && newStudioProfileInput) {
        newStudioProfileInput.value = "";
        newStudioProfileInput.focus();
      }
    });
  }
  if (cancelNewProfileBtn && newStudioProfileForm) {
    cancelNewProfileBtn.addEventListener("click", () => {
      newStudioProfileForm.style.display = "none";
    });
  }
  if (newStudioProfileForm) {
    newStudioProfileForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = newStudioProfileInput ? newStudioProfileInput.value.trim() : "";
      if (!val) return;
      createNewStudioProfile(val);
      if (newStudioProfileInput) newStudioProfileInput.value = "";
      newStudioProfileForm.style.display = "none";
    });
  }

  if (deleteStudioProfileBtn) {
    deleteStudioProfileBtn.addEventListener("click", () => {
      if (profilesStore.activeProfileId === "default") {
        if (!window.confirm("Reset the Default Studio profile layout and active overlays?")) return;
        // Reset Default Studio profile cleanly
        widgetTransforms = {};
        if (window.xlStudioV2 && typeof window.xlStudioV2.setActiveWidgets === "function") {
          window.xlStudioV2.setActiveWidgets([]);
        }
        syncWidgetScaleSlidersUI();
        flushPersistProfilesStore();
        return;
      }
      const activeProf = profilesStore.profiles.find((p) => p.id === profilesStore.activeProfileId);
      if (!window.confirm(`Delete studio profile "${activeProf ? activeProf.name : "selected"}"?`)) return;
      profilesStore.profiles = profilesStore.profiles.filter((p) => p.id !== profilesStore.activeProfileId);
      if (!profilesStore.profiles.length) {
        profilesStore.profiles.push(captureCurrentProfileSnapshot("default", "Default Studio"));
      }
      profilesStore.activeProfileId = profilesStore.profiles[0].id;
      applyProfileSnapshotToUI(profilesStore.profiles[0]);
      renderProfileSelectOptions();
      flushPersistProfilesStore();
    });
  }

  // Auto-save whenever any widget field, pad toggle, or UI level changes
  WIDGET_FIELD_IDS.concat(["ezSpotlightInput", "ezGroupGoalInput", "ezFlashMinsInput", "ezCtaTextInput", "camTiltRange", "wGroupAutoFlashCheck", "ezGroupAutoFlashCheck"]).forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", scheduleSaveActiveProfile);
    el.addEventListener("change", scheduleSaveActiveProfile);
  });
  document.querySelectorAll("[data-toggle-widget], [data-ez-toggle-widget], #stagingTakeLiveBtn, [data-ui-level-btn]").forEach((btn) => {
    btn.addEventListener("click", () => setTimeout(scheduleSaveActiveProfile, 40));
  });
  window.addEventListener("beforeunload", flushPersistProfilesStore);

  // Hydrate saved profiles on boot (LocalStorage immediately, then Disk JSON fallback/sync)
  (function initHydrateProfiles() {
    // One-time v3.5.1 clean-boot migration: purge leftover E2E test profile & stale Camera-Off flag
    try {
      if (!localStorage.getItem("xl_clean_boot_migrated_v351b")) {
        if (localStorage.getItem("xl_preferred_video_id") === "__none__") {
          localStorage.removeItem("xl_preferred_video_id");
        }
        localStorage.removeItem("xl_preferred_sink_id");
        const rawOld = localStorage.getItem(PROFILES_STORAGE_KEY);
        if (rawOld) {
          const pOld = JSON.parse(rawOld);
          if (pOld && Array.isArray(pOld.profiles)) {
            pOld.profiles = pOld.profiles.filter((x) => x && x.id !== "prof_mx57li8l");
            pOld.profiles.forEach((p) => {
              p.activeWidgets = [];
              if (p.gamesSnapshot) p.gamesSnapshot.activeGameId = "";
              if (p.moduleLayout && p.moduleLayout.modules && p.moduleLayout.modules["module-studio-profiles"]) {
                p.moduleLayout.modules["module-studio-profiles"].collapsed = false;
              }
            });
            if (!pOld.profiles.some((x) => x.id === pOld.activeProfileId)) {
              pOld.activeProfileId = "default";
            }
            localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(pOld));
          }
        }
        localStorage.setItem("xl_clean_boot_migrated_v351b", "1");
      }
    } catch (e) {}

    let hydratedLocal = false;
    try {
      const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
          profilesStore = parsed;
          const act = profilesStore.profiles.find((p) => p.id === profilesStore.activeProfileId) || profilesStore.profiles[0];
          profilesStore.activeProfileId = act.id;
          applyProfileSnapshotToUI(act, { isBootHydration: true });
          renderProfileSelectOptions();
          hydratedLocal = true;
        }
      }
    } catch (e) {}

    fetch(`${baseHost}/studio-profiles`)
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.profiles) && d.profiles.length > 0) {
          if (!hydratedLocal || (d.updatedAt && (!profilesStore.updatedAt || d.updatedAt > profilesStore.updatedAt))) {
            profilesStore = {
              activeProfileId: d.activeProfileId || d.profiles[0].id,
              profiles: d.profiles,
              updatedAt: d.updatedAt
            };
            const act = profilesStore.profiles.find((p) => p.id === profilesStore.activeProfileId) || profilesStore.profiles[0];
            profilesStore.activeProfileId = act.id;
            applyProfileSnapshotToUI(act, { isBootHydration: true });
            renderProfileSelectOptions();
          }
        } else {
          // Initialize default snapshot onto disk
          renderProfileSelectOptions();
          flushPersistProfilesStore();
        }
      })
      .catch(() => {
        renderProfileSelectOptions();
      });
  })();

  // Expose v3/v3.1 test helpers
  window.xlStudioV3 = {
    setUiLevel: applyUiLevel,
    getUiLevel: () => uiLevel,
    switchCommerceTab,
    activateSceneSlot,
    isBrbActive: () => activeSlateMode !== "none",
    toggleBrbSlate: () => activateSceneSlot(activeSceneId === "s4" ? "s1" : "s4"),
    triggerShopBagAction,
    addLocalShopSku,
    getShopProducts: () => currentShopProducts.slice(),
    getLastPinAtMs: () => lastShopPinAtMs,
    getLatestTelemetry: () => Object.assign({}, latestTelemetrySnapshot),
    isKeylessActive: () => keylessSessionActive,
    getVcamState: () => {
      if (vcamPeerConn && vcamPeerConn.connectionState === "connected") return "linked";
      if (keylessSessionActive) return "waiting";
      return "off";
    },
    runModalSpeedProbe,
    setWidgetTransform,
    resetWidgetTransform,
    getWidgetTransform: window.xlGetWidgetTransform,
    getWidgetBounds: () => JSON.parse(JSON.stringify(window.xlLastWidgetBounds || {})),
    createProfile: createNewStudioProfile,
    switchProfile: switchStudioProfile,
    getProfilesStore: () => JSON.parse(JSON.stringify(profilesStore)),
    loadBlueprint: (k) => {
      if (!scriptBlueprintSelect) return;
      scriptBlueprintSelect.value = k;
      scriptBlueprintSelect.dispatchEvent(new Event("change"));
    }
  };
})();
