export type QuizReaction = { mistakes: number; mood: 'idle' | 'happy' | 'angry' | 'reallyangry' | 'sad' }
export const initialQuizReaction: QuizReaction = { mistakes: 0, mood: 'idle' }
export function quizReaction(state: QuizReaction, action: 'correct' | 'incorrect' | 'reset'): QuizReaction {
  if (action === 'reset') return initialQuizReaction
  if (action === 'correct') return { ...state, mood: 'happy' }
  const mistakes = state.mistakes + 1
  return { mistakes, mood: mistakes >= 3 ? 'sad' : mistakes === 2 ? 'reallyangry' : 'angry' }
}

export const NEW_QUIZ_QUESTION_COUNT = 5
export function emptyAnswers(count: number): (number | null)[] { return Array.from({ length: count }, () => null) }
export type Question = { question: string; options: string[]; correctIndex: number; evidence: string }
export function parseQuestions(value: unknown, paragraphs: string[]): Question[] | undefined {
  if (!Array.isArray(value) || ![3, NEW_QUIZ_QUESTION_COUNT].includes(value.length)) return undefined
  const text = paragraphs.join('\n')
  const valid = value.every(q => q && typeof q.question === 'string' && q.question.trim() && q.question.length <= 250 && /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(q.question) && Array.isArray(q.options) && q.options.length === 3 && q.options.every((o: unknown) => typeof o === 'string' && o.trim() && o.length <= 200) && new Set(q.options).size === 3 && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 3 && typeof q.evidence === 'string' && q.evidence.trim() && q.evidence.length <= 500 && text.includes(q.evidence))
  if (!valid || new Set(value.map(q => q.question)).size !== value.length) return undefined
  return value.map(q => ({ question: q.question, options: [...q.options], correctIndex: q.correctIndex, evidence: q.evidence }))
}
export const demoQuestions: Question[] = [
  {question:'だれと 山に 行きますか。', options:['先生','友だち','お母さん'], correctIndex:1, evidence:'友だちと山の近くに行きます。'},
  {question:'どこで 休みますか。', options:['木の下','家の中','学校'], correctIndex:0, evidence:'大きい木の下で、少し休みます。'},
  {question:'友だちは 何を しますか。', options:['水を飲みます','走ります','本を読みます'], correctIndex:2, evidence:'友だちは本を読みます。'},
]
