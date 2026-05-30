import { Redis } from '@upstash/redis'

export const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
})

export type User = {
  id: string
  name: string
  pin: string
  isAdmin: boolean
}

export type Predictions = Record<string, { home: number; away: number }>
export type Results = Record<string, { home: number; away: number }>

export async function getUsers(): Promise<User[]> {
  const users = await redis.get<User[]>('users')
  return users ?? []
}

export async function saveUsers(users: User[]): Promise<void> {
  await redis.set('users', users)
}

export async function getPredictions(userId: string): Promise<Predictions> {
  const preds = await redis.get<Predictions>(`predictions:${userId}`)
  return preds ?? {}
}

export async function savePredictions(userId: string, preds: Predictions): Promise<void> {
  await redis.set(`predictions:${userId}`, preds)
}

export async function isConfirmed(userId: string): Promise<boolean> {
  const val = await redis.get<boolean>(`confirmed:${userId}`)
  return val === true
}

export async function confirmUser(userId: string): Promise<void> {
  await redis.set(`confirmed:${userId}`, true)
}

export async function getResults(): Promise<Results> {
  const results = await redis.get<Results>('results')
  return results ?? {}
}

export async function saveResults(results: Results): Promise<void> {
  await redis.set('results', results)
}
