'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { MATCHES_BY_GROUP, ALL_MATCHES, type Match } from '@/lib/matches'

type Score = { home: number | ''; away: number | '' }
type Predictions = Record<string, Score>
type Results = Record<string, { home: number; away: number }>
type PointResult = 'exact' | 'outcome' | 'miss'

type StandingRow = {
  id: string; name: string; points: number; exact: number; outcome: number; miss: number; confirmed: boolean
}

type AllPredsRow = {
  match: Match
  result: { home: number; away: number } | null
  cells: { playerId: string; pred: { home: number; away: number } | null; pointResult: PointResult | null }[]
}

type AllPredsData = { players: { id: string; name: string }[]; rows: AllPredsRow[] }

const GROUPS = Object.keys(MATCHES_BY_GROUP)

function pointColor(r: PointResult | null) {
  if (r === 'exact') return 'cell-exact'
  if (r === 'outcome') return 'cell-outcome'
  if (r === 'miss') return 'cell-miss'
  return 'cell-pending'
}

function fmtPred(pred: { home: number; away: number } | null) {
  if (!pred) return '–'
  return `${pred.home}-${pred.away}`
}

export default function PlayerPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'predictions' | 'standings' | 'all'>('predictions')
  const [predictions, setPredictions] = useState<Predictions>({})
  const [confirmed, setConfirmed] = useState(false)
  const [results, setResults] = useState<Results>({})
  const [standings, setStandings] = useState<StandingRow[]>([])
  const [allPreds, setAllPreds] = useState<AllPredsData | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [filterGroup, setFilterGroup] = useState<string>('all')

  const loadData = useCallback(async () => {
    try {
      const [predRes, resultRes] = await Promise.all([
        fetch('/api/predictions'),
        fetch('/api/results'),
      ])
      if (predRes.status === 401) { router.push('/'); return }
      const predData = await predRes.json()
      const resultData = await resultRes.json()
      setConfirmed(predData.confirmed)
      const normalised: Predictions = {}
      for (const m of ALL_MATCHES) {
        const p = predData.predictions[m.id]
        normalised[m.id] = p ? { home: p.home, away: p.away } : { home: '', away: '' }
      }
      setPredictions(normalised)
      setResults(resultData)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    if (tab === 'standings') {
      fetch('/api/standings').then(r => r.json()).then(setStandings)
    }
    if (tab === 'all') {
      fetch('/api/all-predictions').then(r => r.json()).then(setAllPreds)
    }
  }, [tab])

  function updateScore(matchId: string, side: 'home' | 'away', val: string) {
    if (confirmed) return
    const num = val === '' ? '' : Math.max(0, parseInt(val) || 0)
    setPredictions(prev => ({ ...prev, [matchId]: { ...prev[matchId], [side]: num } }))
  }

  async function handleSave() {
    setSaving(true); setError(''); setSuccess('')
    try {
      const payload: Record<string, { home: number; away: number }> = {}
      for (const m of ALL_MATCHES) {
        const p = predictions[m.id]
        if (p && p.home !== '' && p.away !== '') {
          payload[m.id] = { home: Number(p.home), away: Number(p.away) }
        }
      }
      const res = await fetch('/api/predictions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ predictions: payload }),
      })
      if (!res.ok) { const d = await res.json(); setError(d.error); return }
      setSuccess('Pronósticos guardados correctamente')
    } finally { setSaving(false) }
  }

  async function handleConfirm() {
    const missing = ALL_MATCHES.filter(m => {
      const p = predictions[m.id]
      return !p || p.home === '' || p.away === ''
    })
    if (missing.length > 0) { setError(`Faltan ${missing.length} partido(s) por completar`); return }
    if (!window.confirm('¿Confirmar y bloquear tus pronósticos? Esta acción es irreversible.')) return
    setConfirming(true); setError('')
    try {
      await handleSave()
      const res = await fetch('/api/predictions', { method: 'POST' })
      if (!res.ok) { const d = await res.json(); setError(d.error); return }
      setConfirmed(true)
      setSuccess('¡Pronósticos confirmados y bloqueados!')
    } finally { setConfirming(false) }
  }

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/')
  }

  const completedCount = ALL_MATCHES.filter(m => {
    const p = predictions[m.id]
    return p && p.home !== '' && p.away !== ''
  }).length

  const getMatchResult = (matchId: string): PointResult | null => {
    const res = results[matchId]
    const pred = predictions[matchId]
    if (!res || !pred || pred.home === '' || pred.away === '') return null
    if (pred.home === res.home && pred.away === res.away) return 'exact'
    const predOut = Number(pred.home) > Number(pred.away) ? 'h' : Number(pred.away) > Number(pred.home) ? 'a' : 'd'
    const resOut = res.home > res.away ? 'h' : res.away > res.home ? 'a' : 'd'
    return predOut === resOut ? 'outcome' : 'miss'
  }

  const visibleGroups = filterGroup === 'all' ? GROUPS : [filterGroup]

  return (
    <>
      <nav>
        <span className="brand">⚽ Prode Mundial 2026</span>
        <div className="nav-links">
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Salir</button>
        </div>
      </nav>

      <div className="page">
        <div className="tabs">
          <button className={`tab ${tab === 'predictions' ? 'active' : ''}`} onClick={() => setTab('predictions')}>
            Mis pronósticos
          </button>
          <button className={`tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
            Todos los pronósticos
          </button>
          <button className={`tab ${tab === 'standings' ? 'active' : ''}`} onClick={() => setTab('standings')}>
            Posiciones
          </button>
        </div>

        {/* MY PREDICTIONS */}
        {tab === 'predictions' && (
          <>
            {loading && <div className="loading-center"><span className="spinner" /><span>Cargando...</span></div>}

            {!loading && confirmed && (
              <div className="confirmed-banner">
                <span style={{ fontSize: 20 }}>🔒</span>
                <div>
                  <strong>Pronósticos confirmados y bloqueados</strong>
                  <div style={{ fontSize: 12, marginTop: 2, opacity: 0.8 }}>
                    Tus predicciones ya son visibles para todos los jugadores
                  </div>
                </div>
              </div>
            )}

            {!loading && !confirmed && (
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text2)' }}>Completados</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{completedCount} / {ALL_MATCHES.length}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" onClick={handleSave} disabled={saving}>
                      {saving ? <span className="spinner" /> : 'Guardar'}
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={handleConfirm}
                      disabled={confirming || completedCount < ALL_MATCHES.length}
                    >
                      {confirming ? <span className="spinner" /> : '🔒 Confirmar y bloquear'}
                    </button>
                  </div>
                </div>
                {completedCount < ALL_MATCHES.length && (
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 8 }}>
                    Completá los {ALL_MATCHES.length - completedCount} partido(s) restantes para poder confirmar
                  </div>
                )}
              </div>
            )}

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            {!loading && (
              <>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
                  <button className={`btn btn-sm ${filterGroup === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilterGroup('all')}>Todos</button>
                  {GROUPS.map(g => (
                    <button key={g} className={`btn btn-sm ${filterGroup === g ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilterGroup(g)}>
                      Grupo {g}
                    </button>
                  ))}
                </div>

                {visibleGroups.map(group => (
                  <div key={group} className="group-section">
                    <div className="group-label">Grupo {group}</div>
                    {MATCHES_BY_GROUP[group].map(match => {
                      const pr = getMatchResult(match.id)
                      const res = results[match.id]
                      return (
                        <div key={match.id} className={`match-row ${confirmed ? 'locked' : ''}`}>
                          <span className="team-name team-home">{match.home}</span>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            className="score-input"
                            value={predictions[match.id]?.home ?? ''}
                            onChange={e => updateScore(match.id, 'home', e.target.value)}
                            readOnly={confirmed}
                          />
                          <span className="score-sep">–</span>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            className="score-input"
                            value={predictions[match.id]?.away ?? ''}
                            onChange={e => updateScore(match.id, 'away', e.target.value)}
                            readOnly={confirmed}
                          />
                          <span className="team-name team-away">{match.away}</span>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 50 }}>
                            {res && (
                              <span style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>
                                {res.home}-{res.away}
                              </span>
                            )}
                            {pr && (
                              <span
                                className={`match-result-badge result-${pr}`}
                                title={pr === 'exact' ? 'Exacto' : pr === 'outcome' ? 'Resultado correcto' : 'Error'}
                              />
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </>
            )}
          </>
        )}

        {/* ALL PREDICTIONS */}
        {tab === 'all' && (
          <>
            {!allPreds && <div className="loading-center"><span className="spinner" /><span>Cargando...</span></div>}
            {allPreds && allPreds.players.length === 0 && (
              <div className="alert alert-info">Todavía ningún jugador confirmó sus pronósticos.</div>
            )}
            {allPreds && allPreds.players.length > 0 && (
              <>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
                  <button className={`btn btn-sm ${filterGroup === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilterGroup('all')}>Todos</button>
                  {GROUPS.map(g => (
                    <button key={g} className={`btn btn-sm ${filterGroup === g ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilterGroup(g)}>
                      Grupo {g}
                    </button>
                  ))}
                </div>
                <div className="all-preds-wrap">
                  <table className="all-preds-table">
                    <thead>
                      <tr>
                        <th>Partido</th>
                        <th>Real</th>
                        {allPreds.players.map(p => <th key={p.id}>{p.name}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const filtered = filterGroup === 'all' ? allPreds.rows : allPreds.rows.filter(r => r.match.group === filterGroup)
                        const rows = []
                        let lastGroup = ''
                        for (const row of filtered) {
                          if (row.match.group !== lastGroup) {
                            lastGroup = row.match.group
                            rows.push(
                              <tr key={`g-${row.match.group}`} className="group-header">
                                <td colSpan={2 + allPreds.players.length}>Grupo {row.match.group}</td>
                              </tr>
                            )
                          }
                          rows.push(
                            <tr key={row.match.id}>
                              <td className="match-cell">{row.match.home} vs {row.match.away}</td>
                              <td className="result-cell" style={{ color: row.result ? 'var(--warn)' : 'var(--text2)' }}>
                                {row.result ? `${row.result.home}-${row.result.away}` : '–'}
                              </td>
                              {row.cells.map(cell => (
                                <td key={cell.playerId} className={pointColor(cell.pointResult)}>
                                  {fmtPred(cell.pred)}
                                </td>
                              ))}
                            </tr>
                          )
                        }
                        return rows
                      })()}
                    </tbody>
                  </table>
                </div>
                <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, color: 'var(--text2)' }}>
                  <span><span className="badge badge-exact">Verde</span> = Exacto (3 pts)</span>
                  <span><span className="badge badge-outcome">Azul</span> = Resultado correcto (1 pt)</span>
                  <span><span className="badge badge-miss">Rojo</span> = Error (0 pts)</span>
                </div>
              </>
            )}
          </>
        )}

        {/* STANDINGS */}
        {tab === 'standings' && (
          <>
            {standings.length === 0 && (
              <div className="alert alert-info">No hay datos de posiciones todavía.</div>
            )}
            {standings.length > 0 && (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th className="rank">#</th>
                      <th>Jugador</th>
                      <th style={{ textAlign: 'center' }}>Pts</th>
                      <th style={{ textAlign: 'center' }}>Exactos</th>
                      <th style={{ textAlign: 'center' }}>1pt</th>
                      <th style={{ textAlign: 'center' }}>Errores</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((row, i) => (
                      <tr key={row.id}>
                        <td className={`rank rank-${i + 1}`}>{i + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="avatar">{row.name[0].toUpperCase()}</span>
                            <span>{row.name}</span>
                            {!row.confirmed && <span className="badge badge-pending">sin confirmar</span>}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}><span className="pts-badge">{row.points}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-exact">{row.exact}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-outcome">{row.outcome}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-miss">{row.miss}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
