import {
  generateDeviceToken,
  hashPin,
  isValidPin,
  jsonResponse,
  normalizeCode,
  parseProgress,
  readJsonBody,
  requireDb
} from "../_lib.js";

/**
 * POST /api/auth/activate
 * Primera activación de un código único: define el PIN personal de 4 dígitos y vincula el 1er dispositivo.
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const code = normalizeCode(body?.code);
  const pin = String(body?.pin || "").trim();

  if (!code) {
    return jsonResponse({ ok: false, error: "Falta el código de acceso." }, 400);
  }
  if (!isValidPin(pin)) {
    return jsonResponse({ ok: false, error: "Tu PIN debe tener exactamente 4 números." }, 400);
  }

  const row = await db
    .prepare("SELECT code, plan_days, status, progress_json FROM access_codes WHERE code = ?")
    .bind(code)
    .first();

  if (!row) {
    return jsonResponse({ ok: false, error: "Código no encontrado." }, 404);
  }

  if (row.status === "active") {
    return jsonResponse(
      {
        ok: false,
        alreadyActive: true,
        error: "Este código ya fue activado antes. Inicia sesión con tu PIN de 4 dígitos."
      },
      409
    );
  }

  const pinHash = await hashPin(code, pin);
  const deviceToken = generateDeviceToken();
  const now = new Date().toISOString();

  const upd = await db
    .prepare(
      `UPDATE access_codes
       SET status = 'active', pin_hash = ?, device_tokens = ?, updated_at = ?
       WHERE code = ? AND status = 'unused'`
    )
    .bind(pinHash, JSON.stringify([deviceToken]), now, code)
    .run();

  if (!upd?.meta?.changes) {
    return jsonResponse(
      {
        ok: false,
        alreadyActive: true,
        error: "Este código ya fue activado. Inicia sesión con tu PIN de 4 dígitos."
      },
      409
    );
  }

  return jsonResponse({
    ok: true,
    code: row.code,
    planDays: Number(row.plan_days),
    deviceToken,
    progress: parseProgress(row.progress_json)
  });
}
