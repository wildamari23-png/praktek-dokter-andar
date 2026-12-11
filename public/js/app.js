/**
 * Praktek Dokter Andar — Main Dashboard & QR Code Generator Application
 * dr. Andar Jimmy Pintabar, M.A.P — Apotek Agung, Jl. Lintas Melawi, Sintang
 */
(function () {
  const { esc, renderCombinedSignatureBlock, formatDateID } = window.PraktekAndarStamp;

  const ORIGIN = window.location.origin;

  const state = {
    profile: {
      doctor_name: "dr. Andar Jimmy Pintabar, M.A.P",
      practice_title: "Praktek Dokter Umum",
      location_name: "Apotek Agung",
      location_address: "Jl. Lintas Melawi, Sintang, Kalimantan Barat",
      sip_number: "503/130/SIPD/DPMPTSP/2022",
      str_number: "",
      phone: "",
      practice_hours: "Senin – Sabtu • Sesuai Jadwal Praktek",
      signature_mode: "uploaded",
      signature_font: "Great Vibes",
      signature_color: "#0f2d52",
      signature_text: "dr. Andar Jimmy Pintabar",
      signature_image: "/img/ttd-andar.png",
      stamp_style: "official",
      stamp_color: "#4c1d95",
      stamp_top_text: "PRAKTEK DOKTER UMUM",
      stamp_bottom_text: "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG"
    },
    draftProfile: null,
    qrMode: "document", // "document" | "quick"
    qrFrameStyle: "framed", // "framed" | "clean" | "card"
    activeQrUrl: `${ORIGIN}/ttd`,
    activeQrMeta: {
      code: "TTD-RESMI",
      docType: "Tanda Tangan Digital Resmi",
      docNumber: "",
      patientName: "",
      issueDate: ""
    },
    cachedPin: "",
    padStrokes: [],
    padColor: "#0f2d52"
  };

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  // ---------- PIN Modal ----------
  let pinResolver = null;
  function askPin({ title = "Verifikasi PIN Dokter", desc = "Masukkan PIN Dokter untuk melanjutkan.", askNewPin = false } = {}) {
    return new Promise((resolve) => {
      pinResolver = resolve;
      document.getElementById("pinModalTitle").textContent = title;
      document.getElementById("pinModalDesc").textContent = desc;
      const pinInput = document.getElementById("pinInput");
      const newPinWrap = document.getElementById("newPinWrap");
      const newPinInput = document.getElementById("newPinInput");
      pinInput.value = askNewPin ? "" : state.cachedPin;
      newPinInput.value = "";
      newPinWrap.style.display = askNewPin ? "block" : "none";
      document.getElementById("pinModal").classList.add("open");
      setTimeout(() => pinInput.focus(), 60);
    });
  }

  function closePinModal(result) {
    document.getElementById("pinModal").classList.remove("open");
    if (pinResolver) {
      const r = pinResolver;
      pinResolver = null;
      r(result);
    }
  }

  document.getElementById("pinCancelBtn").addEventListener("click", () => closePinModal(null));
  document.getElementById("pinConfirmBtn").addEventListener("click", () => {
    const pin = document.getElementById("pinInput").value.trim();
    const newPinWrap = document.getElementById("newPinWrap");
    const newPin = newPinWrap.style.display !== "none" ? document.getElementById("newPinInput").value.trim() : "";
    if (!pin) {
      showToast("Masukkan PIN Dokter terlebih dahulu.");
      return;
    }
    closePinModal({ pin, newPin });
  });
  document.getElementById("pinInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("pinConfirmBtn").click();
  });

  // ---------- Tabs ----------
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.classList.toggle("active", p.id === `tab-${target}`);
      });
      if (target === "history") {
        loadHistory();
      } else if (target === "studio") {
        resizePadCanvas();
        updateStudioPreview();
      }
    });
  });

  // ---------- High-Resolution QR Matrix Builder ----------
  function makeQrMatrix(text) {
    const qr = window.qrcode(0, "H"); // High error correction (30%) for crisp scanning + center logo
    qr.addData(text);
    qr.make();
    return qr;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderQRCodeToCanvas() {
    const canvas = document.getElementById("qrOutputCanvas");
    const ctx = canvas.getContext("2d");
    const url = state.activeQrUrl;
    const style = state.qrFrameStyle;
    const qr = makeQrMatrix(url);
    const count = qr.getModuleCount();
    const prof = state.profile;
    const meta = state.activeQrMeta;

    if (style === "clean") {
      const size = 760;
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);

      const quiet = 56;
      const qrPx = size - quiet * 2;
      const cell = qrPx / count;

      drawQrModules(ctx, qr, quiet, quiet, cell, "#0f172a");
      drawCenterMedicalBadge(ctx, size / 2, size / 2, Math.round(qrPx * 0.19));
      return;
    }

    if (style === "card") {
      // Landscape signature-ready stamp card for Word/PDF letters
      const W = 1040;
      const H = 430;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Subtle card border
      drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 28);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();

      // Left Emerald Accent Strip
      drawRoundedRect(ctx, 14, 14, 18, H - 28, 12);
      ctx.fillStyle = "#0f766e";
      ctx.fill();

      // QR on Left
      const qrBox = 300;
      const qrX = 56;
      const qrY = (H - qrBox) / 2;
      drawRoundedRect(ctx, qrX - 12, qrY - 12, qrBox + 24, qrBox + 24, 20);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#e2e8f0";
      ctx.stroke();

      drawQrModules(ctx, qr, qrX, qrY, qrBox / count, "#064e3b");
      drawCenterMedicalBadge(ctx, qrX + qrBox / 2, qrY + qrBox / 2, 52);

      // Right Text Block
      const tx = 405;
      ctx.textAlign = "left";

      // Verified pill
      drawRoundedRect(ctx, tx, 56, 330, 38, 19);
      ctx.fillStyle = "#ecfdf5";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#a7f3d0";
      ctx.stroke();

      ctx.fillStyle = "#047857";
      ctx.font = "800 17px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("✓  TANDA TANGAN DIGITAL SAH", tx + 20, 81);

      ctx.fillStyle = "#0f172a";
      ctx.font = "800 30px 'Plus Jakarta Sans', sans-serif";
      wrapCanvasText(ctx, prof.doctor_name, tx, 145, 585, 38);

      ctx.fillStyle = "#0f766e";
      ctx.font = "700 19px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(
        prof.sip_number
          ? `SIP. NO. ${prof.sip_number}`
          : prof.practice_title || "Praktek Dokter Umum",
        tx,
        205
      );

      ctx.fillStyle = "#475569";
      ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${prof.location_name || "Apotek Agung"}, ${prof.location_address || "Jl. Lintas Melawi, Sintang"}`, tx, 244);

      // Divider
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, 276);
      ctx.lineTo(W - 50, 276);
      ctx.stroke();

      ctx.fillStyle = "#334155";
      ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
      const docLine = meta.code && meta.code !== "TTD-RESMI"
        ? `${meta.docType}${meta.docNumber ? ` • ${meta.docNumber}` : ""}`
        : "Scan QR Code untuk verifikasi tanda tangan & cap resmi";
      ctx.fillText(docLine.slice(0, 56), tx, 314);

      ctx.fillStyle = "#64748b";
      ctx.font = "600 16px ui-monospace, monospace";
      ctx.fillText(url.replace(/^https?:\/\//, ""), tx, 348);

      if (meta.code && meta.code !== "TTD-RESMI") {
        ctx.fillStyle = "#0f766e";
        ctx.font = "700 16px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText(`Kode: ${meta.code}${meta.issueDate ? `  •  ${formatDateID(meta.issueDate)}` : ""}`, tx, 380);
      }
      return;
    }

    // Default: "framed" — Modern Professional Vertical Poster Frame
    const W = 760;
    const H = 940;
    canvas.width = W;
    canvas.height = H;

    // Outer white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Emerald Header Banner
    const grad = ctx.createLinearGradient(0, 0, W, 170);
    grad.addColorStop(0, "#064e3b");
    grad.addColorStop(1, "#0f766e");
    drawRoundedRect(ctx, 24, 24, W - 48, 152, 26);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "800 17px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TANDA TANGAN DIGITAL TERVERIFIKASI", W / 2, 74);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 25px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(prof.doctor_name, W / 2, 114);

    ctx.fillStyle = "rgba(240, 253, 250, 0.9)";
    ctx.font = "600 17px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`${prof.location_name || "Apotek Agung"}, Jl. Lintas Melawi, Sintang`, W / 2, 147);

    // QR Container Box
    const qrArea = 500;
    const qrX = (W - qrArea) / 2;
    const qrY = 216;

    drawRoundedRect(ctx, qrX - 24, qrY - 24, qrArea + 48, qrArea + 48, 28);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ccfbf1";
    ctx.stroke();

    drawQrModules(ctx, qr, qrX, qrY, qrArea / count, "#0f172a");
    drawCenterMedicalBadge(ctx, W / 2, qrY + qrArea / 2, 92);

    // Bottom verification prompt
    ctx.fillStyle = "#0f766e";
    ctx.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("SCAN QR UNTUK MELIHAT TANDA TANGAN & CAP", W / 2, 796);

    ctx.fillStyle = "#475569";
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    const subInfo =
      meta.code && meta.code !== "TTD-RESMI"
        ? `${meta.docType}  •  Kode: ${meta.code}`
        : "Praktek Dokter Umum — Resmi & Terverifikasi";
    ctx.fillText(subInfo, W / 2, 834);

    // URL pill
    drawRoundedRect(ctx, 110, 858, W - 220, 48, 24);
    ctx.fillStyle = "#f0fdfa";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#99f6e4";
    ctx.stroke();

    ctx.fillStyle = "#065f46";
    ctx.font = "700 17px ui-monospace, monospace";
    ctx.fillText(url.replace(/^https?:\/\//, ""), W / 2, 888);
  }

  function drawQrModules(ctx, qr, offsetX, offsetY, cell, fillColor) {
    const count = qr.getModuleCount();
    ctx.fillStyle = fillColor;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          const x = offsetX + c * cell;
          const y = offsetY + r * cell;
          ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }

  function drawCenterMedicalBadge(ctx, cx, cy, size) {
    const r = size / 2;
    ctx.save();
    // White outer shield cushion
    drawRoundedRect(ctx, cx - r - 6, cy - r - 6, size + 12, size + 12, Math.round(size * 0.28));
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    // Emerald rounded badge
    drawRoundedRect(ctx, cx - r, cy - r, size, size, Math.round(size * 0.24));
    ctx.fillStyle = "#0f766e";
    ctx.fill();

    // Crisp white medical cross
    const armW = size * 0.22;
    const armL = size * 0.56;
    ctx.fillStyle = "#ffffff";
    drawRoundedRect(ctx, cx - armW / 2, cy - armL / 2, armW, armL, 4);
    ctx.fill();
    drawRoundedRect(ctx, cx - armL / 2, cy - armW / 2, armL, armW, 4);
    ctx.fill();
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || "").split(" ");
    let line = "";
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

  function generateVectorSvgString() {
    const qr = makeQrMatrix(state.activeQrUrl);
    const count = qr.getModuleCount();
    const cell = 10;
    const quiet = 40;
    const total = count * cell + quiet * 2;
    let rects = "";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          rects += `<rect x="${quiet + c * cell}" y="${quiet + r * cell}" width="${cell}" height="${cell}" fill="#0f172a"/>`;
        }
      }
    }
    const badge = Math.round(total * 0.18);
    const bx = Math.round((total - badge) / 2);
    const armW = Math.round(badge * 0.24);
    const armL = Math.round(badge * 0.56);
    const cx = total / 2;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1024" height="1024">
  <rect width="${total}" height="${total}" fill="#ffffff"/>
  ${rects}
  <rect x="${bx - 6}" y="${bx - 6}" width="${badge + 12}" height="${badge + 12}" rx="18" fill="#ffffff"/>
  <rect x="${bx}" y="${bx}" width="${badge}" height="${badge}" rx="14" fill="#0f766e"/>
  <rect x="${cx - armW / 2}" y="${cx - armL / 2}" width="${armW}" height="${armL}" rx="3" fill="#ffffff"/>
  <rect x="${cx - armL / 2}" y="${cx - armW / 2}" width="${armL}" height="${armW}" rx="3" fill="#ffffff"/>
</svg>`;
  }

  function updateQrPanelDisplay() {
    document.getElementById("qrTargetUrl").textContent = state.activeQrUrl;
    document.getElementById("openScanPreviewBtn").href = state.activeQrUrl;
    renderQRCodeToCanvas();
  }

  // ---------- QR Mode Toggle ----------
  document.querySelectorAll("[data-qr-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.qrMode = btn.dataset.qrMode;
      document.querySelectorAll("[data-qr-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      const isDoc = state.qrMode === "document";
      document.getElementById("docForm").style.display = isDoc ? "grid" : "none";
      document.getElementById("quickModeInfo").style.display = isDoc ? "none" : "block";

      if (!isDoc) {
        state.activeQrUrl = `${ORIGIN}/ttd`;
        state.activeQrMeta = {
          code: "TTD-RESMI",
          docType: "Tanda Tangan Digital Resmi",
          docNumber: "",
          patientName: "",
          issueDate: ""
        };
        document.getElementById("qrPanelTitle").textContent = "QR Tanda Tangan Cepat (Permanen)";
        document.getElementById("qrPanelDesc").textContent = "Scan untuk langsung menampilkan TTD, Cap, dan Nama dr. Andar.";
        document.getElementById("quickMiniPreview").innerHTML = renderCombinedSignatureBlock(state.profile, {
          stampSize: 148,
          compact: true
        });
        updateQrPanelDisplay();
      } else {
        document.getElementById("qrPanelTitle").textContent = "Preview QR Tanda Tangan";
      }
    });
  });

  // Frame Style Buttons
  document.querySelectorAll("[data-qr-frame]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.qrFrameStyle = btn.dataset.qrFrame;
      document.querySelectorAll("[data-qr-frame]").forEach((b) => b.classList.toggle("active", b === btn));
      renderQRCodeToCanvas();
    });
  });

  // Generate Document QR Submit
  document.getElementById("docForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("generateBtn");
    btn.disabled = true;
    btn.textContent = "Membuat QR & Menyimpan...";

    try {
      const payload = {
        doc_type: document.getElementById("docType").value,
        doc_number: document.getElementById("docNumber").value.trim(),
        patient_name: document.getElementById("patientName").value.trim(),
        issue_date: document.getElementById("issueDate").value,
        notes: document.getElementById("docNotes").value.trim()
      };

      const res = await fetch("/api/signatures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal membuat QR.");
      }

      const sig = data.signature;
      state.activeQrUrl = data.verify_url || `${ORIGIN}/v/${sig.id}`;
      state.activeQrMeta = {
        code: sig.id,
        docType: sig.doc_type,
        docNumber: sig.doc_number,
        patientName: sig.patient_name,
        issueDate: sig.issue_date
      };
      document.getElementById("qrPanelTitle").textContent = `QR Siap Pakai • ${sig.id}`;
      document.getElementById("qrPanelDesc").textContent = `${sig.doc_type}${sig.patient_name ? ` — ${sig.patient_name}` : ""}`;
      updateQrPanelDisplay();
      showToast(`QR Code ${sig.id} berhasil dibuat & tersimpan!`);
      loadHistory(true);
    } catch (err) {
      showToast(err.message || "Gagal membuat QR Code.");
    } finally {
      btn.disabled = false;
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg> Generate &amp; Simpan QR Tanda Tangan`;
    }
  });

  // Download PNG / SVG / Copy URL
  document.getElementById("downloadPngBtn").addEventListener("click", () => {
    const canvas = document.getElementById("qrOutputCanvas");
    const link = document.createElement("a");
    const safeCode = (state.activeQrMeta.code || "TTD-DR-ANDAR").replace(/[^A-Za-z0-9_-]/g, "");
    link.download = `QR-Praktek-Dokter-Andar-${safeCode}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("QR PNG resolusi tinggi diunduh!");
  });

  document.getElementById("downloadSvgBtn").addEventListener("click", () => {
    const svg = generateVectorSvgString();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeCode = (state.activeQrMeta.code || "TTD-DR-ANDAR").replace(/[^A-Za-z0-9_-]/g, "");
    link.download = `QR-Praktek-Dokter-Andar-${safeCode}.svg`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("QR SVG vektor diunduh!");
  });

  document.getElementById("copyUrlBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(state.activeQrUrl);
      showToast("Tautan verifikasi disalin ke clipboard!");
    } catch {
      showToast(state.activeQrUrl);
    }
  });

  // ---------- Studio: Signature & Stamp Customization ----------
  function populateStudioFromProfile(prof) {
    state.draftProfile = { ...prof };

    document.getElementById("heroDoctorName").textContent = prof.doctor_name;
    document.getElementById("heroLocation").textContent = `${prof.location_name}, ${prof.location_address}`;

    document.getElementById("sigText").value = prof.signature_text || "dr. Andar Jimmy Pintabar";
    document.getElementById("sigFont").value = prof.signature_font || "Great Vibes";
    document.getElementById("stampStyle").value = prof.stamp_style || "official";
    document.getElementById("stampTopText").value = prof.stamp_top_text || "PRAKTEK DOKTER UMUM";
    document.getElementById("stampBottomText").value =
      prof.stamp_bottom_text || "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG";
    document.getElementById("profDoctorName").value = prof.doctor_name || "";
    document.getElementById("profLocationName").value = prof.location_name || "";
    document.getElementById("profLocationAddress").value = prof.location_address || "";
    document.getElementById("profSip").value = prof.sip_number || "";
    document.getElementById("profStr").value = prof.str_number || "";
    document.getElementById("profHours").value = prof.practice_hours || "";
    document.getElementById("profPhone").value = prof.phone || "";

    setSigModeUI(prof.signature_mode || "calligraphy");

    document.querySelectorAll("[data-sig-color]").forEach((s) => {
      s.classList.toggle("active", s.dataset.sigColor.toLowerCase() === (prof.signature_color || "").toLowerCase());
    });
    document.querySelectorAll("[data-stamp-color]").forEach((s) => {
      s.classList.toggle("active", s.dataset.stampColor.toLowerCase() === (prof.stamp_color || "").toLowerCase());
    });

    updateStudioPreview();
  }

  function setSigModeUI(mode) {
    if (!state.draftProfile) state.draftProfile = { ...state.profile };
    state.draftProfile.signature_mode = mode;
    document.querySelectorAll("[data-sig-mode]").forEach((b) => b.classList.toggle("active", b.dataset.sigMode === mode));
    document.getElementById("sigModeCalligraphy").style.display = mode === "calligraphy" ? "grid" : "none";
    document.getElementById("sigModeDrawn").style.display = mode === "drawn" ? "block" : "none";
    document.getElementById("sigModeUploaded").style.display = mode === "uploaded" ? "block" : "none";
    if (mode === "drawn") resizePadCanvas();
    updateStudioPreview();
  }

  function collectDraftFromInputs() {
    if (!state.draftProfile) state.draftProfile = { ...state.profile };
    state.draftProfile.signature_text = document.getElementById("sigText").value.trim() || "dr. Andar Jimmy Pintabar";
    state.draftProfile.signature_font = document.getElementById("sigFont").value;
    state.draftProfile.stamp_style = document.getElementById("stampStyle").value;
    state.draftProfile.stamp_top_text = document.getElementById("stampTopText").value.trim() || "PRAKTEK DOKTER UMUM";
    state.draftProfile.stamp_bottom_text =
      document.getElementById("stampBottomText").value.trim() || "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG";
    state.draftProfile.doctor_name =
      document.getElementById("profDoctorName").value.trim() || "dr. Andar Jimmy Pintabar, M.A.P";
    state.draftProfile.location_name = document.getElementById("profLocationName").value.trim() || "Apotek Agung";
    state.draftProfile.location_address =
      document.getElementById("profLocationAddress").value.trim() || "Jl. Lintas Melawi, Sintang, Kalimantan Barat";
    state.draftProfile.sip_number = document.getElementById("profSip").value.trim();
    state.draftProfile.str_number = document.getElementById("profStr").value.trim();
    state.draftProfile.practice_hours = document.getElementById("profHours").value.trim();
    state.draftProfile.phone = document.getElementById("profPhone").value.trim();
    return state.draftProfile;
  }

  function updateStudioPreview() {
    const draft = collectDraftFromInputs();
    document.getElementById("studioLivePreview").innerHTML = renderCombinedSignatureBlock(draft, { stampSize: 175 });
  }

  document.querySelectorAll("[data-sig-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setSigModeUI(btn.dataset.sigMode));
  });

  document.querySelectorAll("[data-sig-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.draftProfile.signature_color = btn.dataset.sigColor;
      document.querySelectorAll("[data-sig-color]").forEach((b) => b.classList.toggle("active", b === btn));
      updateStudioPreview();
    });
  });

  document.querySelectorAll("[data-stamp-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.draftProfile.stamp_color = btn.dataset.stampColor;
      document.querySelectorAll("[data-stamp-color]").forEach((b) => b.classList.toggle("active", b === btn));
      updateStudioPreview();
    });
  });

  [
    "sigText",
    "sigFont",
    "stampStyle",
    "stampTopText",
    "stampBottomText",
    "profDoctorName",
    "profLocationName",
    "profLocationAddress",
    "profSip",
    "profStr",
    "profHours",
    "profPhone"
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", updateStudioPreview);
      el.addEventListener("change", updateStudioPreview);
    }
  });

  // ---------- Interactive Signature Pad ----------
  const padCanvas = document.getElementById("sigPadCanvas");
  const padCtx = padCanvas.getContext("2d");
  let isDrawing = false;
  let currentStroke = null;

  function resizePadCanvas() {
    const rect = padCanvas.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    padCanvas.width = Math.round(rect.width * dpr);
    padCanvas.height = Math.round(190 * dpr);
    padCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPad();
  }

  function redrawPad() {
    const rect = padCanvas.getBoundingClientRect();
    padCtx.clearRect(0, 0, rect.width || 600, 190);
    for (const stroke of state.padStrokes) {
      if (stroke.points.length < 2) continue;
      padCtx.beginPath();
      padCtx.strokeStyle = stroke.color;
      padCtx.lineWidth = 3.2;
      padCtx.lineCap = "round";
      padCtx.lineJoin = "round";
      padCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        padCtx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      const last = stroke.points[stroke.points.length - 1];
      padCtx.lineTo(last.x, last.y);
      padCtx.stroke();
    }
  }

  function exportTrimmedPadDataUrl() {
    if (state.padStrokes.length === 0) return "";
    return padCanvas.toDataURL("image/png");
  }

  function getPadPos(evt) {
    const rect = padCanvas.getBoundingClientRect();
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
  }

  padCanvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    padCanvas.setPointerCapture(e.pointerId);
    isDrawing = true;
    currentStroke = { color: state.padColor, points: [getPadPos(e)] };
    state.padStrokes.push(currentStroke);
  });

  padCanvas.addEventListener("pointermove", (e) => {
    if (!isDrawing || !currentStroke) return;
    currentStroke.points.push(getPadPos(e));
    redrawPad();
  });

  function finishStroke() {
    if (!isDrawing) return;
    isDrawing = false;
    currentStroke = null;
    if (state.padStrokes.length > 0) {
      state.draftProfile.signature_image = exportTrimmedPadDataUrl();
      state.draftProfile.signature_mode = "drawn";
      updateStudioPreview();
    }
  }

  padCanvas.addEventListener("pointerup", finishStroke);
  padCanvas.addEventListener("pointercancel", finishStroke);

  document.querySelectorAll("[data-pad-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.padColor = btn.dataset.padColor;
      document.querySelectorAll("[data-pad-color]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  document.getElementById("padUndoBtn").addEventListener("click", () => {
    state.padStrokes.pop();
    redrawPad();
    state.draftProfile.signature_image = exportTrimmedPadDataUrl();
    updateStudioPreview();
  });

  document.getElementById("padClearBtn").addEventListener("click", () => {
    state.padStrokes = [];
    redrawPad();
    state.draftProfile.signature_image = "";
    updateStudioPreview();
  });

  // ---------- Upload Signature Image + Optional White Background Removal ----------
  document.getElementById("sigFileInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 560;
        const maxH = 220;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const cx = c.getContext("2d");
        cx.drawImage(img, 0, 0, w, h);

        if (document.getElementById("removeWhiteBgCheck").checked) {
          const imgData = cx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (lum > 225) {
              d[i + 3] = 0;
            } else if (lum > 180) {
              d[i + 3] = Math.round(((225 - lum) / 45) * d[i + 3]);
            }
          }
          cx.putImageData(imgData, 0, 0);
        }

        state.draftProfile.signature_image = c.toDataURL("image/png");
        state.draftProfile.signature_mode = "uploaded";
        updateStudioPreview();
        showToast("Gambar tanda tangan dimuat! Klik Simpan Pengaturan untuk menerapkannya.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // ---------- Save Profile to Cloudflare D1 ----------
  async function saveProfileToCloud(askNewPin = false) {
    const draft = collectDraftFromInputs();
    if ((draft.signature_mode === "drawn" || draft.signature_mode === "uploaded") && !draft.signature_image) {
      showToast("Silakan gambar atau unggah tanda tangan terlebih dahulu.");
      return;
    }

    const auth = await askPin({
      title: askNewPin ? "Ubah PIN Dokter" : "Simpan Pengaturan TTD & Cap",
      desc: askNewPin
        ? "Masukkan PIN lama dan PIN baru (4–12 karakter)."
        : "Masukkan PIN Dokter untuk menyimpan perubahan ke Cloudflare.",
      askNewPin
    });
    if (!auth) return;

    const payload = { ...draft };
    if (askNewPin) {
      if (!auth.newPin || auth.newPin.length < 4) {
        showToast("PIN baru minimal 4 karakter.");
        return;
      }
      payload.new_pin = auth.newPin;
    }

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Doctor-Pin": auth.pin
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (res.status === 401) state.cachedPin = "";
        throw new Error(data.error || "Gagal menyimpan.");
      }

      state.cachedPin = askNewPin ? auth.newPin : auth.pin;
      state.profile = data.profile;
      populateStudioFromProfile(state.profile);
      renderQRCodeToCanvas();
      showToast(askNewPin ? "PIN Dokter berhasil diperbarui!" : "Pengaturan Tanda Tangan & Cap tersimpan ke Cloud!");
    } catch (err) {
      showToast(err.message || "Gagal menyimpan pengaturan.");
    }
  }

  document.getElementById("saveProfileBtn").addEventListener("click", () => saveProfileToCloud(false));
  document.getElementById("changePinBtn").addEventListener("click", () => saveProfileToCloud(true));

  // ---------- Document History ----------
  async function loadHistory(silent = false) {
    const listEl = document.getElementById("historyList");
    const q = (document.getElementById("historySearch")?.value || "").trim();
    if (!silent) {
      listEl.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:24px 0;">Memuat data...</p>`;
    }

    try {
      const res = await fetch(`/api/signatures?q=${encodeURIComponent(q)}&limit=60`);
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Gagal memuat riwayat.");

      const stats = data.stats || { total: 0, active: 0, total_scans: 0 };
      document.getElementById("statTotal").textContent = stats.total;
      document.getElementById("statActive").textContent = stats.active;
      document.getElementById("statScans").textContent = stats.total_scans;
      document.getElementById("historyCountBadge").textContent = stats.total;

      const items = data.items || [];
      if (items.length === 0) {
        listEl.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:32px 0;">Belum ada dokumen QR tanda tangan yang diterbitkan.</p>`;
        return;
      }

      listEl.innerHTML = items
        .map((item) => {
          const isRevoked = item.status === "revoked";
          return `
            <div class="history-item">
              <div style="flex:1; min-width:240px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                  <strong style="font-size:0.96rem;">${esc(item.doc_type)}</strong>
                  <span class="status-badge ${isRevoked ? "status-revoked" : "status-active"}">${isRevoked ? "Dicabut" : "Sah"}</span>
                  <code style="font-size:0.78rem; background:#e2e8f0; padding:2px 8px; border-radius:6px; font-weight:700;">${esc(item.id)}</code>
                </div>
                <div style="font-size:0.84rem; color:var(--text-secondary);">
                  ${item.patient_name ? `<span>Pasien: <strong>${esc(item.patient_name)}</strong></span> • ` : ""}
                  ${item.doc_number ? `<span>No: ${esc(item.doc_number)}</span> • ` : ""}
                  <span>Terbit: ${esc(formatDateID(item.issue_date))}</span> •
                  <span>Dipindai: <strong>${item.scan_count || 0}×</strong></span>
                </div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm" data-open-qr="${esc(item.id)}">Tampilkan QR</button>
                <a class="btn btn-secondary btn-sm" href="/v/${encodeURIComponent(item.id)}" target="_blank" rel="noopener">Lihat Scan</a>
                <button type="button" class="btn ${isRevoked ? "btn-primary" : "btn-danger"} btn-sm" data-toggle-status="${esc(item.id)}" data-next-status="${isRevoked ? "active" : "revoked"}">
                  ${isRevoked ? "Aktifkan" : "Cabut"}
                </button>
              </div>
            </div>`;
        })
        .join("");

      listEl.querySelectorAll("[data-open-qr]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = items.find((i) => i.id === btn.dataset.openQr);
          if (!found) return;
          state.activeQrUrl = `${ORIGIN}/v/${found.id}`;
          state.activeQrMeta = {
            code: found.id,
            docType: found.doc_type,
            docNumber: found.doc_number,
            patientName: found.patient_name,
            issueDate: found.issue_date
          };
          document.getElementById("qrPanelTitle").textContent = `QR Dokumen • ${found.id}`;
          document.getElementById("qrPanelDesc").textContent = `${found.doc_type}${found.patient_name ? ` — ${found.patient_name}` : ""}`;
          updateQrPanelDisplay();
          document.querySelector('.tab-btn[data-tab="generator"]').click();
          showToast(`QR ${found.id} ditampilkan.`);
        });
      });

      listEl.querySelectorAll("[data-toggle-status]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.toggleStatus;
          const nextStatus = btn.dataset.nextStatus;
          const auth = await askPin({
            title: nextStatus === "revoked" ? "Cabut Keabsahan Dokumen" : "Aktifkan Kembali Dokumen",
            desc: `Masukkan PIN Dokter untuk mengubah status dokumen ${id}.`
          });
          if (!auth) return;

          try {
            const r = await fetch(`/api/signatures/${encodeURIComponent(id)}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "X-Doctor-Pin": auth.pin
              },
              body: JSON.stringify({ status: nextStatus })
            });
            const d = await r.json();
            if (!r.ok || !d.ok) {
              if (r.status === 401) state.cachedPin = "";
              throw new Error(d.error || "Gagal mengubah status.");
            }
            state.cachedPin = auth.pin;
            showToast(nextStatus === "revoked" ? `Dokumen ${id} dicabut.` : `Dokumen ${id} diaktifkan kembali.`);
            loadHistory(true);
          } catch (err) {
            showToast(err.message || "Gagal memperbarui status.");
          }
        });
      });
    } catch (err) {
      if (!silent) {
        listEl.innerHTML = `<p style="text-align:center;color:var(--danger);padding:24px 0;">${esc(err.message)}</p>`;
      }
    }
  }

  document.getElementById("refreshHistoryBtn").addEventListener("click", () => loadHistory());
  document.getElementById("historySearch").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadHistory();
  });

  // ---------- Initial Boot ----------
  async function init() {
    const todayWib = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    document.getElementById("issueDate").value = todayWib;

    try {
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (res.ok && data.ok && data.profile) {
        state.profile = data.profile;
      }
    } catch {
      // keep default profile fallback
    }

    populateStudioFromProfile(state.profile);
    updateQrPanelDisplay();
    loadHistory(true);
  }

  init();
})();
