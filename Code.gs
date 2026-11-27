/**
 * ============================================================
 *  CALCULADORA DE COSTOS Y ESCANDALLO — Backend Google Apps Script
 *  Hoja de destino: "Registros"
 *  - doPost: guarda un cálculo (body JSON enviado como text/plain)
 *  - doGet : devuelve los últimos registros en JSON
 * ============================================================
 */

const SHEET_NAME = 'Registros';

const HEADERS = [
  'Fecha/Hora',              // 1  A
  'Producto',                // 2  B
  'Categoría',               // 3  C
  'Detalle Insumos',         // 4  D
  'Detalle Empaques',        // 5  E
  'Subtotal Materia Prima',  // 6  F
  'Subtotal Empaques Lote',  // 7  G
  'Costo Total Lote',        // 8  H
  'Unidades',                // 9  I
  'Costo Empaque x Unidad',  // 10 J
  'Costo Unitario Total',    // 11 K
  '% Ganancia',              // 12 L
  'Precio Sugerido',         // 13 M
  'Ganancia Total Lote',     // 14 N
  'Datos JSON'               // 15 O  (para "Reutilizar" desde la web)
];

/**
 * Ejecútala UNA vez desde el editor (botón ▶ Ejecutar) para crear la hoja
 * con encabezados y formatos, y para autorizar los permisos del script.
 */
function configurarHoja() {
  const sh = getSheet_();
  SpreadsheetApp.getActiveSpreadsheet().toast('Hoja "' + SHEET_NAME + '" lista ✅');
  return sh.getName();
}

/* ======================= POST: guardar ======================= */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ ok: false, error: 'No se recibieron datos.' });
    }
    const d = JSON.parse(e.postData.contents);

    if (!d.producto || String(d.producto).trim() === '') {
      return json_({ ok: false, error: 'El nombre del producto es obligatorio.' });
    }

    lock.waitLock(15000);
    const sh = getSheet_();

    const fila = [
      new Date(),
      txt_(d.producto),
      txt_(d.categoria || 'Otros'),
      txt_(d.detalleInsumos, 5000),
      txt_(d.detalleEmpaques, 5000),
      num_(d.subtotalMP),
      num_(d.subtotalEmpaques),
      num_(d.costoTotalLote),
      num_(d.unidades),
      num_(d.costoEmpaqueUnidad),
      num_(d.costoUnitario),
      num_(d.porcentajeGanancia),
      num_(d.precioSugerido),
      num_(d.gananciaTotal),
      JSON.stringify(d.datos || {})
    ];

    sh.appendRow(fila);
    const row = sh.getLastRow();
    return json_({ ok: true, id: row, mensaje: 'Registro guardado en la fila ' + row });

  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/* ======================= GET: historial ======================= */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (params.action === 'ping') return json_({ ok: true, mensaje: 'Conexión correcta' });

    const limit = Math.min(Math.max(parseInt(params.limit, 10) || 100, 1), 1000);
    const sh = getSheet_();
    const lastRow = sh.getLastRow();
    if (lastRow < 2) return json_({ ok: true, registros: [] });

    const start = Math.max(2, lastRow - limit + 1);
    const n = lastRow - start + 1;
    const values = sh.getRange(start, 1, n, HEADERS.length).getValues();
    const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || 'America/Bogota';

    const registros = values.map(function (r, i) {
      let datos = null;
      try { datos = r[14] ? JSON.parse(r[14]) : null; } catch (_) { datos = null; }
      const fecha = r[0] instanceof Date
        ? Utilities.formatDate(r[0], tz, 'dd/MM/yyyy HH:mm')
        : String(r[0]);
      return {
        id: start + i,
        fecha: fecha,
        producto: String(r[1]),
        categoria: String(r[2]),
        detalleInsumos: String(r[3]),
        detalleEmpaques: String(r[4]),
        subtotalMP: Number(r[5]) || 0,
        subtotalEmpaques: Number(r[6]) || 0,
        costoTotalLote: Number(r[7]) || 0,
        unidades: Number(r[8]) || 0,
        costoEmpaqueUnidad: Number(r[9]) || 0,
        costoUnitario: Number(r[10]) || 0,
        porcentajeGanancia: Number(r[11]) || 0,
        precioSugerido: Number(r[12]) || 0,
        gananciaTotal: Number(r[13]) || 0,
        datos: datos
      };
    }).reverse(); // más recientes primero

    return json_({ ok: true, registros: registros });

  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* ======================= Utilidades ======================= */
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);

  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#ea580c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
    sh.getRange('F:H').setNumberFormat('$#,##0');
    sh.getRange('I:I').setNumberFormat('0');
    sh.getRange('J:K').setNumberFormat('$#,##0');
    sh.getRange('L:L').setNumberFormat('0"%"');
    sh.getRange('M:N').setNumberFormat('$#,##0');
    sh.setColumnWidth(4, 320);
    sh.setColumnWidth(5, 320);
    sh.setColumnWidth(15, 120);
  }
  return sh;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function num_(v) {
  const n = Number(v);
  return isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

// Evita inyección de fórmulas (=, +, -, @) y limita la longitud
function txt_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 300);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
