/** A few TCGdex answers, with the oddities the app has to handle. */
const card = (id: string, name: string, image = true) => ({
  id,
  localId: id.slice(id.lastIndexOf('-') + 1),
  name,
  ...(image && { image: `https://assets.tcgdex.net/fr/${id}` }),
})
const set = (id: string, name: string, official: number) => ({
  id,
  name,
  cardCount: { official, total: official },
})

const ANSWERS: Record<string, unknown> = {
  'fr/series': [{ id: 'pl' }, { id: 'sv' }, { id: 'tcgp' }],
  'fr/series/pl': {
    id: 'pl',
    name: 'Platine',
    releaseDate: '2009-02-11',
    sets: [set('pl1', 'Platine', 127)],
  },
  'fr/series/sv': {
    id: 'sv',
    name: 'Écarlate et Violet',
    releaseDate: '2023-03-31',
    sets: [set('sv01', 'Écarlate et Violet', 198), set('sv03.5', '151', 165)],
  },
  'fr/series/tcgp': {
    id: 'tcgp',
    name: 'Pocket',
    releaseDate: '2024-10-30',
    sets: [set('A1', 'Pocket', 226)],
  },
  // In no series, and unknown in French.
  'en/sets/pl4': { ...set('pl4', 'Arceus', 99), serie: { id: 'pl' } },
  'fr/cards': [
    card('sv03.5-100', 'Voltorbe'),
    card('sv03.5-025', 'Pikachu'),
    card('sv03.5-101', 'Énergie de Combat au nom bien trop long pour une vignette'),
    card('sv03.5-026', 'Raichu'),
    card('sv03.5-006', 'Dracaufeu-ex'),
    card('sv01-025', 'Flamiaou'),
    card('pl1-1', 'Étourvol', false),
    card('pl4-AR1', 'Arceus', false),
    card('A1-025', 'Pikachu'),
  ],
  'en/cards': [{ ...card('pl1-1', 'Staravia'), image: 'https://assets.tcgdex.net/en/pl1-1' }],
  'fr/cards?variants.normal=true': [
    card('sv03.5-025', 'Pikachu'),
    card('sv03.5-026', 'Raichu'),
    card('sv03.5-100', 'Voltorbe'),
    card('sv01-025', 'Flamiaou'),
  ],
  'fr/cards?variants.reverse=true': [
    card('sv03.5-025', 'Pikachu'),
    card('sv03.5-026', 'Raichu'),
    card('pl1-1', 'Étourvol'),
  ],
  'fr/cards?variants.holo=true': [card('sv03.5-006', 'Dracaufeu-ex'), card('sv03.5-026', 'Raichu')],
  'fr/cards?rarity=Commune': [card('sv03.5-025', 'Pikachu')],
}

export function answerTcgdex(url: string): unknown {
  return ANSWERS[url.replace('https://api.tcgdex.net/v2/', '')]
}

export const fakeFetch = (input: RequestInfo | URL): Promise<Response> => {
  const answer = answerTcgdex(String(input))
  return Promise.resolve(
    answer === undefined ? new Response('', { status: 404 }) : Response.json(answer),
  )
}
