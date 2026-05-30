export type Match = {
  id: string
  group: string
  home: string
  away: string
}

const GROUPS: Record<string, string[]> = {
  A: ['México', 'Corea del Sur', 'Sudáfrica', 'República Checa'],
  B: ['Canadá', 'Suiza', 'Catar', 'Bosnia y Herzegovina'],
  C: ['Brasil', 'Marruecos', 'Escocia', 'Haití'],
  D: ['Estados Unidos', 'Australia', 'Paraguay', 'Turquía'],
  E: ['Alemania', 'Ecuador', 'Costa de Marfil', 'Curazao'],
  F: ['Países Bajos', 'Japón', 'Túnez', 'Suecia'],
  G: ['Bélgica', 'Irán', 'Egipto', 'Nueva Zelanda'],
  H: ['España', 'Uruguay', 'Arabia Saudita', 'Cabo Verde'],
  I: ['Francia', 'Senegal', 'Noruega', 'Irak'],
  J: ['Argentina', 'Austria', 'Argelia', 'Jordania'],
  K: ['Portugal', 'Colombia', 'Uzbekistán', 'RD Congo'],
  L: ['Inglaterra', 'Croacia', 'Panamá', 'Ghana'],
}

function generateGroupMatches(group: string, teams: string[]): Match[] {
  const matches: Match[] = []
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      const matchNum = matches.length + 1
      matches.push({
        id: `${group}${matchNum}`,
        group,
        home: teams[i],
        away: teams[j],
      })
    }
  }
  return matches
}

export const ALL_MATCHES: Match[] = Object.entries(GROUPS).flatMap(([group, teams]) =>
  generateGroupMatches(group, teams)
)

export const MATCHES_BY_GROUP: Record<string, Match[]> = Object.fromEntries(
  Object.entries(GROUPS).map(([group, teams]) => [group, generateGroupMatches(group, teams)])
)

export const MATCH_MAP: Record<string, Match> = Object.fromEntries(
  ALL_MATCHES.map((m) => [m.id, m])
)
