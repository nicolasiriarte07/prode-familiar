import { NextResponse } from 'next/server'
import { getUsers, getPredictions, getResults, isConfirmed } from '@/lib/kv'
import { ALL_MATCHES } from '@/lib/matches'
import { calcPoints } from '@/lib/scoring'

export async function GET() {
  const [users, results] = await Promise.all([getUsers(), getResults()])
  const players = users.filter((u) => !u.isAdmin)

  const confirmedPlayers = await Promise.all(
    players.map(async (p) => ({ player: p, confirmed: await isConfirmed(p.id) }))
  )
  const activePlayers = confirmedPlayers.filter((x) => x.confirmed).map((x) => x.player)

  const playerPreds = await Promise.all(
    activePlayers.map(async (p) => ({ player: p, preds: await getPredictions(p.id) }))
  )

  const rows = ALL_MATCHES.map((match) => {
    const result = results[match.id] ?? null
    const cells = playerPreds.map(({ player, preds }) => {
      const pred = preds[match.id] ?? null
      let pointResult = null
      if (pred && result) {
        pointResult = calcPoints(pred, result).result
      }
      return { playerId: player.id, pred, pointResult }
    })
    return { match, result, cells }
  })

  return NextResponse.json({ players: activePlayers, rows })
}
