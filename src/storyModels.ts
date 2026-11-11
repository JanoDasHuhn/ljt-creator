// Relative cost estimates, not guaranteed per-story usage. Reviewed 2026-11-11
// against developer.puter.com/ai model cards. Output length also affects cost.
export const storyModels = [
  { id: 'openai/gpt-4.1-mini', name: 'GPT-4.1 Mini', usage: 'Low' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', usage: 'Very low' },
  { id: 'google/gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash-Lite', usage: 'Low' },
  { id: 'openai/gpt-4.1', name: 'GPT-4.1', usage: 'Middle' },
  { id: 'claude-sonnet-5', name: 'Claude Sonnet 5', usage: 'Very high' },
] as const
export type StoryModel = typeof storyModels[number]['id']
