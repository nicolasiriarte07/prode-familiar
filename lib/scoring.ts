export type Score = { home: number; away: number }

function getOutcome(score: Score): 'home' | 'away' | 'draw' {
  if (score.home > score.away) return 'home'
  if (score.away > score.home) return 'away'
  return 'draw'
}

export type PointResult = 'exact' | 'outcome' | 'miss'

export function calcPoints(prediction: Score, result: Score): { points: number; result: PointResult } {
  if (prediction.home === result.home && prediction.away === result.away) {
    return { points: 3, result: 'exact' }
  }
  if (getOutcome(prediction) === getOutcome(result)) {
    return { points: 1, result: 'outcome' }
  }
  return { points: 0, result: 'miss' }
}
