# Instalación: Calculadora de Costos y Escandallo + Google Sheets

## 1. Crear la hoja de cálculo
1. Entra a https://sheets.new con tu cuenta de Google.
2. Ponle un nombre, por ejemplo **"Escandallo - Costos"**.
3. No tienes que crear la pestaña `Registros`: el script la crea sola, con encabezados y formato de moneda.
4. (Recomendado) Ve a **Archivo → Configuración → Zona horaria** y elige **(GMT-05:00) Bogotá**.

## 2. Pegar el Apps Script
1. En la hoja, ve a **Extensiones → Apps Script**.
2. Borra todo lo que hay en `Código.gs` y pega el contenido completo de **`Code.gs`**.
3. Guarda con el ícono 💾 (o `Ctrl + S`).
4. En el selector de funciones (arriba) elige **`configurarHoja`** y pulsa **▶ Ejecutar**.
5. Google te pedirá permisos:
   - **Revisar permisos** → elige tu cuenta.
   - Si aparece "Google no ha verificado esta app": **Configuración avanzada → Ir a (nombre del proyecto) (no seguro)**. Es normal, porque el script es tuyo.
   - **Permitir**.
6. Vuelve a la hoja: ya debe existir la pestaña **Registros** con los encabezados en naranja.

## 3. Implementar como aplicación web
1. En Apps Script: **Implementar → Nueva implementación**.
2. En el engranaje ⚙️ de "Seleccionar tipo" elige **Aplicación web**.
3. Configura:
   - **Descripción:** `v1`
   - **Ejecutar como:** **Yo** (tu correo)
   - **Quién tiene acceso:** **Cualquier persona** (en algunas versiones en español aparece como *Cualquier usuario*). **No** elijas "Cualquier persona con cuenta de Google".
4. Pulsa **Implementar** y copia la **URL de la aplicación web**. Debe verse así:
   `https://script.google.com/macros/s/AKfy..../exec`

> ⚠️ Usa la URL que termina en **/exec**, no la de prueba que termina en **/dev**.

## 4. Pegar la URL en el HTML
Abre `index.html` y busca esta línea (casi al principio):

```js
const SCRIPT_URL = 'PEGA_AQUI_TU_URL_DE_APPS_SCRIPT';
```

Reemplázala con tu URL:

```js
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfy..../exec';
```

*También puedes pegarla desde la app con el botón ⚙️ → "Probar conexión" → "Guardar". Pero así queda guardada solo en ese celular; en el código sirve para todos.*

## 5. Publicar en GitHub Pages
1. Crea un repositorio (ej. `escandallo`) y sube **solo** `index.html`. El `Code.gs` vive en Google, no en GitHub.
2. **Settings → Pages → Branch: `main` / `(root)` → Save**.
3. En 1–2 minutos queda en `https://TU_USUARIO.github.io/escandallo/`.
4. En el celular, ábrela en Chrome → menú ⋮ → **Agregar a la pantalla principal**, y la usas como una app.

También funciona abriendo `index.html` directo en el navegador del PC.

## 6. Si cambias el Code.gs después
Guardar el código **no** actualiza la web app. Tienes que ir a:
**Implementar → Administrar implementaciones → ✏️ Editar → Versión: Nueva versión → Implementar**.
Así la URL sigue siendo la misma y no tienes que cambiar el HTML.

---

## Cómo se manejó el CORS (para que funcione a la primera)
- **POST:** se envía con `Content-Type: text/plain;charset=utf-8`. Así el navegador no hace la petición previa `OPTIONS` (preflight), que Apps Script no soporta. El script lee el JSON con `JSON.parse(e.postData.contents)`.
- **GET:** `fetch(url + '?limit=300')`. Apps Script redirige a `googleusercontent.com`, que responde con `Access-Control-Allow-Origin: *`, y `fetch` sigue esa redirección solo.
- Las dos respuestas son JSON (`ContentService.MimeType.JSON`), con la forma `{ ok: true/false, ... }`.

## Solución de problemas
| Síntoma | Causa probable | Solución |
|---|---|---|
| "Failed to fetch" / "Sin conexión" | El acceso no está en **Cualquier persona**, o usaste la URL `/dev` | Revisa el paso 3 y usa la URL `/exec` |
| Responde una página HTML de inicio de sesión | Acceso puesto en "con cuenta de Google" | Crea una nueva versión con acceso **Cualquier persona** |
| Cambié el código y no pasa nada | No creaste una versión nueva | Paso 6 |
| La hora sale mal | Zona horaria | Paso 1.4, y en Apps Script: ⚙️ Configuración del proyecto → Zona horaria **America/Bogota** |
| "Reutilizar" carga solo un monto global | El registro se escribió a mano en la hoja (sin la columna *Datos JSON*) | Normal: la app hace lo que puede con los totales |

## Columnas de la hoja `Registros`
Fecha/Hora · Producto · Categoría · Detalle Insumos · Detalle Empaques · Subtotal Materia Prima · Subtotal Empaques Lote · Costo Total Lote · Unidades · Costo Empaque x Unidad · Costo Unitario Total · % Ganancia · Precio Sugerido · Ganancia Total Lote · Datos JSON

> La columna **Datos JSON** guarda el cálculo completo para poder reutilizarlo desde la web. No la borres ni la edites a mano. Puedes ocultarla si te estorba.
