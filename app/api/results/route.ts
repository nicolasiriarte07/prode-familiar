import { NextRequest, NextResponse } from 'next/server'
import { getResults, saveResults } from '@/lib/kv'
import { getSession } from '@/lib/session'

export async function GET() {
  const results = await getResults()
  return NextResponse.json(results)
}

export async function PUT(req: NextRequest) {
  const session = await getSession()
  if (!session?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { matchId, home, away } = await req.json()
  if (!matchId || home == null || away == null) {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  }

  const results = await getResults()
  results[matchId] = { home: Number(home), away: Number(away) }
  await saveResults(results)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { matchId } = await req.json()
  const results = await getResults()
  delete results[matchId]
  await saveResults(results)
  return NextResponse.json({ ok: true })
}
