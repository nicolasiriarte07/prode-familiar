'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { MATCHES_BY_GROUP, ALL_MATCHES, type Match } from '@/lib/matches'

type User = { id: string; name: string; pin: string; isAdmin: boolean }
type Results = Record<string, { home: number; away: number }>
type StandingRow = { id: string; name: string; points: number; exact: number; outcome: number; miss: number; confirmed: boolean }

const GROUPS = Object.keys(MATCHES_BY_GROUP)

export default function AdminPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'users' | 'results' | 'standings'>('results')
  const [users, setUsers] = useState<User[]>([])
  const [results, setResults] = useState<Results>({})
  const [standings, setStandings] = useState<StandingRow[]>([])
  const [newName, setNewName] = useState('')
  const [newPin, setNewPin] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filterGroup, setFilterGroup] = useState<string>('all')
  const [editResults, setEditResults] = useState<Record<string, { home: string; away: string }>>({})
  const [savingMatch, setSavingMatch] = useState<string | null>(null)

  const loadInitial = useCallback(async () => {
    const [usersRes, resultsRes] = await Promise.all([
      fetch('/api/users'),
      fetch('/api/results'),
    ])
    if (usersRes.status === 401) { router.push('/'); return }
    setUsers(await usersRes.json())
    const r: Results = await resultsRes.json()
    setResults(r)
    const init: Record<string, { home: string; away: string }> = {}
    for (const m of ALL_MATCHES) {
      init[m.id] = r[m.id] ? { home: String(r[m.id].home), away: String(r[m.id].away) } : { home: '', away: '' }
    }
    setEditResults(init)
  }, [router])

  useEffect(() => { loadInitial() }, [loadInitial])

  useEffect(() => {
    if (tab === 'standings') {
      fetch('/api/standings').then(r => r.json()).then(setStandings)
    }
  }, [tab])

  async function addUser() {
    setError(''); setSuccess('')
    if (!newName.trim() || !newPin.trim()) { setError('Completá nombre y PIN'); return }
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), pin: newPin.trim() }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); return }
    setUsers(prev => [...prev, data])
    setNewName(''); setNewPin('')
    setSuccess(`Jugador "${data.name}" creado con PIN ${data.pin}`)
  }

  async function deleteUser(id: string, name: string) {
    if (!window.confirm(`¿Eliminar al jugador "${name}"?`)) return
    await fetch('/api/users', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    setUsers(prev => prev.filter(u => u.id !== id))
  }

  async function saveResult(matchId: string) {
    const e = editResults[matchId]
    if (e.home === '' || e.away === '') return
    setSavingMatch(matchId)
    await fetch('/api/results', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, home: Number(e.home), away: Number(e.away) }),
    })
    setResults(prev => ({ ...prev, [matchId]: { home: Number(e.home), away: Number(e.away) } }))
    setSavingMatch(null)
  }

  async function clearResult(matchId: string) {
    await fetch('/api/results', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matchId }) })
    setResults(prev => { const n = { ...prev }; delete n[matchId]; return n })
    setEditResults(prev => ({ ...prev, [matchId]: { home: '', away: '' } }))
  }

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/')
  }

  const visibleGroups = filterGroup === 'all' ? GROUPS : [filterGroup]
  const resultsCount = Object.keys(results).length

  return (
    <>
      <nav>
        <span className="brand">⚽ Admin – Prode 2026</span>
        <div className="nav-links">
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Salir</button>
        </div>
      </nav>

      <div className="page">
        <div className="tabs">
          <button className={`tab ${tab === 'results' ? 'active' : ''}`} onClick={() => setTab('results')}>
            Cargar resultados
          </button>
          <button className={`tab ${tab === 'standings' ? 'active' : ''}`} onClick={() => setTab('standings')}>
            Posiciones
          </button>
          <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            Jugadores
          </button>
        </div>

        {/* RESULTS */}
        {tab === 'results' && (
          <>
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>Resultados cargados</div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{resultsCount} / {ALL_MATCHES.length}</div>
                </div>
                <div style={{ fontSize: 32 }}>📋</div>
              </div>
            </div>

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
                  const done = !!results[match.id]
                  const e = editResults[match.id] ?? { home: '', away: '' }
                  return (
                    <div key={match.id} className={`result-row ${done ? 'done' : ''}`}>
                      <span style={{ fontWeight: 500, textAlign: 'right' }}>{match.home}</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        className="score-input"
                        value={e.home}
                        onChange={ev => setEditResults(prev => ({ ...prev, [match.id]: { ...prev[match.id], home: ev.target.value } }))}
                      />
                      <span className="score-sep">–</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        className="score-input"
                        value={e.away}
                        onChange={ev => setEditResults(prev => ({ ...prev, [match.id]: { ...prev[match.id], away: ev.target.value } }))}
                      />
                      <span style={{ fontWeight: 500 }}>{match.away}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => saveResult(match.id)}
                          disabled={savingMatch === match.id || e.home === '' || e.away === ''}
                        >
                          {savingMatch === match.id ? <span className="spinner" style={{ width: 12, height: 12 }} /> : done ? '✓ Actualizar' : 'Guardar'}
                        </button>
                        {done && (
                          <button className="btn btn-danger btn-sm" onClick={() => clearResult(match.id)}>✕</button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
          </>
        )}

        {/* STANDINGS */}
        {tab === 'standings' && (
          <>
            {standings.length === 0 && (
              <div className="alert alert-info">No hay posiciones todavía.</div>
            )}
            {standings.length > 0 && (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Jugador</th>
                      <th style={{ textAlign: 'center' }}>Pts</th>
                      <th style={{ textAlign: 'center' }}>Exactos</th>
                      <th style={{ textAlign: 'center' }}>1pt</th>
                      <th style={{ textAlign: 'center' }}>Errores</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((row, i) => (
                      <tr key={row.id}>
                        <td className={`rank rank-${i + 1}`}>{i + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="avatar">{row.name[0].toUpperCase()}</span>
                            {row.name}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}><span className="pts-badge">{row.points}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-exact">{row.exact}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-outcome">{row.outcome}</span></td>
                        <td style={{ textAlign: 'center' }}><span className="badge badge-miss">{row.miss}</span></td>
                        <td>{row.confirmed ? <span className="badge badge-exact">🔒 Confirmado</span> : <span className="badge badge-pending">Pendiente</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <>
            <div className="card">
              <div className="card-title">Crear jugador</div>
              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Nombre</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Nombre del jugador"
                    onKeyDown={e => e.key === 'Enter' && addUser()}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>PIN</label>
                  <input
                    type="text"
                    value={newPin}
                    onChange={e => setNewPin(e.target.value)}
                    placeholder="PIN numérico"
                    onKeyDown={e => e.key === 'Enter' && addUser()}
                  />
                </div>
                <button className="btn btn-primary" onClick={addUser}>Crear</button>
              </div>
            </div>

            <div className="card-title">Jugadores ({users.length})</div>
            {users.length === 0 && (
              <div className="alert alert-info">No hay jugadores todavía. Creá el primero.</div>
            )}
            {users.map(u => (
              <div key={u.id} className="user-row">
                <div className="user-info">
                  <span className="avatar">{u.name[0].toUpperCase()}</span>
                  <div>
                    <div style={{ fontWeight: 500 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text2)' }}>PIN: {u.pin}</div>
                  </div>
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u.id, u.name)}>Eliminar</button>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  )
}
