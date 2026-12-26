import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Card } from '../../../components/ui/Card'
import { useAuth } from '../../auth/hooks/useAuth'
import { useContactoMutations } from '../hooks/useContactoMutations'
import type { ContactoInput } from '../types'
import { ContactoForm } from './ContactoForm'

export function ContactoNuevo() {
  const navigate = useNavigate()
  const { user, esAdmin } = useAuth()
  const { crear, saving, error } = useContactoMutations()
  // Contactos registrados en esta visita (sirve también para vaciar el formulario)
  const [registrados, setRegistrados] = useState(0)

  async function handleSubmit(input: ContactoInput) {
    const creado = await crear({ ...input, registrado_por: user?.id })
    if (!creado) return
    if (esAdmin) return navigate(`/contactos/${creado.id}`, { replace: true })
    // El colaborador solo ve los que tiene asignados: no se abre la ficha
    setRegistrados((n) => n + 1)
    window.scrollTo({ top: 0 })
  }

  return (
    <Card>
      {registrados > 0 && (
        <div className="mb-4">
          <Alert type="success">Contacto registrado. Lo verá en su lista la persona que lo tenga asignado.</Alert>
        </div>
      )}
      <ContactoForm key={registrados} saving={saving} error={error} onSubmit={handleSubmit} onCancel={() => navigate(-1)} />
    </Card>
  )
}
