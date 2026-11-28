import { formatFecha, hoyISO } from '../../lib/format'
import { NOMBRE_APP } from '../../lib/marca'
import { ESTADOS, type ContactoConRelaciones } from './types'

/** Columnas exportadas: título, ancho en Excel y cómo obtener el valor */
const COLUMNAS: { titulo: string; ancho: number; valor: (c: ContactoConRelaciones) => string }[] = [
  { titulo: 'Nombre', ancho: 28, valor: (c) => c.nombre },
  { titulo: 'Teléfono', ancho: 16, valor: (c) => c.telefono ?? '' },
  { titulo: 'Dirección', ancho: 30, valor: (c) => c.direccion ?? '' },
  { titulo: 'Lugar de contacto', ancho: 20, valor: (c) => c.lugar_contacto ?? '' },
  { titulo: 'Fecha de contacto', ancho: 16, valor: (c) => formatFecha(c.fecha_contacto) },
  { titulo: 'Estado', ancho: 16, valor: (c) => ESTADOS[c.estado]?.label ?? c.estado },
  { titulo: 'Asignado a', ancho: 20, valor: (c) => c.asignado?.nombre ?? 'Sin asignar' },
  { titulo: 'Próxima llamada', ancho: 16, valor: (c) => (c.proxima_llamada ? formatFecha(c.proxima_llamada) : '') },
  { titulo: 'Observaciones', ancho: 40, valor: (c) => c.observaciones ?? '' },
]

const nombreArchivo = (ext: string) => `contactos-${hoyISO()}.${ext}`

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportarExcel(contactos: ContactoConRelaciones[]) {
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  libro.creator = NOMBRE_APP
  const hoja = libro.addWorksheet('Contactos', { views: [{ state: 'frozen', ySplit: 1 }] })

  hoja.columns = COLUMNAS.map((col) => ({ header: col.titulo, width: col.ancho }))
  contactos.forEach((c) => hoja.addRow(COLUMNAS.map((col) => col.valor(c))))

  const encabezado = hoja.getRow(1)
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } }
  hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNAS.length } }
  hoja.getColumn(COLUMNAS.length).alignment = { wrapText: true, vertical: 'top' }

  const buffer = await libro.xlsx.writeBuffer()
  descargar(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    nombreArchivo('xlsx')
  )
}

export async function exportarPdf(contactos: ContactoConRelaciones[]) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })

  doc.setFontSize(14)
  doc.text('Contactos', 40, 40)
  doc.setFontSize(9)
  doc.setTextColor(100)
  doc.text(`${NOMBRE_APP} · ${contactos.length} contacto${contactos.length === 1 ? '' : 's'} · ${formatFecha(hoyISO())}`, 40, 56)

  autoTable(doc, {
    startY: 70,
    head: [COLUMNAS.map((c) => c.titulo)],
    body: contactos.map((c) => COLUMNAS.map((col) => col.valor(c))),
    styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: [51, 65, 85] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { [COLUMNAS.length - 1]: { cellWidth: 160 } },
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      const pagina = doc.getCurrentPageInfo().pageNumber
      doc.setFontSize(8)
      doc.setTextColor(150)
      doc.text(`Página ${pagina}`, doc.internal.pageSize.getWidth() - 40, doc.internal.pageSize.getHeight() - 20, {
        align: 'right',
      })
    },
  })

  doc.save(nombreArchivo('pdf'))
}
