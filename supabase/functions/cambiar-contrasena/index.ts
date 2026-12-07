// Edge Function: el administrador asigna una nueva contraseña a un usuario.
// Solo la puede usar un administrador. La service_role key vive solo aquí (servidor).
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder(405, { error: 'Método no permitido' })

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // 1) ¿Quién llama? Usamos su propio token para verificar que sea administrador
  const authHeader = req.headers.get('Authorization') ?? ''
  const cliente = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } })
  const { data: auth } = await cliente.auth.getUser()
  if (!auth.user) return responder(401, { error: 'Debes iniciar sesión' })

  const { data: esAdmin, error: rpcError } = await cliente.rpc('es_admin')
  if (rpcError || !esAdmin) return responder(403, { error: 'Solo un administrador puede cambiar contraseñas' })

  // 2) Validar datos
  let body: { id?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return responder(400, { error: 'Datos inválidos' })
  }
  const id = body.id?.trim()
  const password = body.password ?? ''
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return responder(400, { error: 'Usuario inválido' })
  if (password.length < 6) return responder(400, { error: 'La contraseña debe tener al menos 6 caracteres' })

  // 3) Asignar la nueva contraseña
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await admin.auth.admin.updateUserById(id, { password })
  if (error) {
    const noExiste = /not.?found/i.test(error.message)
    return responder(400, { error: noExiste ? 'El usuario ya no existe' : error.message })
  }

  return responder(200, { id })
})
