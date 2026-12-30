import {
  insertUniqueCode,
  jsonResponse,
  readJsonBody,
  requireDb
} from "../_lib.js";

/**
 * POST /api/mp/claim
 * Retorno automático de Mercado Pago (?paid=14|21 & payment_id/collection_id & status=approved).
 * Idempotente por mp_payment_id: si recarga con el mismo payment_id devuelve el mismo código sin duplicar.
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const body = await readJsonBody(request);
  const planDays = Number(body?.planDays);
  const paymentId = String(body?.paymentId || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  const status = String(body?.status || "").trim().toLowerCase();

  if (planDays !== 14 && planDays !== 21) {
    return jsonResponse({ ok: false, error: "Plan no válido (debe ser 14 o 21)." }, 400);
  }

  if (!paymentId || paymentId.length < 4 || paymentId.length > 80) {
    return jsonResponse({ ok: false, error: "Falta el identificador de pago de Mercado Pago." }, 400);
  }

  if (status !== "approved") {
    return jsonResponse(
      { ok: false, error: "El pago aún no aparece como aprobado. Cuando se acredite, vuelve a abrir este enlace." },
      400
    );
  }

  // Verificar si este payment_id ya emitió un código antes
  const existing = await db
    .prepare("SELECT code, plan_days, status FROM access_codes WHERE mp_payment_id = ?")
    .bind(paymentId)
    .first();

  if (existing) {
    return jsonResponse({
      ok: true,
      code: existing.code,
      planDays: Number(existing.plan_days),
      status: existing.status,
      alreadyClaimed: true
    });
  }

  try {
    const created = await insertUniqueCode(db, {
      planDays,
      note: `Mercado Pago #${paymentId}`,
      mpPaymentId: paymentId
    });
    return jsonResponse({
      ok: true,
      code: created.code,
      planDays: created.planDays,
      status: created.status,
      alreadyClaimed: false
    });
  } catch {
    // En caso de condición de carrera simultánea, consultamos el registro recién insertado
    const retry = await db
      .prepare("SELECT code, plan_days, status FROM access_codes WHERE mp_payment_id = ?")
      .bind(paymentId)
      .first();
    if (retry) {
      return jsonResponse({
        ok: true,
        code: retry.code,
        planDays: Number(retry.plan_days),
        status: retry.status,
        alreadyClaimed: true
      });
    }
    return jsonResponse({ ok: false, error: "No se pudo emitir tu código. Intenta recargar en unos segundos." }, 500);
  }
}
