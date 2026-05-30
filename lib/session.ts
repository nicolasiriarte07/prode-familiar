import { cookies } from 'next/headers'
import { getUsers, User } from './kv'

const SESSION_COOKIE = 'prode_session'

export async function getSession(): Promise<User | null> {
  const cookieStore = cookies()
  const userId = cookieStore.get(SESSION_COOKIE)?.value
  if (!userId) return null
  const users = await getUsers()
  return users.find((u) => u.id === userId) ?? null
}

export function setSessionCookie(userId: string): string {
  return `${SESSION_COOKIE}=${userId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}
