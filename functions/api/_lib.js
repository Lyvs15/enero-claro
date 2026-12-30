/**
 * Utilidades compartidas para Cloudflare Pages Functions (/functions/api/*)
 * Cero dependencias externas: Web Crypto API + D1 prepared statements.
 */

export const MAX_DEVICES = 2;

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate"
    }
  });
}

export function normalizeCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

export function isValidPin(pin) {
  return /^\d{4}$/.test(String(pin || "").trim());
}

export async function hashPin(code, pin) {
  const input = `${normalizeCode(code)}::enero-claro-v3::${String(pin).trim()}`;
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateDeviceToken() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateAccessCode() {
  // Alfabeto claro sin 0/O/1/I/L para evitar confusiones al teclear en móvil
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `EC-${suffix}`;
}

export function parseDeviceTokens(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseProgress(raw) {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function requireDb(env) {
  if (!env || !env.DB) {
    return {
      error: jsonResponse(
        {
          ok: false,
          error: "Base de datos D1 (binding DB) no configurada en Cloudflare Pages."
        },
        503
      )
    };
  }
  return { db: env.DB };
}

export async function insertUniqueCode(db, { planDays, note = "", mpPaymentId = null }) {
  const now = new Date().toISOString();
  const safePlan = Number(planDays) === 21 ? 21 : 14;
  const safeNote = String(note || "").trim().slice(0, 120);

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateAccessCode();
    try {
      await db
        .prepare(
          `INSERT INTO access_codes
            (code, plan_days, status, pin_hash, device_tokens, note, mp_payment_id, progress_json, created_at, updated_at)
           VALUES (?, ?, 'unused', NULL, '[]', ?, ?, '{}', ?, ?)`
        )
        .bind(code, safePlan, safeNote, mpPaymentId, now, now)
        .run();

      return { code, planDays: safePlan, status: "unused", note: safeNote, createdAt: now };
    } catch (err) {
      const msg = String(err || "");
      // Si falló por mp_payment_id duplicado, relanzamos para devolver el código existente
      if (mpPaymentId && msg.includes("mp_payment_id")) {
        throw err;
      }
      // Si colisionó el código aleatorio (muy improbable), reintentamos
      if (attempt === 7) throw err;
    }
  }
  throw new Error("No se pudo generar un código único.");
}
