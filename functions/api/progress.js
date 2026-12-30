import {
  jsonResponse,
  normalizeCode,
  parseDeviceTokens,
  readJsonBody,
  requireDb
} from "./_lib.js";

/**
 * POST /api/progress
 * Sincroniza progress_json del usuario en Cloudflare D1 (verificando código + deviceToken).
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const code = normalizeCode(body?.code);
  const deviceToken = String(body?.deviceToken || "").trim();
  const progress = body?.progress;

  if (!code || !deviceToken || !progress || typeof progress !== "object") {
    return jsonResponse({ ok: false, error: "Solicitud de sincronización incompleta." }, 400);
  }

  const row = await db
    .prepare("SELECT status, device_tokens FROM access_codes WHERE code = ?")
    .bind(code)
    .first();

  if (!row || row.status !== "active") {
    return jsonResponse({ ok: false, error: "Sesión no válida." }, 401);
  }

  const tokens = parseDeviceTokens(row.device_tokens);
  if (!tokens.includes(deviceToken)) {
    return jsonResponse({ ok: false, error: "Dispositivo no autorizado para este código." }, 403);
  }

  const serialized = JSON.stringify(progress);
  if (serialized.length > 100000) {
    return jsonResponse({ ok: false, error: "Tamaño de progreso excedido." }, 413);
  }

  const now = new Date().toISOString();
  await db
    .prepare("UPDATE access_codes SET progress_json = ?, updated_at = ? WHERE code = ?")
    .bind(serialized, now, code)
    .run();

  return jsonResponse({ ok: true, updatedAt: now });
}
