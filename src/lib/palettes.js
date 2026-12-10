export const PALETTES = [
  { id: 'classic', name: 'Hogwarts Parchment', colors: ['#dfc89c', '#3c3a44'] },
  { id: 'gryffindor', name: 'Gryffindor', colors: ['#8a3544', '#c89b45'] },
  { id: 'slytherin', name: 'Slytherin', colors: ['#34604d', '#bcc6c3'] },
  { id: 'ravenclaw', name: 'Ravenclaw', colors: ['#365580', '#ad7c50'] },
  { id: 'hufflepuff', name: 'Hufflepuff', colors: ['#d3af58', '#35312a'] },
]

export function normalizePalette(value) {
  if (value === 'sage') return 'slytherin'
  if (value === 'clay') return 'gryffindor'
  return PALETTES.some(({ id }) => id === value) ? value : 'classic'
}
