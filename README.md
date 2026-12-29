# Enero Claro: Estructura Flexible (PWA)

Web App Progresiva (PWA) mobile-first de psicología clínica basada en evidencia, lista para publicarse de forma **100% gratuita** en **Cloudflare Pages**, con recordatorios diarios gratuitos mediante **OneSignal Web SDK v16** y sin necesidad de servidor ni base de datos.

---

## 1. Archivos del proyecto

No necesitas instalar programas ni compilar código. Todo funciona directo en el navegador:

- **`config.js`** → Aquí pegas tu `ONESIGNAL_APP_ID`, tu enlace de pago/WhatsApp para desbloquear los Días 15–21 y tu enlace para agendar consulta.
- **`data.js`** → Aquí pegas el texto clínico final de los 21 días (título, lectura de 2 párrafos, base clínica, pregunta de escala y micro-acción).
- **`index.html`**, **`styles.css`**, **`app.js`** → Diseño, pantallas y lógica completa de la app.
- **`manifest.json`** e **`icons/`** → Configuración e íconos para instalarla en la pantalla de inicio de iPhone y Android.
- **`service-worker.js`** y **`OneSignalSDKWorker.js`** → Configurados en ámbitos separados (`/` y `/onesignal/`) para que el modo sin conexión de la PWA y las notificaciones push convivan **sin conflictos**.
- **`_headers`** → Archivo automático para Cloudflare Pages que garantiza actualizaciones limpias de los Service Workers.

### Códigos de acceso incluidos
- **`ENERO14`** → Desbloquea el Plan de 14 días (los días 15–21 se muestran visibles en el mapa con candado y botón discreto para desbloquear).
- **`ENERO21`** → Desbloquea el Plan completo de 21 días (también puede ingresarse después desde el menú **Mi plan y ajustes** para actualizar de 14 a 21 días sin perder el progreso).

---

## 2. Paso 1: Personalizar tus textos y enlaces

1. Abre **`config.js`** con cualquier editor de texto (Bloc de notas, TextEdit, VS Code o directamente en GitHub).
2. Reemplaza estos 3 valores entre comillas:
   - `ONESIGNAL_APP_ID` (lo obtendrás en el Paso 3).
   - `ENLACE_UPGRADE_21_DIAS` (tu enlace de Stripe, Mercado Pago, Gumroad o WhatsApp).
   - `ENLACE_CONSULTA_WHATSAPP` (tu enlace de agenda o WhatsApp para consulta psicológica).
3. Abre **`data.js`** y sustituye los textos `[Placeholder editable]` de los días 1 al 21 con tu contenido clínico definitivo, manteniendo las comillas `"..."` y comas al final de cada campo.

---

## 3. Paso 2: Subir gratis a Cloudflare Pages en `enero.psicologoscercadeti.com`

Te conviene subir la app y conectar tu subdominio primero para tener activa tu dirección definitiva **`https://enero.psicologoscercadeti.com`** (la necesitarás en OneSignal).

### Opción A — La más rápida (Arrastrar y soltar, 2 minutos)
1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) e inicia sesión.
2. En el menú izquierdo, entra a **Workers & Pages** → haz clic en **Create** → pestaña **Pages** → **Upload assets** (o *Direct Upload*).
3. Ponle un nombre a tu proyecto independiente, por ejemplo: `enero-claro`.
4. Arrastra la carpeta **`enero-claro`** completa (asegúrate de que `index.html`, `OneSignalSDKWorker.js` y `service-worker.js` queden en la raíz).
5. Haz clic en **Deploy site**.

### Opción B — Conectado a GitHub (recomendada si editarás textos seguido)
1. Sube esta carpeta a un repositorio independiente en GitHub (ej. `enero-claro`).
2. En Cloudflare Pages elige **Connect to Git** y selecciona ese repositorio.
3. En configuración de compilación (*Build settings*):
   - **Framework preset:** `None`
   - **Build command:** déjalo vacío
   - **Build output directory:** `/` (o déjalo vacío)
4. Haz clic en **Save and Deploy**.

### Conectar el subdominio `enero.psicologoscercadeti.com`
1. Dentro de tu nuevo proyecto de Cloudflare Pages (`enero-claro`), abre la pestaña **Custom domains**.
2. Haz clic en **Set up a custom domain**.
3. Escribe: `enero.psicologoscercadeti.com` y haz clic en **Continue** → **Activate domain**.
4. Como `psicologoscercadeti.com` ya está en Cloudflare, el registro DNS CNAME y el certificado HTTPS se configuran solos en menos de 2 minutos.

---

## 4. Paso 3: Crear tu cuenta gratuita en OneSignal y pegar el APP_ID

OneSignal ofrece un plan gratuito suficiente para enviar recordatorios push diarios a miles de suscriptores web (Android, escritorio e iPhone/iPad instalados como app en iOS 16.4+).

1. Crea una cuenta gratuita en [onesignal.com](https://onesignal.com).
2. Haz clic en **New App/Website**, ponle nombre (ej. `Enero Claro`) y selecciona la plataforma **Web**.
3. En **Choose Integration**, elige **Custom Code** *(muy importante: esto permite que nuestro código registre `OneSignalSDKWorker.js` en `/onesignal/` sin chocar con `service-worker.js`)*.
4. En **Site Setup**:
   - **Site Name:** `Enero Claro`
   - **Site URL:** `https://enero.psicologoscercadeti.com`
   - **Default Icon URL:** `https://enero.psicologoscercadeti.com/icons/icon-192.png`
   - Deja activado el soporte para Safari Web Push si aparece (iOS 16.4+ moderno funciona automáticamente sin certificados extra).
5. Haz clic en **Save**.
6. En la pantalla siguiente (o en **Settings → Keys & IDs**), copia el código llamado **OneSignal App ID** (se ve algo así: `a1b2c3d4-e5f6-7890-abcd-ef1234567890`).
7. Abre tu archivo **`config.js`**, busca la línea `ONESIGNAL_APP_ID` y pega tu código:
   ```js
   ONESIGNAL_APP_ID: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
   ```
8. Guarda y vuelve a desplegar tu proyecto en Cloudflare Pages (o haz commit en GitHub).

### Cómo enviar recordatorios según el horario que eligió cada persona
Cuando el usuario elige su horario en el Onboarding (o desde el botón de campanita en el menú superior) y presiona **"Activar recordatorio diario"**, la app guarda automáticamente dos etiquetas (*User Tags*) en OneSignal:

| Etiqueta (*Tag key*) | Valores posibles | Para qué sirve |
|---|---|---|
| `horario_recordatorio` | `manana_08`, `mediodia_13`, `noche_20` | Segmentar los avisos de 8:00 AM, 1:00 PM y 8:00 PM |
| `plan_activo` | `plan_14`, `plan_21` | Diferenciar usuarios del plan de 14 o 21 días |

En tu panel de OneSignal puedes crear 3 segmentos muy fáciles (**Audience → Segments → New Segment → Add Filter → User Tag**):
- **Recordatorio Mañana:** `horario_recordatorio` `is` `manana_08`
- **Recordatorio Mediodía:** `horario_recordatorio` `is` `mediodia_13`
- **Recordatorio Noche:** `horario_recordatorio` `is` `noche_20`

Luego programa tus mensajes desde **Messages → Push → New Push** eligiendo el segmento correspondiente.

---

## 5. Notas importantes sobre iPhone (iOS) y pruebas

- **En iPhone / iPad (iOS 16.4+):** Apple solo permite activar notificaciones Web Push **después** de que la persona agrega la web a su Pantalla de Inicio (*Compartir → Agregar a inicio*) y la abre desde ese ícono. Por eso el Onboarding guía primero la instalación (Paso 1) y después los recordatorios (Paso 2), y la app muestra un aviso claro si alguien intenta activarlas antes en Safari normal.
- **Sin conflictos de Service Workers:** Si abres las herramientas de desarrollador del navegador (*Application → Service Workers*), verás registrados ambos workers de forma limpia e independiente:
  - `service-worker.js` con scope `/` (caché offline e instalación PWA).
  - `OneSignalSDKWorker.js` con scope `/onesignal/` (recepción de notificaciones push).
