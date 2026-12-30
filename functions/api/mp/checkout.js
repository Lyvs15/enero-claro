import { jsonResponse, readJsonBody } from "../_lib.js";

const PLANS = {
  14: {
    title: "Enero Claro — Plan 14 días",
    unit_price: 99,
    external_reference: "enero-claro-14"
  },
  21: {
    title: "Enero Claro — Plan 21 días",
    unit_price: 149,
    external_reference: "enero-claro-21"
  }
};

/**
 * POST /api/mp/checkout
 * Crea una preferencia real de Mercado Pago Checkout Pro usando env.MP_ACCESS_TOKEN.
 * Excluye pago en efectivo/OXXO ("ticket") para que toda compra sea acreditación inmediata.
 */
export async function onRequestPost({ request, env }) {
  const token = String(env?.MP_ACCESS_TOKEN || "").trim();
  if (!token) {
    return jsonResponse(
      {
        ok: false,
        error:
          "El sistema de pagos aún está terminando de configurarse (falta MP_ACCESS_TOKEN en Cloudflare Pages)."
      },
      503
    );
  }

  const body = await readJsonBody(request);
  const planDays = Number(body?.planDays);
  const plan = PLANS[planDays];

  if (!plan) {
    return jsonResponse({ ok: false, error: "Plan no válido. Elige 14 o 21 días." }, 400);
  }

  const returnUrl = `https://enero.psicologoscercadeti.com/?paid=${planDays}`;

  const preferencePayload = {
    items: [
      {
        id: plan.external_reference,
        title: plan.title,
        quantity: 1,
        unit_price: plan.unit_price,
        currency_id: "MXN"
      }
    ],
    external_reference: plan.external_reference,
    payment_methods: {
      excluded_payment_types: [{ id: "ticket" }]
    },
    back_urls: {
      success: returnUrl,
      pending: returnUrl,
      failure: returnUrl
    },
    auto_return: "approved",
    statement_descriptor: "ENERO CLARO"
  };

  try {
    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(preferencePayload)
    });

    const mpData = await mpRes.json().catch(() => ({}));

    if (!mpRes.ok || !mpData?.init_point) {
      return jsonResponse(
        {
          ok: false,
          error: "No se pudo iniciar el pago con Mercado Pago. Intenta de nuevo en unos segundos.",
          mp_status: mpRes.status,
          mp_error: mpData?.error || null,
          mp_message: mpData?.message || null,
          mp_cause: Array.isArray(mpData?.cause) ? mpData.cause : null
        },
        500
      );
    }

    return jsonResponse({
      ok: true,
      init_point: mpData.init_point,
      preference_id: mpData.id || null
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: "Error de conexión con Mercado Pago. Intenta nuevamente.",
        detail: err?.message || "network_error"
      },
      500
    );
  }
}
