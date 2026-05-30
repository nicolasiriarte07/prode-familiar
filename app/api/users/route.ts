import { NextRequest, NextResponse } from 'next/server'
import { getUsers, saveUsers, User } from '@/lib/kv'
import { getSession } from '@/lib/session'
import { randomUUID } from 'crypto'

export async function GET() {
  const session = await getSession()
  if (!session?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const users = await getUsers()
  return NextResponse.json(users.filter((u) => !u.isAdmin))
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { name, pin } = await req.json()
  if (!name || !pin) {
    return NextResponse.json({ error: 'Nombre y PIN requeridos' }, { status: 400 })
  }

  const users = await getUsers()
  if (users.find((u) => u.name.toLowerCase() === name.toLowerCase())) {
    return NextResponse.json({ error: 'Ya existe un jugador con ese nombre' }, { status: 400 })
  }

  const newUser: User = { id: randomUUID(), name, pin, isAdmin: false }
  await saveUsers([...users, newUser])
  return NextResponse.json(newUser)
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await req.json()
  const users = await getUsers()
  await saveUsers(users.filter((u) => u.id !== id))
  return NextResponse.json({ ok: true })
}
