(function () {
  "use strict";

  const STORAGE_KEY = "mygo_hkg09_receipt";
  const cfg = window.SITE_CONFIG;
  if (!cfg) {
    return;
  }

  const selectedIds = new Set();
  const flippedIds = new Set();
  let lightboxState = { itemId: null, side: "front" };
  let latestReceipt = null;

  const qs = (sel) => document.querySelector(sel);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  };

  function getItemById(id) {
    return cfg.items.find((item) => item.id === id);
  }

  function generateReceiptCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 4; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return "HKG09-" + suffix;
  }

  function hydrateMetadata() {
    const eventTitle = qs("#hero-event-title");
    const eventSubtitle = qs("#hero-event-subtitle");
    const coords = qs("#hero-coords");
    const heroOrg = qs("#hero-organizer");
    const footerOrg = qs("#footer-organizer");
    const orgNote = qs("#organizer-note");

    if (eventTitle && cfg.eventTitle) eventTitle.textContent = cfg.eventTitle;
    if (eventSubtitle && cfg.eventSubtitle) eventSubtitle.textContent = cfg.eventSubtitle;
    if (coords && cfg.coordinates) coords.textContent = cfg.coordinates;
    if (heroOrg && cfg.organizer) heroOrg.textContent = cfg.organizer;
    if (footerOrg && cfg.organizer) footerOrg.textContent = cfg.organizer;
    if (orgNote && cfg.organizerContactNote) orgNote.textContent = cfg.organizerContactNote;
  }

  function renderBarcode() {
    const container = qs("#footer-barcode");
    if (!container) return;
    const widths = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 3, 1, 2, 4, 1, 1, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 4, 1, 2, 1, 3, 2, 1, 1, 2, 3];
    widths.forEach((w, i) => {
      const bar = document.createElement("i");
      bar.style.width = w + "px";
      if (i % 2 === 1) bar.style.background = "transparent";
      container.appendChild(bar);
    });
  }

  function renderMeetupSlots() {
    const select = qs("#input-slot");
    if (!select) return;
    select.innerHTML = "";
    (cfg.meetupSlots || []).forEach((slot) => {
      const opt = el("option", "", slot);
      opt.value = slot;
      select.appendChild(opt);
    });
  }

  function renderGallery() {
    const grid = qs("#ticket-grid");
    if (!grid) return;
    grid.innerHTML = "";

    cfg.items.forEach((item) => {
      const card = el("article", "ticket-card");
      card.dataset.itemId = item.id;
      card.setAttribute("role", "listitem");

      // Header row
      const head = el("div", "card-head");
      const idWrap = el("div", "card-identity");
      const dot = el("span", "member-dot");
      dot.style.backgroundColor = item.memberColor;
      const textWrap = el("div");
      textWrap.appendChild(el("h3", "card-name", item.name));
      textWrap.appendChild(el("p", "card-romaji mono", item.romaji));
      idWrap.appendChild(dot);
      idWrap.appendChild(textWrap);

      const badge = el("span", "status-badge " + item.status, item.statusLabel);
      head.appendChild(idWrap);
      head.appendChild(badge);
      card.appendChild(head);

      // 3D Flip Stage
      const flipStage = el("button", "flip-stage");
      flipStage.type = "button";
      flipStage.dataset.flipFor = item.id;
      flipStage.setAttribute("aria-label", item.name + " 票根，点击翻转查看背面");
      flipStage.setAttribute("aria-pressed", "false");

      const flipInner = el("div", "flip-inner");

      const frontFace = el("div", "flip-face front");
      const frontImg = document.createElement("img");
      frontImg.src = item.frontImg;
      frontImg.alt = item.name + " PCB 票根正面";
      frontImg.loading = "eager";
      frontFace.appendChild(frontImg);
      frontFace.appendChild(el("span", "face-pill mono", "FRONT"));
      frontFace.appendChild(el("span", "finish-pill", item.finish));

      const backFace = el("div", "flip-face back");
      const backImg = document.createElement("img");
      backImg.src = item.backImg;
      backImg.alt = item.name + " PCB 票根背面";
      backImg.loading = "eager";
      backFace.appendChild(backImg);
      backFace.appendChild(el("span", "face-pill mono", "BACK"));
      backFace.appendChild(el("span", "finish-pill", item.finish));

      flipInner.appendChild(frontFace);
      flipInner.appendChild(backFace);
      flipStage.appendChild(flipInner);
      flipStage.addEventListener("click", () => toggleFlip(item.id));
      card.appendChild(flipStage);

      // Description
      card.appendChild(el("p", "card-desc", item.desc));

      // Action buttons
      const actions = el("div", "card-actions");

      const flipBtn = el("button", "mini-btn", "翻看背面");
      flipBtn.type = "button";
      flipBtn.dataset.flipBtn = item.id;
      flipBtn.addEventListener("click", () => toggleFlip(item.id));

      const zoomBtn = el("button", "mini-btn", "放大查看");
      zoomBtn.type = "button";
      zoomBtn.addEventListener("click", () => {
        const side = flippedIds.has(item.id) ? "back" : "front";
        openLightbox(item.id, side);
      });

      const selectBtn = el("button", "select-toggle-btn");
      selectBtn.type = "button";
      selectBtn.dataset.selectBtn = item.id;
      if (item.status === "soldout") {
        selectBtn.disabled = true;
        selectBtn.textContent = "已换完";
      } else {
        selectBtn.textContent = "选入互换单";
        selectBtn.addEventListener("click", () => toggleSelect(item.id));
      }

      actions.appendChild(flipBtn);
      actions.appendChild(zoomBtn);
      actions.appendChild(selectBtn);
      card.appendChild(actions);

      grid.appendChild(card);
    });
  }

  function renderFormChips() {
    const container = qs("#item-chips");
    if (!container) return;
    container.innerHTML = "";

    cfg.items.forEach((item) => {
      const label = el("label", "chip-option");
      label.dataset.chipFor = item.id;
      if (item.status === "soldout") label.classList.add("is-disabled");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = "items";
      checkbox.value = item.id;
      checkbox.disabled = item.status === "soldout";
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selectedIds.add(item.id);
        } else {
          selectedIds.delete(item.id);
        }
        syncSelectionUI();
        clearError("err-items");
      });

      const textWrap = el("span", "chip-text");
      textWrap.appendChild(el("span", "chip-name", item.name));
      textWrap.appendChild(el("span", "chip-meta", item.finish + " · " + item.statusLabel));

      label.appendChild(checkbox);
      label.appendChild(textWrap);
      container.appendChild(label);
    });
  }

  function toggleFlip(itemId) {
    if (flippedIds.has(itemId)) {
      flippedIds.delete(itemId);
    } else {
      flippedIds.add(itemId);
    }
    const isFlipped = flippedIds.has(itemId);
    const stage = qs('[data-flip-for="' + itemId + '"]');
    const btn = qs('[data-flip-btn="' + itemId + '"]');
    const item = getItemById(itemId);
    if (stage) {
      stage.classList.toggle("is-flipped", isFlipped);
      stage.setAttribute("aria-pressed", isFlipped ? "true" : "false");
      if (item) {
        stage.setAttribute(
          "aria-label",
          item.name + " 票根（当前显示" + (isFlipped ? "背面" : "正面") + "），点击翻转"
        );
      }
    }
    if (btn) {
      btn.textContent = isFlipped ? "翻看正面" : "翻看背面";
    }
  }

  function toggleSelect(itemId) {
    const item = getItemById(itemId);
    if (!item || item.status === "soldout") return;
    if (selectedIds.has(itemId)) {
      selectedIds.delete(itemId);
    } else {
      selectedIds.add(itemId);
    }
    syncSelectionUI();
    clearError("err-items");
  }

  function syncSelectionUI() {
    cfg.items.forEach((item) => {
      const checked = selectedIds.has(item.id);
      const card = qs('.ticket-card[data-item-id="' + item.id + '"]');
      const selectBtn = qs('[data-select-btn="' + item.id + '"]');
      const chip = qs('[data-chip-for="' + item.id + '"]');
      const checkbox = chip ? chip.querySelector('input[type="checkbox"]') : null;

      if (card) card.classList.toggle("is-selected", checked);
      if (selectBtn && item.status !== "soldout") {
        selectBtn.classList.toggle("is-selected", checked);
        selectBtn.textContent = checked ? "✓ 已选入互换单" : "选入互换单";
        selectBtn.setAttribute("aria-pressed", checked ? "true" : "false");
      }
      if (chip) chip.classList.toggle("is-checked", checked);
      if (checkbox) checkbox.checked = checked;
    });
  }

  /* Lightbox */
  function openLightbox(itemId, side) {
    const item = getItemById(itemId);
    if (!item) return;
    lightboxState = { itemId, side: side === "back" ? "back" : "front" };
    updateLightbox();
    const modal = qs("#lightbox");
    if (modal) {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }
  }

  function updateLightbox() {
    const item = getItemById(lightboxState.itemId);
    if (!item) return;
    const isBack = lightboxState.side === "back";
    const img = qs("#lightbox-img");
    const title = qs("#lightbox-title");
    const sub = qs("#lightbox-subtitle");
    const frontBtn = qs("#lightbox-front-btn");
    const backBtn = qs("#lightbox-back-btn");

    if (img) {
      img.src = isBack ? item.backImg : item.frontImg;
      img.alt = item.name + " PCB 票根" + (isBack ? "背面" : "正面") + "大图";
    }
    if (title) title.textContent = item.name + "（" + (isBack ? "背面" : "正面") + "）";
    if (sub) sub.textContent = item.romaji + " · " + item.finish;
    if (frontBtn) frontBtn.classList.toggle("is-active", !isBack);
    if (backBtn) backBtn.classList.toggle("is-active", isBack);
  }

  function closeLightbox() {
    const modal = qs("#lightbox");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
  }

  /* Validation */
  function showError(id, msg) {
    const node = qs("#" + id);
    if (!node) return;
    node.textContent = msg;
    node.hidden = false;
  }

  function clearError(id) {
    const node = qs("#" + id);
    if (!node) return;
    node.textContent = "";
    node.hidden = true;
  }

  function showFormStatus(msg) {
    const box = qs("#form-status");
    if (!box) return;
    box.textContent = msg;
    box.hidden = !msg;
  }

  function formatReceiptText(receipt) {
    return [
      "【港GO 无料互换登记】",
      "编号：" + receipt.code,
      "想换款式：" + receipt.itemNames.join("、"),
      "圈名 / CN：" + receipt.cn,
      "联系方式：" + receipt.contactPlatform + " " + receipt.contactId,
      "交换无料：" + receipt.offerItem,
      "预计面交：" + receipt.meetupSlot,
      receipt.notes ? "备注：" + receipt.notes : "",
      "时间：" + receipt.submittedAt
    ].filter(Boolean).join("\n");
  }

  function buildIssueFallbackUrl(receipt) {
    const repo = cfg.githubRepo || "Matey-ace/mygo-hkg-muryo";
    const title = "[无料互换] " + receipt.cn + " - " + receipt.itemNames.join("/");
    // Omit private contact ID from pre-filled public GitHub Issue URL
    const body = [
      "编号：" + receipt.code,
      "想换款式：" + receipt.itemNames.join("、"),
      "圈名 / CN：" + receipt.cn,
      "联系平台：" + receipt.contactPlatform,
      "联系方式：（请在此填写便于联系的方式，注意 GitHub Issue 为公开页面）",
      "准备互换的无料：" + receipt.offerItem,
      "预计面交时间：" + receipt.meetupSlot,
      receipt.notes ? "备注：" + receipt.notes : ""
    ].filter(Boolean).join("\n");
    return (
      "https://github.com/" +
      repo +
      "/issues/new?title=" +
      encodeURIComponent(title) +
      "&body=" +
      encodeURIComponent(body)
    );
  }

  function renderReceipt(receipt, mode, detailMsg) {
    latestReceipt = receipt;
    const form = qs("#exchange-form");
    const box = qs("#receipt");
    const kicker = qs("#receipt-status-kicker");
    const title = qs("#receipt-title");
    const code = qs("#receipt-code");
    const message = qs("#receipt-message");
    const details = qs("#receipt-details");
    const issueLink = qs("#issue-fallback-link");
    const issueWarn = qs("#issue-warning");

    if (!box || !details) return;

    const isFallback = mode === "fallback";
    box.classList.toggle("is-fallback", isFallback);

    if (kicker) kicker.textContent = isFallback ? "SAVED LOCALLY · NEED MANUAL SEND" : "REGISTRATION LOGGED";
    if (title) title.textContent = isFallback ? "在线通道暂未连通，已为你生成登记票根" : "已收到你的互换登记";
    if (code) code.textContent = receipt.code;
    if (message) {
      message.textContent =
        detailMsg ||
        "登记信息已发送给 " + cfg.organizer + "。你可以截图保存本票根，或点击下方按钮复制文本留档。";
    }

    details.innerHTML = "";
    const rows = [
      ["想换款式", receipt.itemNames.join("、"), true],
      ["圈名 / CN", receipt.cn, false],
      ["联系方式", receipt.contactPlatform + " · " + receipt.contactId, false],
      ["交换无料", receipt.offerItem, true],
      ["预计面交", receipt.meetupSlot, true]
    ];
    if (receipt.notes) rows.push(["备注", receipt.notes, true]);
    rows.push(["提交时间", receipt.submittedAt, true]);

    rows.forEach(([label, val, full]) => {
      const wrap = document.createElement("div");
      if (full) wrap.className = "full-span";
      wrap.appendChild(el("dt", "", label));
      wrap.appendChild(el("dd", "", val));
      details.appendChild(wrap);
    });

    if (issueLink && issueWarn) {
      if (isFallback) {
        issueLink.href = buildIssueFallbackUrl(receipt);
        issueLink.hidden = false;
        issueWarn.hidden = false;
      } else {
        issueLink.hidden = true;
        issueWarn.hidden = true;
      }
    }

    if (form) form.hidden = true;
    box.hidden = false;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function saveReceiptLocally(receipt) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(receipt));
    } catch (_err) {
      // ignore storage quota errors
    }
  }

  function loadPreviousReceipt() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.code ? parsed : null;
    } catch (_err) {
      return null;
    }
  }

  async function submitToBackend(receipt) {
    const useWebhook = Boolean(cfg.webhookUrl && cfg.webhookUrl.trim());
    const endpoint = useWebhook
      ? cfg.webhookUrl.trim()
      : "https://formsubmit.co/ajax/" + encodeURIComponent(cfg.formSubmitEmail);

    const payload = useWebhook
      ? receipt
      : {
          _subject: "[港GO无料互换] " + receipt.cn + " - " + receipt.itemNames.join("/"),
          _template: "table",
          _captcha: "false",
          编号: receipt.code,
          想换款式: receipt.itemNames.join("、"),
          圈名CN: receipt.cn,
          联系平台: receipt.contactPlatform,
          联系方式: receipt.contactId,
          准备互换的无料: receipt.offerItem,
          预计面交时间: receipt.meetupSlot,
          备注: receipt.notes || "无",
          提交时间: receipt.submittedAt
        };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    });

    let body = null;
    try {
      body = await res.json();
    } catch (_err) {
      body = null;
    }

    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }
    if (!useWebhook && body && String(body.success).toLowerCase() === "false") {
      throw new Error(body.message || "FormSubmit 返回未成功状态");
    }
    return { body, usedWebhook: useWebhook };
  }

  function bindForm() {
    const form = qs("#exchange-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      showFormStatus("");
      ["err-items", "err-cn", "err-slot", "err-contact", "err-offer"].forEach(clearError);

      // Honeypot check
      const honey = form.elements._honey ? form.elements._honey.value.trim() : "";
      if (honey) return;

      const items = Array.from(selectedIds)
        .map((id) => getItemById(id))
        .filter(Boolean);
      const cn = form.elements.cn.value.trim();
      const meetupSlot = form.elements.meetupSlot.value.trim();
      const contactPlatform = form.elements.contactPlatform.value.trim();
      const contactId = form.elements.contactId.value.trim();
      const offerItem = form.elements.offerItem.value.trim();
      const notes = form.elements.notes.value.trim();

      let valid = true;
      if (items.length === 0) {
        showError("err-items", "请至少选择一款想要互换的票根。");
        valid = false;
      }
      if (!cn) {
        showError("err-cn", "请填写你的圈名 / CN。");
        valid = false;
      }
      if (!meetupSlot) {
        showError("err-slot", "请选择预计面交时间。");
        valid = false;
      }
      if (!contactId) {
        showError("err-contact", "请填写对应的联系方式账号或 ID。");
        valid = false;
      }
      if (!offerItem) {
        showError("err-offer", "请简单写明你准备拿来互换的无料。");
        valid = false;
      }
      if (!valid) {
        showFormStatus("请先补全标红的必填项再提交。");
        return;
      }

      const receipt = {
        code: generateReceiptCode(),
        itemIds: items.map((i) => i.id),
        itemNames: items.map((i) => i.name),
        cn,
        contactPlatform,
        contactId,
        offerItem,
        meetupSlot,
        notes,
        submittedAt: new Date().toLocaleString("zh-CN", { hour12: false })
      };

      const submitBtn = qs("#submit-btn");
      const labelNode = submitBtn ? submitBtn.querySelector(".btn-label") : null;
      if (submitBtn) submitBtn.disabled = true;
      if (labelNode) labelNode.textContent = "正在提交...";

      try {
        const result = await submitToBackend(receipt);
        receipt.delivery = result.usedWebhook ? "webhook" : "formsubmit";
        saveReceiptLocally(receipt);
        renderReceipt(
          receipt,
          "success",
          "登记信息已通过加密通道发送给 " +
            cfg.organizer +
            "。请留意私信/好友申请，也可以点击下方按钮复制留档。"
        );
      } catch (err) {
        receipt.delivery = "local_fallback";
        saveReceiptLocally(receipt);
        const reason = err && err.message ? err.message : "网络或接口未激活";
        renderReceipt(
          receipt,
          "fallback",
          "当前网络或邮件接收端暂不可用（" +
            reason +
            "），因此本次提交尚未自动送达。请点击「复制登记信息」直接发给 " +
            cfg.organizer +
            "，或使用下方备用链接提交。"
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (labelNode) labelNode.textContent = "提交互换登记";
      }
    });
  }

  function bindControls() {
    // Lightbox events
    document.querySelectorAll("[data-close-lightbox]").forEach((node) => {
      node.addEventListener("click", closeLightbox);
    });
    const frontBtn = qs("#lightbox-front-btn");
    const backBtn = qs("#lightbox-back-btn");
    if (frontBtn) {
      frontBtn.addEventListener("click", () => {
        lightboxState.side = "front";
        updateLightbox();
      });
    }
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        lightboxState.side = "back";
        updateLightbox();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const modal = qs("#lightbox");
        if (modal && !modal.hidden) closeLightbox();
      }
    });

    // Receipt actions
    const copyBtn = qs("#copy-receipt-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        if (!latestReceipt) return;
        const text = formatReceiptText(latestReceipt);
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          copyBtn.textContent = "已复制登记信息";
          setTimeout(() => {
            copyBtn.textContent = "复制登记信息";
          }, 2200);
        } catch (_err) {
          copyBtn.textContent = "复制失败，请手动截图";
        }
      });
    }

    const newBtn = qs("#new-registration-btn");
    if (newBtn) {
      newBtn.addEventListener("click", () => {
        const receiptBox = qs("#receipt");
        const form = qs("#exchange-form");
        if (receiptBox) receiptBox.hidden = true;
        if (form) {
          form.hidden = false;
          form.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    // Restore banner
    const prev = loadPreviousReceipt();
    if (prev) {
      const banner = qs("#last-receipt-banner");
      const codeNode = qs("#last-receipt-code");
      const showBtn = qs("#show-last-receipt-btn");
      const dismissBtn = qs("#dismiss-last-receipt-btn");
      if (banner && codeNode) {
        codeNode.textContent = prev.code;
        banner.hidden = false;
      }
      if (showBtn) {
        showBtn.addEventListener("click", () => {
          const isFallback = prev.delivery === "local_fallback";
          renderReceipt(
            prev,
            isFallback ? "fallback" : "success",
            isFallback
              ? "这是你本机保存的上次登记票根（当时未能自动送达），可复制后直接发给 " + cfg.organizer + "。"
              : "这是你本机保存的上次登记票根。"
          );
          if (banner) banner.hidden = true;
        });
      }
      if (dismissBtn) {
        dismissBtn.addEventListener("click", () => {
          if (banner) banner.hidden = true;
        });
      }
    }
  }

  hydrateMetadata();
  renderBarcode();
  renderMeetupSlots();
  renderGallery();
  renderFormChips();
  syncSelectionUI();
  bindForm();
  bindControls();
})();
