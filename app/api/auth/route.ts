import { NextRequest, NextResponse } from 'next/server'
import { getUsers, saveUsers, User } from '@/lib/kv'
import { setSessionCookie, clearSessionCookie } from '@/lib/session'

const ADMIN_ID = 'admin'
const ADMIN_PIN = 'admin1234'

export async function POST(req: NextRequest) {
  const { name, pin } = await req.json()

  if (!name || !pin) {
    return NextResponse.json({ error: 'Nombre y PIN requeridos' }, { status: 400 })
  }

  // Admin login
  if (name.toLowerCase() === 'admin' && pin === ADMIN_PIN) {
    const adminUser: User = { id: ADMIN_ID, name: 'Admin', pin: ADMIN_PIN, isAdmin: true }
    const users = await getUsers()
    if (!users.find((u) => u.id === ADMIN_ID)) {
      await saveUsers([adminUser, ...users])
    }
    const res = NextResponse.json({ ok: true, isAdmin: true })
    res.headers.set('Set-Cookie', setSessionCookie(ADMIN_ID))
    return res
  }

  const users = await getUsers()
  const user = users.find((u) => u.name.toLowerCase() === name.toLowerCase() && u.pin === pin && !u.isAdmin)
  if (!user) {
    return NextResponse.json({ error: 'Nombre o PIN incorrecto' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true, isAdmin: false })
  res.headers.set('Set-Cookie', setSessionCookie(user.id))
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.headers.set('Set-Cookie', clearSessionCookie())
  return res
}
