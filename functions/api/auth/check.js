import { jsonResponse, normalizeCode, readJsonBody, requireDb } from "../_lib.js";

/**
 * POST /api/auth/check
 * Verifica si un código único existe y si está pendiente de activar ("unused") o ya activo ("active").
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const code = normalizeCode(body?.code);

  if (!code || code.length < 4 || code.length > 24) {
    return jsonResponse({ ok: false, error: "Ingresa un código válido (ej. EC-7K4M)." }, 400);
  }

  const row = await db
    .prepare("SELECT code, plan_days, status FROM access_codes WHERE code = ?")
    .bind(code)
    .first();

  if (!row) {
    return jsonResponse(
      { ok: false, error: "Código no encontrado. Verifica que esté escrito exactamente como lo recibiste." },
      404
    );
  }

  return jsonResponse({
    ok: true,
    code: row.code,
    planDays: Number(row.plan_days),
    status: row.status
  });
}
