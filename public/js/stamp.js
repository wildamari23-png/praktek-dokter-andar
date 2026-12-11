/**
 * Shared Official Stamp & Digital Signature Visual Renderer
 * Praktek Dokter Umum — dr. Andar Jimmy Pintabar, M.A.P., M.H.Kes
 * Apotek Agung, Jl. Lintas Melawi, Sintang
 */
(function (global) {
  let svgCounter = 0;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function splitDoctorName(fullName) {
    const clean = String(fullName || "dr. Andar Jimmy Pintabar, M.A.P").trim();
    const commaIdx = clean.indexOf(",");
    if (commaIdx > 0) {
      return {
        main: clean.slice(0, commaIdx).trim(),
        titles: clean.slice(commaIdx + 1).trim()
      };
    }
    return { main: clean, titles: "" };
  }

  function renderStampSVG(profile, options = {}) {
    const uid = `pdaStamp_${++svgCounter}`;
    const style = profile?.stamp_style || "official";
    const color = profile?.stamp_color || "#4c1d95";
    const topText = (profile?.stamp_top_text || "PRAKTEK DOKTER UMUM").toUpperCase();
    const bottomText = (
      profile?.stamp_bottom_text || "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG"
    ).toUpperCase();
    const { main: mainName, titles } = splitDoctorName(profile?.doctor_name);
    const sip = (profile?.sip_number || "").trim();
    const size = options.size || 210;

    if (style === "oval") {
      return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" width="${Math.round(size * 1.35)}" height="${Math.round(size * 0.9)}" class="stamp-svg" role="img" aria-label="Cap Resmi ${esc(profile?.doctor_name)}">
        <defs>
          <path id="${uid}_top" d="M 32,102 A 118,68 0 0,1 268,102" fill="none" />
          <path id="${uid}_bot" d="M 272,106 A 122,72 0 0,1 28,106" fill="none" />
        </defs>
        <g color="${esc(color)}" fill="none" stroke="currentColor">
          <ellipse cx="150" cy="100" rx="142" ry="91" stroke-width="3.4" />
          <ellipse cx="150" cy="100" rx="135" ry="84" stroke-width="1.2" stroke-dasharray="3 2" />
          <ellipse cx="150" cy="100" rx="102" ry="52" stroke-width="1.3" />
          <line x1="56" y1="74" x2="244" y2="74" stroke-width="1.1" opacity="0.8" />
          <line x1="56" y1="126" x2="244" y2="126" stroke-width="1.1" opacity="0.8" />
        </g>
        <g fill="${esc(color)}" font-family="'Plus Jakarta Sans', system-ui, sans-serif">
          <text font-size="11.5" font-weight="800" letter-spacing="2.2">
            <textPath href="#${uid}_top" startOffset="50%" text-anchor="middle">${esc(topText)}</textPath>
          </text>
          <text font-size="9.2" font-weight="700" letter-spacing="1.1">
            <textPath href="#${uid}_bot" startOffset="50%" text-anchor="middle">${esc(bottomText)}</textPath>
          </text>
          <!-- Center medical cross -->
          <path d="M147 56h6v5h5v6h-5v5h-6v-5h-5v-6h5z" opacity="0.92" />
          <text x="150" y="96" text-anchor="middle" font-size="13.2" font-weight="800" letter-spacing="0.3">${esc(mainName)}</text>
          ${titles ? `<text x="150" y="112" text-anchor="middle" font-size="10.8" font-weight="700" letter-spacing="0.8">${esc(titles)}</text>` : ""}
          ${sip ? `<text x="150" y="122" text-anchor="middle" font-size="7.8" font-weight="700" letter-spacing="0.5">SIP: ${esc(sip)}</text>` : `<text x="150" y="142" text-anchor="middle" font-size="8.2" font-weight="800" letter-spacing="1.6">★ SINTANG ★</text>`}
        </g>
      </svg>`;
    }

    if (style === "modern") {
      return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 138" width="${Math.round(size * 1.48)}" height="${Math.round(size * 0.64)}" class="stamp-svg" role="img" aria-label="Cap Resmi ${esc(profile?.doctor_name)}">
        <g color="${esc(color)}" fill="none" stroke="currentColor">
          <rect x="4" y="4" width="312" height="130" rx="14" stroke-width="3.2" />
          <rect x="10" y="10" width="300" height="118" rx="9" stroke-width="1.2" />
          <line x1="22" y1="36" x2="298" y2="36" stroke-width="1.1" />
          <line x1="22" y1="101" x2="298" y2="101" stroke-width="1.1" />
        </g>
        <g fill="${esc(color)}" font-family="'Plus Jakarta Sans', system-ui, sans-serif">
          <path d="M31 18h5v4h4v5h-4v4h-5v-4h-4v-5h4z" />
          <text x="166" y="27" text-anchor="middle" font-size="10.8" font-weight="800" letter-spacing="2.2">${esc(topText)}</text>
          <text x="160" y="61" text-anchor="middle" font-size="15.2" font-weight="800" letter-spacing="0.2">${esc(mainName)}</text>
          ${titles ? `<text x="160" y="79" text-anchor="middle" font-size="11.5" font-weight="700" letter-spacing="0.8">${esc(titles)}</text>` : ""}
          ${sip ? `<text x="160" y="94" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.6">SIP. ${esc(sip)}</text>` : `<text x="160" y="94" text-anchor="middle" font-size="8.4" font-weight="700" letter-spacing="1.4">TERVERIFIKASI DIGITAL</text>`}
          <text x="160" y="117" text-anchor="middle" font-size="8.8" font-weight="800" letter-spacing="0.9">${esc(bottomText)}</text>
        </g>
      </svg>`;
    }

    // Default: Classic Official Round Doctor Stamp ("round")
    return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="${size}" height="${size}" class="stamp-svg" role="img" aria-label="Cap Resmi ${esc(profile?.doctor_name)}">
      <defs>
        <path id="${uid}_topArc" d="M 33,120 A 87,87 0 0,1 207,120" fill="none" />
        <path id="${uid}_botArc" d="M 213,126 A 93,93 0 0,1 27,126" fill="none" />
      </defs>
      <g color="${esc(color)}" fill="none" stroke="currentColor">
        <!-- Double outer ring -->
        <circle cx="120" cy="120" r="113" stroke-width="3.6" />
        <circle cx="120" cy="120" r="106" stroke-width="1.2" stroke-dasharray="2.5 2" />
        <!-- Inner ring -->
        <circle cx="120" cy="120" r="74" stroke-width="1.5" />
        <!-- Center horizontal framing lines -->
        <line x1="50" y1="95" x2="190" y2="95" stroke-width="1.2" />
        <line x1="50" y1="149" x2="190" y2="149" stroke-width="1.2" />
      </g>
      <g fill="${esc(color)}" font-family="'Plus Jakarta Sans', system-ui, sans-serif">
        <!-- Top curved text -->
        <text font-size="11.8" font-weight="800" letter-spacing="2.3">
          <textPath href="#${uid}_topArc" startOffset="50%" text-anchor="middle">${esc(topText)}</textPath>
        </text>
        <!-- Bottom curved text -->
        <text font-size="8.9" font-weight="800" letter-spacing="0.9">
          <textPath href="#${uid}_botArc" startOffset="50%" text-anchor="middle">${esc(bottomText)}</textPath>
        </text>
        <!-- Side accent stars -->
        <text x="27" y="124" text-anchor="middle" font-size="11" font-weight="800">★</text>
        <text x="213" y="124" text-anchor="middle" font-size="11" font-weight="800">★</text>
        <!-- Medical cross emblem above name -->
        <path d="M116.5 58h7v7.5h7.5v7h-7.5V80h-7v-7.5H109v-7h7.5z" opacity="0.95" />
        <!-- Center doctor name & titles -->
        <text x="120" y="114" text-anchor="middle" font-size="11.2" font-weight="800" letter-spacing="0.15">${esc(mainName)}</text>
        ${titles ? `<text x="120" y="131" text-anchor="middle" font-size="10.2" font-weight="800" letter-spacing="0.6">${esc(titles)}</text>` : ""}
        ${sip ? `<text x="120" y="143" text-anchor="middle" font-size="7.6" font-weight="700" letter-spacing="0.4">SIP: ${esc(sip)}</text>` : `<text x="120" y="143" text-anchor="middle" font-size="7.5" font-weight="700" letter-spacing="1.2">TERVERIFIKASI</text>`}
        <!-- Lower inner label -->
        <text x="120" y="167" text-anchor="middle" font-size="8.4" font-weight="800" letter-spacing="1.3">APOTEK AGUNG</text>
        <text x="120" y="179" text-anchor="middle" font-size="7.4" font-weight="700" letter-spacing="1.4">SINTANG</text>
      </g>
    </svg>`;
  }

  function renderSignatureVisualHTML(profile, options = {}) {
    const mode = profile?.signature_mode || "calligraphy";
    const image = (profile?.signature_image || "").trim();
    const color = profile?.signature_color || "#0f2d52";
    const font = profile?.signature_font || "Great Vibes";
    const text = profile?.signature_text || "dr. Andar Jimmy Pintabar";
    const compact = Boolean(options.compact);

    if ((mode === "drawn" || mode === "uploaded") && image) {
      return `
        <div class="sig-img-wrap ${compact ? "sig-img-wrap--compact" : ""}">
          <img src="${esc(image)}" alt="Tanda tangan digital ${esc(profile?.doctor_name)}" class="sig-img" />
        </div>`;
    }

    // Elegant calligraphic signature with fountain-pen flourish underline
    return `
      <div class="sig-calligraphy-wrap ${compact ? "sig-calligraphy-wrap--compact" : ""}" style="color:${esc(color)}">
        <div class="sig-calligraphy-text" style="font-family:'${esc(font)}', cursive;">${esc(text)}</div>
        <svg class="sig-flourish" viewBox="0 0 260 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M12 13 C 68 3, 165 4, 246 10 C 204 12, 130 14, 58 15" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity="0.82"/>
        </svg>
      </div>`;
  }

  function renderCombinedSignatureBlock(profile, options = {}) {
    const style = profile?.stamp_style || "official";
    const sigHtml = renderSignatureVisualHTML(profile, options);
    const fullName = profile?.doctor_name || "dr. Andar Jimmy Pintabar, M.A.P";
    const practiceTitle = profile?.practice_title || "Praktek Dokter Umum";
    const locationLine = [profile?.location_name || "Apotek Agung", profile?.location_address || "Jl. Lintas Melawi, Sintang, Kalimantan Barat"]
      .filter(Boolean)
      .join(", ");
    const sip = (profile?.sip_number || "").trim();
    const str = (profile?.str_number || "").trim();

    if (style === "official") {
      return `
        <div class="sig-official-stage ${options.compact ? "sig-official-stage--compact" : ""}">
          <div class="sig-official-sheet">
            <div class="sig-official-sig-wrap">${sigHtml}</div>
            <div class="sig-official-stamp-wrap">
              <img src="/img/cap-andar.png" alt="Cap Resmi ${esc(fullName)}${sip ? ` — SIP. NO. ${esc(sip)}` : ""}" class="sig-official-stamp-img" />
            </div>
          </div>
          <div class="sig-official-meta">
            <div class="sig-doctor-role">${esc(practiceTitle)}</div>
            ${str ? `<div class="sig-license-row"><span>STR: ${esc(str)}</span></div>` : ""}
            <div class="sig-location-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${esc(locationLine)}</span>
            </div>
          </div>
        </div>`;
    }

    const size = options.stampSize || 175;
    const stampSvg = renderStampSVG(profile, { size });

    return `
      <div class="sig-stamp-stage ${options.compact ? "sig-stamp-stage--compact" : ""}">
        <div class="sig-stamp-visual">
          <div class="stamp-layer" aria-hidden="false">${stampSvg}</div>
          <div class="signature-layer">${sigHtml}</div>
        </div>
        <div class="sig-identity-block">
          <div class="sig-doctor-name">${esc(fullName)}</div>
          <div class="sig-doctor-role">${esc(practiceTitle)}</div>
          ${sip || str ? `<div class="sig-license-row">${sip ? `<span>SIP: ${esc(sip)}</span>` : ""}${sip && str ? `<span class="dot-sep">•</span>` : ""}${str ? `<span>STR: ${esc(str)}</span>` : ""}</div>` : ""}
          <div class="sig-location-line">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${esc(locationLine)}</span>
          </div>
        </div>
      </div>`;
  }

  function formatDateID(dateStr) {
    if (!dateStr) return "-";
    try {
      const d = dateStr.length === 10 ? new Date(`${dateStr}T00:00:00+07:00`) : new Date(dateStr);
      if (Number.isNaN(d.getTime())) return dateStr;
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta"
      }).format(d);
    } catch {
      return dateStr;
    }
  }

  function formatDateTimeWIB(isoStr) {
    if (!isoStr) return "-";
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return isoStr;
      return (
        new Intl.DateTimeFormat("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Jakarta"
        }).format(d) + " WIB"
      );
    } catch {
      return isoStr;
    }
  }

  global.PraktekAndarStamp = {
    esc,
    splitDoctorName,
    renderStampSVG,
    renderSignatureVisualHTML,
    renderCombinedSignatureBlock,
    formatDateID,
    formatDateTimeWIB
  };
})(window);
