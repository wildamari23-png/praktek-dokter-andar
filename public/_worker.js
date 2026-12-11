const PIN_SALT = "pda-sintang-2026";
const ALLOWED_FONTS = new Set(["Great Vibes", "Dancing Script", "Alex Brush", "Sacramento"]);
const ALLOWED_MODES = new Set(["calligraphy", "drawn", "uploaded"]);
const ALLOWED_STAMPS = new Set(["official", "round", "oval", "modern"]);
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const GITHUB_IMG_BASE = "https://raw.githubusercontent.com/wildamari23-png/praktek-dokter-andar/main/public/img/";

const DEFAULT_PROFILE = {
  id: 1,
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
  stamp_bottom_text: "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG",
  updated_at: "2026-12-11T00:00:00.000Z"
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateShortCode() {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const randomBytes = new Uint8Array(5);
  crypto.getRandomValues(randomBytes);
  let suffix = "";
  for (let i = 0; i < randomBytes.length; i++) {
    suffix += CODE_ALPHABET[randomBytes[i] % CODE_ALPHABET.length];
  }
  return `PDA-${yy}${mm}-${suffix}`;
}

function sanitizeColor(color, fallback) {
  if (typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
    return color.trim().toLowerCase();
  }
  return fallback;
}

function clampString(val, maxLen, fallback = "") {
  if (typeof val !== "string") return fallback;
  return val.trim().slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function stripSensitiveProfile(row) {
  if (!row) return { ...DEFAULT_PROFILE };
  const { pin_hash: _ignored, ...publicProfile } = row;
  return publicProfile;
}

async function getProfileRow(db) {
  const row = await db
    .prepare("SELECT * FROM doctor_profile WHERE id = 1")
    .first();
  if (row) return row;
  const defaultHash = await sha256Hex(`${PIN_SALT}:123456`);
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT OR IGNORE INTO doctor_profile (
        id, doctor_name, practice_title, location_name, location_address,
        sip_number, str_number, phone, practice_hours,
        signature_mode, signature_font, signature_color, signature_text, signature_image,
        stamp_style, stamp_color, stamp_top_text, stamp_bottom_text,
        pin_hash, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      DEFAULT_PROFILE.doctor_name,
      DEFAULT_PROFILE.practice_title,
      DEFAULT_PROFILE.location_name,
      DEFAULT_PROFILE.location_address,
      DEFAULT_PROFILE.sip_number,
      DEFAULT_PROFILE.str_number,
      DEFAULT_PROFILE.phone,
      DEFAULT_PROFILE.practice_hours,
      DEFAULT_PROFILE.signature_mode,
      DEFAULT_PROFILE.signature_font,
      DEFAULT_PROFILE.signature_color,
      DEFAULT_PROFILE.signature_text,
      DEFAULT_PROFILE.signature_image,
      DEFAULT_PROFILE.stamp_style,
      DEFAULT_PROFILE.stamp_color,
      DEFAULT_PROFILE.stamp_top_text,
      DEFAULT_PROFILE.stamp_bottom_text,
      defaultHash,
      now
    )
    .run();
  return await db.prepare("SELECT * FROM doctor_profile WHERE id = 1").first();
}

async function verifyPin(db, providedPin) {
  if (typeof providedPin !== "string" || providedPin.trim().length < 4) {
    return false;
  }
  const row = await getProfileRow(db);
  if (!row || !row.pin_hash) return false;
  const candidateHash = await sha256Hex(`${PIN_SALT}:${providedPin.trim()}`);
  return timingSafeEqualHex(candidateHash, row.pin_hash);
}

async function renderVerifyPage(request, env, ctx, mode, code) {
  const url = new URL(request.url);
  const profileRow = await getProfileRow(env.DB);
  const profile = stripSensitiveProfile(profileRow);

  let signatureRecord = null;
  let notFound = false;

  if (mode === "document" && code) {
    const cleanCode = decodeURIComponent(code).trim().toUpperCase();
    signatureRecord = await env.DB
      .prepare("SELECT * FROM signatures WHERE id = ?")
      .bind(cleanCode)
      .first();

    if (signatureRecord) {
      const nowIso = new Date().toISOString();
      ctx.waitUntil(
        env.DB.prepare(
          "UPDATE signatures SET scan_count = scan_count + 1, last_scanned_at = ? WHERE id = ?"
        )
          .bind(nowIso, cleanCode)
          .run()
          .catch((err) => {
            console.error(JSON.stringify({ event: "scan_count_update_failed", code: cleanCode, error: String(err) }));
          })
      );
      signatureRecord = {
        ...signatureRecord,
        scan_count: (signatureRecord.scan_count || 0) + 1,
        last_scanned_at: nowIso
      };
    } else {
      notFound = true;
    }
  }

  const assetUrl = new URL("/verify.html", url.origin);
  const assetResp = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
  if (!assetResp.ok) {
    return new Response("Halaman verifikasi tidak ditemukan.", { status: 500 });
  }

  let html = await assetResp.text();

  const ogTitle =
    mode === "document" && signatureRecord
      ? `Tanda Tangan Digital Terverifikasi — ${signatureRecord.doc_type} | ${profile.doctor_name}`
      : `Tanda Tangan Digital Resmi — ${profile.doctor_name}`;

  const ogDesc =
    mode === "document" && signatureRecord
      ? `Dokumen ${signatureRecord.doc_type}${signatureRecord.doc_number ? ` (${signatureRecord.doc_number})` : ""} ditandatangani secara digital oleh ${profile.doctor_name} — ${profile.location_name}, ${profile.location_address}.`
      : `Tanda tangan & cap digital resmi ${profile.doctor_name} • ${profile.practice_title} • ${profile.location_name}, ${profile.location_address}.`;

  const initialPayload = {
    mode,
    code: code || null,
    notFound,
    verifiedAt: new Date().toISOString(),
    profile,
    document: signatureRecord
  };

  html = html
    .replace(/__OG_TITLE__/g, escapeHtml(ogTitle))
    .replace(/__OG_DESCRIPTION__/g, escapeHtml(ogDesc))
    .replace(/__OG_URL__/g, escapeHtml(url.href))
    .replace(
      "/*__INITIAL_DATA_SCRIPT__*/",
      `window.__INITIAL_DATA__ = ${safeJsonForScript(initialPayload)};`
    );

  return new Response(html, {
    status: notFound ? 404 : 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN"
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    try {
      // --- API Routes ---
      if (pathname.startsWith("/api/")) {
        if (method === "OPTIONS") {
          return new Response(null, {
            status: 204,
            headers: {
              "Access-Control-Allow-Origin": url.origin,
              "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type, X-Doctor-Pin"
            }
          });
        }

        // Health check
        if (pathname === "/api/health" && method === "GET") {
          return jsonResponse({ ok: true, service: "praktek-dokter-andar", timestamp: new Date().toISOString() });
        }

        // Verify PIN endpoint
        if (pathname === "/api/auth/verify-pin" && method === "POST") {
          const body = await request.json().catch(() => ({}));
          const pin = body.pin || request.headers.get("X-Doctor-Pin") || "";
          const valid = await verifyPin(env.DB, pin);
          if (!valid) {
            return jsonResponse({ ok: false, error: "PIN Dokter tidak valid." }, 401);
          }
          return jsonResponse({ ok: true });
        }

        // GET /api/profile
        if (pathname === "/api/profile" && method === "GET") {
          const row = await getProfileRow(env.DB);
          return jsonResponse({ ok: true, profile: stripSensitiveProfile(row) });
        }

        // PUT /api/profile (PIN protected)
        if (pathname === "/api/profile" && method === "PUT") {
          const body = await request.json().catch(() => null);
          if (!body || typeof body !== "object") {
            return jsonResponse({ ok: false, error: "Format JSON tidak valid." }, 400);
          }
          const pin = request.headers.get("X-Doctor-Pin") || body.pin || "";
          const validPin = await verifyPin(env.DB, pin);
          if (!validPin) {
            return jsonResponse({ ok: false, error: "PIN Dokter salah. Masukkan PIN untuk menyimpan perubahan." }, 401);
          }

          const current = await getProfileRow(env.DB);

          const doctorName = clampString(body.doctor_name, 140, current.doctor_name) || current.doctor_name;
          const practiceTitle = clampString(body.practice_title, 100, current.practice_title) || current.practice_title;
          const locationName = clampString(body.location_name, 100, current.location_name) || current.location_name;
          const locationAddress = clampString(body.location_address, 200, current.location_address) || current.location_address;
          const sipNumber = clampString(body.sip_number, 100, current.sip_number);
          const strNumber = clampString(body.str_number, 100, current.str_number);
          const phone = clampString(body.phone, 40, current.phone);
          const practiceHours = clampString(body.practice_hours, 120, current.practice_hours);

          const signatureMode = ALLOWED_MODES.has(body.signature_mode) ? body.signature_mode : current.signature_mode;
          const signatureFont = ALLOWED_FONTS.has(body.signature_font) ? body.signature_font : current.signature_font;
          const signatureColor = sanitizeColor(body.signature_color, current.signature_color);
          const signatureText = clampString(body.signature_text, 100, current.signature_text) || "dr. Andar Jimmy Pintabar";

          let signatureImage = current.signature_image || "";
          if (typeof body.signature_image === "string") {
            if (body.signature_image === "") {
              signatureImage = "";
            } else if (body.signature_image.startsWith("/img/") && /^\/img\/[A-Za-z0-9._-]+\.(png|webp|svg)$/.test(body.signature_image)) {
              signatureImage = body.signature_image;
            } else if (
              body.signature_image.startsWith("data:image/png;base64,") ||
              body.signature_image.startsWith("data:image/webp;base64,") ||
              body.signature_image.startsWith("data:image/jpeg;base64,")
            ) {
              if (body.signature_image.length > 350000) {
                return jsonResponse(
                  { ok: false, error: "Ukuran gambar tanda tangan terlalu besar (maksimal ~250 KB)." },
                  413
                );
              }
              signatureImage = body.signature_image;
            }
          }

          const stampStyle = ALLOWED_STAMPS.has(body.stamp_style) ? body.stamp_style : current.stamp_style;
          const stampColor = sanitizeColor(body.stamp_color, current.stamp_color);
          const stampTopText = clampString(body.stamp_top_text, 60, current.stamp_top_text) || "PRAKTEK DOKTER UMUM";
          const stampBottomText =
            clampString(body.stamp_bottom_text, 80, current.stamp_bottom_text) ||
            "APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG";

          let nextPinHash = current.pin_hash;
          if (typeof body.new_pin === "string" && body.new_pin.trim().length > 0) {
            const cleanNewPin = body.new_pin.trim();
            if (!/^[0-9A-Za-z]{4,12}$/.test(cleanNewPin)) {
              return jsonResponse(
                { ok: false, error: "PIN baru harus 4–12 karakter (huruf atau angka)." },
                400
              );
            }
            nextPinHash = await sha256Hex(`${PIN_SALT}:${cleanNewPin}`);
          }

          const now = new Date().toISOString();
          await env.DB.prepare(
            `UPDATE doctor_profile SET
              doctor_name = ?,
              practice_title = ?,
              location_name = ?,
              location_address = ?,
              sip_number = ?,
              str_number = ?,
              phone = ?,
              practice_hours = ?,
              signature_mode = ?,
              signature_font = ?,
              signature_color = ?,
              signature_text = ?,
              signature_image = ?,
              stamp_style = ?,
              stamp_color = ?,
              stamp_top_text = ?,
              stamp_bottom_text = ?,
              pin_hash = ?,
              updated_at = ?
            WHERE id = 1`
          )
            .bind(
              doctorName,
              practiceTitle,
              locationName,
              locationAddress,
              sipNumber,
              strNumber,
              phone,
              practiceHours,
              signatureMode,
              signatureFont,
              signatureColor,
              signatureText,
              signatureImage,
              stampStyle,
              stampColor,
              stampTopText,
              stampBottomText,
              nextPinHash,
              now
            )
            .run();

          const updated = await getProfileRow(env.DB);
          console.log(JSON.stringify({ event: "profile_updated", mode: signatureMode, stampStyle }));
          return jsonResponse({ ok: true, profile: stripSensitiveProfile(updated) });
        }

        // GET /api/signatures (list + stats)
        if (pathname === "/api/signatures" && method === "GET") {
          const q = (url.searchParams.get("q") || "").trim();
          const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 1), 100);

          let listResult;
          if (q) {
            const pattern = `%${q}%`;
            listResult = await env.DB.prepare(
              `SELECT * FROM signatures
               WHERE id LIKE ? OR doc_type LIKE ? OR doc_number LIKE ? OR patient_name LIKE ? OR notes LIKE ?
               ORDER BY created_at DESC LIMIT ?`
            )
              .bind(pattern, pattern, pattern, pattern, pattern, limit)
              .all();
          } else {
            listResult = await env.DB.prepare(
              "SELECT * FROM signatures ORDER BY created_at DESC LIMIT ?"
            )
              .bind(limit)
              .all();
          }

          const stats = await env.DB.prepare(
            `SELECT
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
              COALESCE(SUM(scan_count), 0) AS total_scans
            FROM signatures`
          ).first();

          return jsonResponse({
            ok: true,
            items: listResult.results || [],
            stats: {
              total: Number(stats?.total || 0),
              active: Number(stats?.active || 0),
              total_scans: Number(stats?.total_scans || 0)
            }
          });
        }

        // POST /api/signatures (create new QR signature record)
        if (pathname === "/api/signatures" && method === "POST") {
          const body = await request.json().catch(() => null);
          if (!body || typeof body !== "object") {
            return jsonResponse({ ok: false, error: "Data dokumen tidak valid." }, 400);
          }

          const docType = clampString(body.doc_type, 100, "Surat Keterangan Medis") || "Surat Keterangan Medis";
          const docNumber = clampString(body.doc_number, 100, "");
          const patientName = clampString(body.patient_name, 120, "");
          const todayWib = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
          const issueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.issue_date || ""))
            ? String(body.issue_date)
            : todayWib;
          const notes = clampString(body.notes, 300, "");

          let id = generateShortCode();
          // Ensure uniqueness
          const exists = await env.DB.prepare("SELECT id FROM signatures WHERE id = ?").bind(id).first();
          if (exists) {
            id = generateShortCode();
          }

          const createdAt = new Date().toISOString();
          const verificationHash = await sha256Hex(
            `${PIN_SALT}|${id}|${docType}|${docNumber}|${patientName}|${issueDate}|${createdAt}`
          );

          await env.DB.prepare(
            `INSERT INTO signatures (
              id, doc_type, doc_number, patient_name, issue_date, notes,
              verification_hash, status, scan_count, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0, ?)`
          )
            .bind(id, docType, docNumber, patientName, issueDate, notes, verificationHash, createdAt)
            .run();

          const record = await env.DB.prepare("SELECT * FROM signatures WHERE id = ?").bind(id).first();
          console.log(JSON.stringify({ event: "signature_created", id, docType }));

          return jsonResponse(
            {
              ok: true,
              signature: record,
              verify_url: `${url.origin}/v/${id}`
            },
            201
          );
        }

        // Single signature operations: /api/signatures/:id
        const sigMatch = pathname.match(/^\/api\/signatures\/([A-Za-z0-9_-]+)$/);
        if (sigMatch) {
          const code = decodeURIComponent(sigMatch[1]).toUpperCase();

          if (method === "GET") {
            const record = await env.DB.prepare("SELECT * FROM signatures WHERE id = ?").bind(code).first();
            if (!record) {
              return jsonResponse({ ok: false, error: "Dokumen tidak ditemukan." }, 404);
            }
            if (url.searchParams.get("scan") === "1") {
              const nowIso = new Date().toISOString();
              ctx.waitUntil(
                env.DB.prepare(
                  "UPDATE signatures SET scan_count = scan_count + 1, last_scanned_at = ? WHERE id = ?"
                )
                  .bind(nowIso, code)
                  .run()
              );
              record.scan_count = (record.scan_count || 0) + 1;
              record.last_scanned_at = nowIso;
            }
            const profileRow = await getProfileRow(env.DB);
            return jsonResponse({
              ok: true,
              signature: record,
              profile: stripSensitiveProfile(profileRow)
            });
          }

          if (method === "PATCH") {
            const body = await request.json().catch(() => ({}));
            const pin = request.headers.get("X-Doctor-Pin") || body.pin || "";
            const validPin = await verifyPin(env.DB, pin);
            if (!validPin) {
              return jsonResponse({ ok: false, error: "PIN Dokter salah." }, 401);
            }
            const nextStatus = body.status === "revoked" ? "revoked" : "active";
            const res = await env.DB.prepare("UPDATE signatures SET status = ? WHERE id = ?")
              .bind(nextStatus, code)
              .run();
            if (!res.meta || res.meta.changes === 0) {
              return jsonResponse({ ok: false, error: "Dokumen tidak ditemukan." }, 404);
            }
            const updated = await env.DB.prepare("SELECT * FROM signatures WHERE id = ?").bind(code).first();
            console.log(JSON.stringify({ event: "signature_status_changed", id: code, status: nextStatus }));
            return jsonResponse({ ok: true, signature: updated });
          }

          if (method === "DELETE") {
            const body = await request.json().catch(() => ({}));
            const pin = request.headers.get("X-Doctor-Pin") || body.pin || "";
            const validPin = await verifyPin(env.DB, pin);
            if (!validPin) {
              return jsonResponse({ ok: false, error: "PIN Dokter salah." }, 401);
            }
            await env.DB.prepare("DELETE FROM signatures WHERE id = ?").bind(code).run();
            console.log(JSON.stringify({ event: "signature_deleted", id: code }));
            return jsonResponse({ ok: true });
          }
        }

        return jsonResponse({ ok: false, error: "Endpoint tidak ditemukan." }, 404);
      }

      // --- Static Image Assets (/img/ttd-andar.png, /img/cap-andar.png) ---
      const imgMatch = pathname.match(/^\/img\/(ttd-andar\.png|cap-andar\.png)$/);
      if (imgMatch && method === "GET") {
        const assetResp = await env.ASSETS.fetch(request);
        const assetType = (assetResp.headers.get("content-type") || "").toLowerCase();
        if (assetResp.ok && assetType.startsWith("image/")) {
          return assetResp;
        }
        const upstream = await fetch(GITHUB_IMG_BASE + imgMatch[1], {
          cf: { cacheTtl: 86400, cacheEverything: true }
        });
        if (upstream.ok) {
          return new Response(upstream.body, {
            status: 200,
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=86400"
            }
          });
        }
        return new Response("Image not found", { status: 404 });
      }

      // --- Public Verification / QR Scan Pages ---
      if (pathname === "/ttd" || pathname === "/ttd/" || pathname === "/tanda-tangan") {
        return await renderVerifyPage(request, env, ctx, "profile", null);
      }

      const verifyMatch = pathname.match(/^\/(?:v|verify)\/([A-Za-z0-9_-]+)\/?$/);
      if (verifyMatch) {
        return await renderVerifyPage(request, env, ctx, "document", verifyMatch[1]);
      }

      // Fallback to static assets
      return await env.ASSETS.fetch(request);
    } catch (err) {
      console.error(JSON.stringify({ event: "worker_unhandled_error", path: pathname, error: String(err) }));
      return jsonResponse({ ok: false, error: "Terjadi kesalahan internal server." }, 500);
    }
  }
};
