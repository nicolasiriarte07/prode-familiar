import { NextResponse } from 'next/server'
import { getUsers, getPredictions, getResults, isConfirmed } from '@/lib/kv'
import { ALL_MATCHES } from '@/lib/matches'
import { calcPoints } from '@/lib/scoring'

export async function GET() {
  const [users, results] = await Promise.all([getUsers(), getResults()])
  const players = users.filter((u) => !u.isAdmin)

  const standings = await Promise.all(
    players.map(async (player) => {
      const confirmed = await isConfirmed(player.id)
      if (!confirmed) return { id: player.id, name: player.name, points: 0, exact: 0, outcome: 0, miss: 0, confirmed: false }

      const preds = await getPredictions(player.id)
      let points = 0, exact = 0, outcome = 0, miss = 0

      for (const match of ALL_MATCHES) {
        const result = results[match.id]
        const pred = preds[match.id]
        if (!result || !pred) continue
        const r = calcPoints(pred, result)
        points += r.points
        if (r.result === 'exact') exact++
        else if (r.result === 'outcome') outcome++
        else miss++
      }

      return { id: player.id, name: player.name, points, exact, outcome, miss, confirmed: true }
    })
  )

  standings.sort((a, b) => b.points - a.points)
  return NextResponse.json(standings)
}
