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
   * 2. LOS 2 LINKS DE PAGO DE MERCADO PAGO (Modal de compra)
   *    -----------------------------------------------------------------------
   *    PEGA AQUÍ TUS 2 LINKS DE MERCADO PAGO:
   *    - Plan 14 días ($99 MXN): configura en Mercado Pago la URL de retorno
   *      aprobado hacia: https://enero.psicologoscercadeti.com/?unlock=ENERO14
   *    - Plan 21 días ($149 MXN): configura en Mercado Pago la URL de retorno
   *      aprobado hacia: https://enero.psicologoscercadeti.com/?unlock=ENERO21
   */
  ENLACE_COMPRA_14_DIAS: "https://mpago.la/PEGA_AQUI_LINK_PLAN_14_DIAS",
  ENLACE_COMPRA_21_DIAS: "https://mpago.la/PEGA_AQUI_LINK_PLAN_21_DIAS",

  /**
   * 3. LINK PARA DESBLOQUEAR SEMANA DE CONSOLIDACIÓN (Días 15–21)
   *    -----------------------------------------------------------------------
   *    Para usuarios que iniciaron en Plan 14 días y desean pasar a 21 días.
   *    Puedes pegar el link de Mercado Pago del Plan 21 días o tu WhatsApp.
   */
  ENLACE_UPGRADE_21_DIAS: "https://mpago.la/PEGA_AQUI_LINK_PLAN_21_DIAS",

  /**
   * 4. LINK DE WHATSAPP (Consulta psicológica y pacientes activos)
   *    -----------------------------------------------------------------------
   *    PEGA AQUÍ TU LINK DE WHATSAPP:
   *    Se usa en el botón "Agendar consulta psicológica" del resumen final
   *    y en el aviso para pacientes activos dentro del modal de compra.
   */
  ENLACE_CONSULTA_WHATSAPP:
    "https://wa.me/5210000000000?text=Hola%20Psic.%20Luis%20Yael%2C%20me%20comunico%20desde%20Enero%20Claro",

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
