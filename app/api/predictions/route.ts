import { NextRequest, NextResponse } from 'next/server'
import { getPredictions, savePredictions, isConfirmed, confirmUser } from '@/lib/kv'
import { getSession } from '@/lib/session'
import { ALL_MATCHES } from '@/lib/matches'

export async function GET() {
  const session = await getSession()
  if (!session || session.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const preds = await getPredictions(session.id)
  const confirmed = await isConfirmed(session.id)
  return NextResponse.json({ predictions: preds, confirmed })
}

export async function PUT(req: NextRequest) {
  const session = await getSession()
  if (!session || session.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const confirmed = await isConfirmed(session.id)
  if (confirmed) {
    return NextResponse.json({ error: 'Ya confirmaste tus pronósticos' }, { status: 400 })
  }

  const { predictions } = await req.json()
  await savePredictions(session.id, predictions)
  return NextResponse.json({ ok: true })
}

export async function POST() {
  const session = await getSession()
  if (!session || session.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const alreadyConfirmed = await isConfirmed(session.id)
  if (alreadyConfirmed) {
    return NextResponse.json({ error: 'Ya confirmaste' }, { status: 400 })
  }

  const preds = await getPredictions(session.id)
  const missing = ALL_MATCHES.filter((m) => {
    const p = preds[m.id]
    return !p || p.home == null || p.away == null
  })

  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Faltan ${missing.length} partido(s) por completar` },
      { status: 400 }
    )
  }

  await confirmUser(session.id)
  return NextResponse.json({ ok: true })
}
