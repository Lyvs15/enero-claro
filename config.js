/**
 * ============================================================================
 * CONFIGURACIÓN PRINCIPAL — ENERO CLARO: ESTRUCTURA FLEXIBLE
 * Dominio oficial: https://enero.psicologoscercadeti.com
 * ============================================================================
 * GUÍA RÁPIDA: Edita únicamente los textos entre comillas ("...").
 * No borres las comas al final de cada línea.
 */

window.APP_CONFIG = {
  /**
   * 1. ONESIGNAL APP ID (Recordatorios push gratuitos)
   *    -----------------------------------------------------------------------
   *    PEGA AQUÍ TU ONESIGNAL_APP_ID:
   *    Cómo encontrarlo: OneSignal -> Settings -> Keys & IDs -> OneSignal App ID
   *    Ejemplo: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
   *    (Mientras deje este placeholder, la app funciona al 100% sin errores.)
   */
  ONESIGNAL_APP_ID: "9efee55d-426d-4dcc-9011-ba9c55c1d8a0",

  /**
   * 2. MERCADO PAGO CHECKOUT PRO (AUTOMÁTICO CON MP_ACCESS_TOKEN)
   *    -----------------------------------------------------------------------
   *    Los botones de compra ahora generan un pago seguro en vivo mediante
   *    /api/mp/checkout usando la variable de entorno MP_ACCESS_TOKEN en
   *    Cloudflare Pages (Settings -> Variables and Secrets).
   *    Estos enlaces quedan solo como respaldo en caso de modo sin backend.
   */
  ENLACE_COMPRA_14_DIAS: "#landing-plans",
  ENLACE_COMPRA_21_DIAS: "#landing-plans",

  /**
   * 3. LINK PARA DESBLOQUEAR SEMANA DE CONSOLIDACIÓN (Días 15–21)
   */
  ENLACE_UPGRADE_21_DIAS: "#landing-plans",

  /**
   * 4. LINK DE WHATSAPP (Consulta psicológica y pacientes activos)
   *    -----------------------------------------------------------------------
   *    Reemplaza [PEGA_AQUI_TUS_10_DIGITOS] por tu número a 10 dígitos en México.
   */
  ENLACE_CONSULTA_WHATSAPP:
    "https://wa.me/52[PEGA_AQUI_TUS_10_DIGITOS]?text=Hola%2C%20vengo%20de%20Enero%20Claro%20y%20me%20gustar%C3%ADa%20informaci%C3%B3n.",

  /**
   * 5. CÓDIGOS DE ACCESO POR PLAN (no distingue mayúsculas/minúsculas)
   */
  CODIGOS: {
    PLAN_14: "ENERO14",
    PLAN_21: "ENERO21"
  },

  /**
   * 6. PRECIOS MOSTRADOS EN EL MODAL DE COMPRA
   */
  PRECIOS: {
    PLAN_14: "$99 MXN",
    PLAN_21: "$149 MXN"
  },

  /**
   * 7. METADATOS Y FIRMA PROFESIONAL
   */
  APP_URL: "https://enero.psicologoscercadeti.com",
  TITULO_APP: "Enero Claro",
  SUBTITULO_APP: "Estructura Flexible",
  NOMBRE_PROFESIONAL: "Psicólogos Cerca de Ti · Psicología Basada en Evidencia",
  FIRMA_FOOTER: "Psic. Luis Yael Valencia · Psicólogos Cerca de Ti",
  FIRMA_TARJETA_LOGRO: "@luisyael.psicólogo · psicologoscercadeti.com"
};
