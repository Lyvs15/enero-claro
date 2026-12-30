import {
  generateDeviceToken,
  hashPin,
  isValidPin,
  jsonResponse,
  MAX_DEVICES,
  normalizeCode,
  parseDeviceTokens,
  parseProgress,
  readJsonBody,
  requireDb
} from "../_lib.js";

/**
 * POST /api/auth/login
 * Recupera la sesión y progresión en D1 con código + PIN de 4 dígitos (máximo 2 dispositivos).
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const code = normalizeCode(body?.code);
  const pin = String(body?.pin || "").trim();
  const existingToken = String(body?.deviceToken || "").trim();

  if (!code) {
    return jsonResponse({ ok: false, error: "Falta el código de acceso." }, 400);
  }
  if (!isValidPin(pin)) {
    return jsonResponse({ ok: false, error: "Ingresa tu PIN de 4 dígitos." }, 400);
  }

  const row = await db
    .prepare(
      "SELECT code, plan_days, status, pin_hash, device_tokens, progress_json FROM access_codes WHERE code = ?"
    )
    .bind(code)
    .first();

  if (!row) {
    return jsonResponse({ ok: false, error: "Código no encontrado." }, 404);
  }

  if (row.status !== "active") {
    return jsonResponse(
      { ok: false, needsActivation: true, error: "Este código aún no ha sido activado. Crea tu PIN primero." },
      409
    );
  }

  const expectedHash = await hashPin(code, pin);
  if (expectedHash !== row.pin_hash) {
    return jsonResponse({ ok: false, error: "PIN incorrecto. Verifica tus 4 dígitos e intenta de nuevo." }, 401);
  }

  const tokens = parseDeviceTokens(row.device_tokens);
  let activeToken = existingToken;

  if (!activeToken || !tokens.includes(activeToken)) {
    if (tokens.length >= MAX_DEVICES) {
      return jsonResponse(
        {
          ok: false,
          deviceLimitReached: true,
          error:
            "Este código ya alcanzó el límite de 2 dispositivos vinculados. Si cambiaste de celular, escríbenos por WhatsApp para apoyarte."
        },
        403
      );
    }
    activeToken = generateDeviceToken();
    tokens.push(activeToken);
    const now = new Date().toISOString();
    await db
      .prepare("UPDATE access_codes SET device_tokens = ?, updated_at = ? WHERE code = ?")
      .bind(JSON.stringify(tokens), now, code)
      .run();
  }

  return jsonResponse({
    ok: true,
    code: row.code,
    planDays: Number(row.plan_days),
    deviceToken: activeToken,
    deviceCount: tokens.length,
    progress: parseProgress(row.progress_json)
  });
}
