export const storyThemes = [
  { id: 'auto', de: 'Überrasch mich', en: 'Surprise me', prompt: 'Choose an everyday theme that fits the candidate vocabulary.' },
  { id: 'everyday', de: 'Alltag', en: 'Daily life', prompt: 'A small everyday problem at home or in the neighborhood.' },
  { id: 'food', de: 'Essen & Kochen', en: 'Food & cooking', prompt: 'Preparing or sharing a meal, or visiting a cafe.' },
  { id: 'travel', de: 'Unterwegs', en: 'Out and about', prompt: 'A short outing or journey with one clear destination.' },
  { id: 'friends', de: 'Freundschaft', en: 'Friendship', prompt: 'Two friends help each other with a small practical problem.' },
  { id: 'nature', de: 'Natur', en: 'Nature', prompt: 'A walk in a park or another familiar outdoor setting.' },
] as const
export type StoryTheme = typeof storyThemes[number]['id']
