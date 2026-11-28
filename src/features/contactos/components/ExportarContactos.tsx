import { useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { exportarExcel, exportarPdf } from '../exportar'
import type { ContactoConRelaciones } from '../types'

type Formato = 'excel' | 'pdf'

/** Botones para descargar la lista (ya filtrada) de contactos en Excel o PDF */
export function ExportarContactos({ contactos }: { contactos: ContactoConRelaciones[] }) {
  const [exportando, setExportando] = useState<Formato | null>(null)

  const exportar = async (formato: Formato) => {
    setExportando(formato)
    try {
      await (formato === 'excel' ? exportarExcel(contactos) : exportarPdf(contactos))
    } catch (e) {
      console.error(e)
      alert('No se pudo generar el archivo. Intenta de nuevo.')
    } finally {
      setExportando(null)
    }
  }

  const deshabilitado = contactos.length === 0 || exportando !== null

  return (
    <div className="flex gap-2">
      <Button
        variant="secondary"
        onClick={() => exportar('excel')}
        loading={exportando === 'excel'}
        disabled={deshabilitado}
      >
        {exportando !== 'excel' && <FileSpreadsheet />}
        Excel
      </Button>
      <Button variant="secondary" onClick={() => exportar('pdf')} loading={exportando === 'pdf'} disabled={deshabilitado}>
        {exportando !== 'pdf' && <FileText />}
        PDF
      </Button>
    </div>
  )
}
