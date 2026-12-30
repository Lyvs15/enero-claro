import {
  insertUniqueCode,
  jsonResponse,
  normalizeCode,
  parseDeviceTokens,
  parseProgress,
  readJsonBody,
  requireDb
} from "../_lib.js";

function verifyAdmin(request, env) {
  const configuredKey = String(env?.ADMIN_KEY || "").trim();
  if (!configuredKey) {
    return jsonResponse(
      {
        ok: false,
        error:
          "Falta configurar la variable de entorno ADMIN_KEY en Cloudflare Pages (Settings → Environment variables)."
      },
      503
    );
  }
  const provided = String(request.headers.get("x-admin-key") || "").trim();
  if (!provided || provided !== configuredKey) {
    return jsonResponse({ ok: false, error: "Clave maestra incorrecta." }, 401);
  }
  return null;
}

/**
 * GET /api/admin/codes
 * Lista todos los códigos generados con su estado, nota, dispositivos y días completados.
 */
export async function onRequestGet({ request, env }) {
  const authErr = verifyAdmin(request, env);
  if (authErr) return authErr;

  const { db, error } = requireDb(env);
  if (error) return error;

  const res = await db
    .prepare(
      `SELECT code, plan_days, status, device_tokens, note, mp_payment_id, progress_json, created_at, updated_at
       FROM access_codes
       ORDER BY created_at DESC
       LIMIT 300`
    )
    .all();

  const items = (res.results || []).map((row) => {
    const progress = parseProgress(row.progress_json);
    const entries = progress.entries && typeof progress.entries === "object" ? progress.entries : {};
    const completedDays = Object.values(entries).filter((e) => e && e.completed).length;
    const devices = parseDeviceTokens(row.device_tokens);

    return {
      code: row.code,
      planDays: Number(row.plan_days),
      status: row.status,
      note: row.note || "",
      mpPaymentId: row.mp_payment_id || null,
      deviceCount: devices.length,
      completedDays,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  });

  return jsonResponse({ ok: true, codes: items });
}

/**
 * POST /api/admin/codes
 * Genera un código único nuevo (14 o 21 días) con nota opcional.
 */
export async function onRequestPost({ request, env }) {
  const authErr = verifyAdmin(request, env);
  if (authErr) return authErr;

  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const planDays = Number(body?.planDays);
  const note = String(body?.note || "").trim();

  if (planDays !== 14 && planDays !== 21) {
    return jsonResponse({ ok: false, error: "Selecciona un plan válido (14 o 21 días)." }, 400);
  }

  const created = await insertUniqueCode(db, { planDays, note });
  return jsonResponse({ ok: true, item: created }, 201);
}

/**
 * PATCH /api/admin/codes
 * Resetea el PIN y los dispositivos vinculados de un código (vuelve a 'unused')
 * SIN borrar progress_json, para que el usuario cree un PIN nuevo conservando todo su avance.
 */
export async function onRequestPatch({ request, env }) {
  const authErr = verifyAdmin(request, env);
  if (authErr) return authErr;

  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const code = normalizeCode(body?.code);
  const action = String(body?.action || "").trim();

  if (!code || action !== "reset_pin") {
    return jsonResponse({ ok: false, error: "Acción o código no válidos." }, 400);
  }

  const now = new Date().toISOString();
  const upd = await db
    .prepare(
      `UPDATE access_codes
       SET status = 'unused', pin_hash = NULL, device_tokens = '[]', updated_at = ?
       WHERE code = ?`
    )
    .bind(now, code)
    .run();

  if (!upd?.meta?.changes) {
    return jsonResponse({ ok: false, error: "Código no encontrado." }, 404);
  }

  return jsonResponse({ ok: true, code, status: "unused", updatedAt: now });
}
