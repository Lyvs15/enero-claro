import {
  insertUniqueCode,
  jsonResponse,
  readJsonBody,
  requireDb
} from "../_lib.js";

/**
 * Determina el plan real pagado a partir de la respuesta oficial de Mercado Pago
 * (external_reference o transaction_amount) para evitar manipulación de la URL.
 */
function resolveVerifiedPlanDays(mpPayment) {
  const ref = String(mpPayment?.external_reference || "").trim().toLowerCase();
  const amount = Number(mpPayment?.transaction_amount || 0);

  if (ref === "enero-claro-21" || amount >= 149) return 21;
  if (ref === "enero-claro-14" || amount >= 99) return 14;
  return null;
}

/**
 * POST /api/mp/claim
 * Retorno automático de Mercado Pago (?paid=14|21 & payment_id/collection_id).
 * Blindado: consulta GET https://api.mercadopago.com/v1/payments/{paymentId} con MP_ACCESS_TOKEN
 * para verificar status === "approved" y monto/referencia reales antes de emitir el código único en D1.
 * Idempotente por mp_payment_id: si recarga con el mismo payment_id devuelve el mismo código sin duplicar.
 */
export async function onRequestPost({ request, env }) {
  const { db, error } = requireDb(env);
  if (error) return error;

  const mpToken = String(env?.MP_ACCESS_TOKEN || "").trim();
  if (!mpToken) {
    return jsonResponse(
      {
        ok: false,
        error: "Falta configurar MP_ACCESS_TOKEN en Cloudflare Pages para verificar pagos."
      },
      503
    );
  }

  const body = await readJsonBody(request);
  const paymentId = String(body?.paymentId || "")
    .trim()
    .replace(/[^0-9]/g, "");

  if (!paymentId || paymentId.length < 4 || paymentId.length > 32) {
    return jsonResponse({ ok: false, error: "Identificador de pago de Mercado Pago no válido." }, 400);
  }

  // 1. Idempotencia rápida: si este payment_id ya emitió un código en D1, devolver el mismo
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

  // 2. Verificación real servidor-a-servidor contra la API de Mercado Pago
  let mpPayment;
  try {
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${mpToken}`
      }
    });

    if (mpRes.status === 404) {
      return jsonResponse({ ok: false, error: "No encontramos ese pago en Mercado Pago." }, 404);
    }

    mpPayment = await mpRes.json().catch(() => null);
    if (!mpRes.ok || !mpPayment) {
      return jsonResponse(
        { ok: false, error: "No se pudo verificar el pago con Mercado Pago. Intenta de nuevo." },
        500
      );
    }
  } catch {
    return jsonResponse(
      { ok: false, error: "Error de conexión al validar tu pago con Mercado Pago." },
      500
    );
  }

  if (String(mpPayment.status || "").toLowerCase() !== "approved") {
    return jsonResponse(
      {
        ok: false,
        error: "Tu pago aún no aparece aprobado en Mercado Pago. En cuanto se acredite, vuelve a abrir este enlace."
      },
      402
    );
  }

  const verifiedPlanDays = resolveVerifiedPlanDays(mpPayment);
  if (!verifiedPlanDays) {
    return jsonResponse(
      {
        ok: false,
        error: "El monto o referencia del pago no corresponde a un plan de Enero Claro."
      },
      400
    );
  }

  // 3. Emitir código único en D1 vinculado a este payment_id (guardando correo/nombre del comprador)
  const payerEmail = String(mpPayment?.payer?.email || "").trim();
  const payerFirst = String(mpPayment?.payer?.first_name || "").trim();
  const payerLast = String(mpPayment?.payer?.last_name || "").trim();
  const payerName = [payerFirst, payerLast].filter(Boolean).join(" ").trim();

  let payerLabel = "";
  if (payerName && payerEmail) {
    payerLabel = `${payerName} (${payerEmail})`;
  } else if (payerEmail) {
    payerLabel = payerEmail;
  } else if (payerName) {
    payerLabel = payerName;
  }

  const mpNote = payerLabel
    ? `MP · ${payerLabel} · #${paymentId}`
    : `MP · #${paymentId} ($${mpPayment.transaction_amount} MXN)`;

  try {
    const created = await insertUniqueCode(db, {
      planDays: verifiedPlanDays,
      note: mpNote,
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
    // Condición de carrera simultánea: devolver el código recién creado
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
    return jsonResponse({ ok: false, error: "No se pudo emitir tu código. Recarga la página en unos segundos." }, 500);
  }
}
