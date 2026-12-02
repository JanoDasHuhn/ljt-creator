const { test } = require('node:test')
const assert = require('node:assert/strict')
const { wanikaniUrl, readLimitedJson, validToken } = require('../.security-test/security.js')
const { generateStory } = require('../.security-test/storyGeneration.js')
test('token requests cannot leave exact API endpoints', () => {
  assert.equal(wanikaniUrl('subjects?ids=1').origin, 'https://api.wanikani.com')
  for (const url of ['https://evil.example/v2/subjects','//evil.example/v2/user','http://api.wanikani.com/v2/user','https://api.wanikani.com.evil.example/v2/user','https://user:pass@api.wanikani.com/v2/user','../user','subjects#secret','https://api.wanikani.com/v2/reviews']) assert.throws(() => wanikaniUrl(url))
})
test('token input is bounded and rejects header injection', () => {
  assert(validToken('12345678-abcd-abcd-abcd-123456789abc'))
  for(const s of ['', 'a'.repeat(257), 'a'.repeat(30)+'\r\nX:bad']) assert(!validToken(s))
})
test('response size limit rejects oversized JSON', async () => {
  assert.deepEqual(await readLimitedJson(new Response('{"ok":true}'),20),{ok:true})
  await assert.rejects(readLimitedJson(new Response('"'+'x'.repeat(100)+'"'),20))
  await assert.rejects(readLimitedJson(new Response('not json'),20))
})
test('one request only; hostile text remains data', async () => {
  let count=0
  const r=await generateStory({prompt:'write',allowed:new Set(),targets:[],request:async()=>{count++;return '<img src=x onerror=alert(1)>'}})
  assert.equal(count,1); assert.equal(r.warning,true); assert.equal(r.draft.paragraphs[0],'<img src=x onerror=alert(1)>')
})
test('40 candidates, 10 chosen targets and natural inflections', async () => {
  const { sampleWords } = require('../.security-test/storyRules.js')
  const pool = Array.from({length:45},(_,i)=>({word:`語${i}`,reading:'',meaning:''}))
  const candidates=sampleWords(pool)
  assert.equal(candidates.length,40);assert.equal(new Set(candidates.map(w=>w.word)).size,40)
  assert.equal(sampleWords(pool.slice(0,39)).length,39)
  assert.throws(()=>sampleWords([]))
  const targets=[{word:'食べる',reading:'たべる',meaning:'eat'},...candidates.slice(0,9)]
  const response={title:'かな',paragraphs:['食べました。'+targets.slice(1).map(w=>w.word).join('、'),'かな','かな'],selectedWords:targets.map(w=>w.word),usages:[{word:'食べる',surface:'食べました'}]}
  let calls=0
  const result=await generateStory({prompt:'story',allowed:new Set('食語'),targets:[...targets,...candidates.slice(19,39)],chooseTargets:true,request:async()=>{calls++;return JSON.stringify(response)}})
  assert.equal(calls,1);assert.equal(result.warning,false)
  response.selectedWords[0]='not-a-candidate';calls=0
  const invalid=await generateStory({prompt:'story',allowed:new Set('食語'),targets,chooseTargets:true,request:async()=>{calls++;return JSON.stringify(response)}})
  assert.equal(calls,1);assert.equal(invalid.warning,true)
})
test('quiz requires three questions, three distinct choices and story evidence', () => {
 const {parseQuestions,demoQuestions}=require('../.security-test/quiz.js')
 const paragraphs=demoQuestions.map(q=>q.evidence)
 assert.equal(parseQuestions(demoQuestions,paragraphs).length,3)
 assert.equal(parseQuestions(demoQuestions.slice(0,2),paragraphs),undefined)
 assert.equal(parseQuestions(demoQuestions.map((q,i)=>i===0?{...q,correctIndex:3}:q),paragraphs),undefined)
 assert.equal(parseQuestions(demoQuestions.map((q,i)=>i===0?{...q,options:['a','a','b']}:q),paragraphs),undefined)
 assert.equal(parseQuestions(demoQuestions,['unrelated story']),undefined)
})
test('invalid first draft is returned unchanged without correction calls', async () => {
 let calls=0
 const result=await generateStory({prompt:'story',allowed:new Set(),targets:[],requireQuestions:true,request:async()=>{
   calls++; return JSON.stringify({title:'',paragraphs:['未知']})
 }})
 assert.equal(calls,1); assert.equal(result.warning,true)
 assert.deepEqual(result.draft.paragraphs,['未知']); assert.equal(result.draft.title,'')
})
test('empty responses and network failures do not trigger another request', async () => {
 for (const fail of [false,true]) {
   let calls=0
   await assert.rejects(generateStory({prompt:'story',allowed:new Set(),targets:[],request:async()=>{ calls++; if(fail) throw new Error('network'); return '' }}))
   assert.equal(calls,1)
 }
})
test('frequent mistakes ranks unlocked vocabulary by total errors, capped at 40', () => {
  const { frequentMistakeIds } = require('../.security-test/mistakeWords.js')
  const stat = (id, m, r, extra={}) => ({data:{subject_id:id,subject_type:'vocabulary',meaning_incorrect:m,reading_incorrect:r,...extra}})
  assert.deepEqual(frequentMistakeIds([stat(1,2,3),stat(2,8,0),stat(3,0,0),stat(4,50,0),stat(5,90,0,{hidden:true}),stat(6,99,0,{subject_type:'kanji'}),stat(7,-1,9),stat(8,NaN,5)], [1,2,3,5,6,7,8]), [2,1])
  const ids = Array.from({length:50},(_,i)=>i+1)
  const result = frequentMistakeIds(ids.map(id=>stat(id,id,0)),ids)
  assert.equal(result.length,40); assert.equal(result[0],50); assert.equal(result[39],11)
  assert.equal(wanikaniUrl('review_statistics?hidden=false').pathname,'/v2/review_statistics')
  assert.throws(()=>wanikaniUrl('https://evil.example/v2/review_statistics'))
})

test('small pools generate with all available targets without unnecessary repairs', async () => {
  const { sampleWords } = require('../.security-test/storyRules.js')
  const { storyPrompt } = require('../.security-test/storyPrompt.js')
  for (const count of [1,5,19,20,39]) {
    const targets = sampleWords(Array.from({length:count},(_,i)=>({word:`ことば${i}`,reading:'',meaning:''})))
    const selectedWords = targets.slice(0,Math.min(10,count)).map(w=>w.word)
    let calls=0
    const result = await generateStory({prompt:storyPrompt('N5',targets,new Set()),allowed:new Set(),targets,chooseTargets:true,request:async()=>{calls++;return JSON.stringify({title:'おはなし',paragraphs:[selectedWords.join('、'),'おしまい。'],selectedWords})}})
    assert.equal(result.warning,false); assert.equal(calls,1)
    assert.match(storyPrompt('N5',targets,new Set()),new RegExp(`Choose exactly ${Math.min(10,count)} compatible words from the ${count} candidates`))
  }
})
test('truncated quiz preserves completed story and vocabulary with one request', async () => {
 const story={title:'休日の箱',paragraphs:['箱を動かします。','二人で休みました。'],selectedWords:['箱'],usages:[{word:'箱',surface:'箱'}]}
 const output=JSON.stringify(story).slice(0,-1)+', "questions": [{"question":"田中さんはどんな日に'
 let calls=0
 const result=await generateStory({prompt:'story',allowed:new Set(),targets:[],requireQuestions:true,request:async()=>{calls++;return output}})
 assert.equal(calls,1);assert.equal(result.draft.title,story.title)
 assert.deepEqual(result.draft.paragraphs,story.paragraphs)
 assert.deepEqual(result.draft.selectedWords,['箱']);assert.equal(result.draft.questions,undefined)
})
test('recovery respects escaped quotes and braces within story strings', async () => {
 const paragraphs=['「a, b」の箱。"quoted" {文字} \\ 道。','終わり。']
 const output=JSON.stringify({title:'箱',paragraphs}).slice(0,-1)+',"questions":['
 const result=await generateStory({prompt:'story',allowed:new Set(),targets:[],request:async()=>output})
 assert.deepEqual(result.draft.paragraphs,paragraphs)
 await assert.rejects(generateStory({prompt:'story',allowed:new Set(),targets:[],request:async()=>'{"title":"途中'}))
})

test('five-question quizzes and legacy quizzes retain dynamic answers and model metadata', () => {
 const {parseQuestions,demoQuestions,emptyAnswers,NEW_QUIZ_QUESTION_COUNT}=require('../.security-test/quiz.js')
 const {parseSavedStories}=require('../.security-test/savedStories.js')
 const questions=[...demoQuestions,
  {...demoQuestions[0],question:'だれが いますか。'},
  {...demoQuestions[1],question:'どこに いますか。'}]
 const paragraphs=demoQuestions.map(q=>q.evidence)
 assert.equal(NEW_QUIZ_QUESTION_COUNT,5)
 assert.equal(parseQuestions(questions,paragraphs).length,5)
 assert.equal(parseQuestions([...questions.slice(0,4),questions[0]],paragraphs),undefined)
 const old={id:'old',title:'山',created:'2026-11-01',grammar:'N5',paragraphs,targets:[],questions:demoQuestions,answers:[1,0,2]}
 const fresh={...old,id:'new',model:'openai/gpt-4.1-mini',questions,answers:[1,0,2,1,0]}
 const stored=JSON.parse(JSON.stringify([old,fresh]))
 assert.deepEqual(parseSavedStories(stored),[old,fresh])
 assert.equal(parseSavedStories(stored)[0].model,undefined)
 const reset={...fresh,answers:emptyAnswers(fresh.questions.length)}
 assert.deepEqual(reset.answers,[null,null,null,null,null])
 assert.deepEqual(parseSavedStories([reset])[0].questions,questions)
 assert.deepEqual(emptyAnswers(old.questions.length),[null,null,null])
 assert.equal(parseSavedStories([{...fresh,questions:questions.slice(0,4)}]).length,0)
})

test('mascot escalates across quiz answers and resets on retake', () => {
 const {quizReaction,initialQuizReaction}=require('../.security-test/quiz.js')
 let reaction=quizReaction(initialQuizReaction,'incorrect')
 assert.equal(reaction.mood,'angry')
 reaction=quizReaction(reaction,'correct')
 assert.equal(reaction.mood,'happy')
 reaction=quizReaction(reaction,'incorrect')
 assert.equal(reaction.mood,'reallyangry')
 reaction=quizReaction(reaction,'incorrect')
 assert.equal(reaction.mood,'sad')
 assert.equal(quizReaction(reaction,'incorrect').mood,'sad')
 reaction=quizReaction(reaction,'reset')
 assert.deepEqual(reaction,{mistakes:0,mood:'idle'})
 assert.equal(quizReaction(reaction,'incorrect').mood,'angry')
})

test('backup round trip preserves quizzes, strips credentials and rejects malformed imports', () => {
 const {encodeBackup,decodeBackup,mergeStories}=require('../.security-test/storyBackup.js')
 const {demoQuestions}=require('../.security-test/quiz.js')
 const story={id:'backup-test',created:'2026-12-02T00:00:00Z',title:'山',grammar:'N5',paragraphs:['山です。'],targets:[],questions:demoQuestions,answers:[1,null,2],token:'NEVER EXPORT',model:'openai/gpt-4.1-mini'}
 const encoded=encodeBackup([story])
 assert.equal(encoded.includes('NEVER EXPORT'),false)
 const decoded=decodeBackup(encoded)
 assert.deepEqual(decoded[0].answers,[1,null,2]);assert.equal(decoded[0].questions.length,3)
 assert.equal(mergeStories(decoded,[{...decoded[0],title:'changed'}])[0].title,'山')
 assert.throws(()=>decodeBackup(JSON.stringify({application:'LJT Creator',version:2,stories:[]})))
 assert.throws(()=>decodeBackup(JSON.stringify({application:'LJT Creator',version:1,stories:[{...story,answers:[9]}]})))
 assert.throws(()=>decodeBackup(JSON.stringify({application:'LJT Creator',version:1,stories:[{...story,questions:[{...demoQuestions[0],evidence:{bad:true}},...demoQuestions.slice(1)]}]})))
 assert.throws(()=>decodeBackup('x'.repeat(5000001)))
 assert.throws(()=>decodeBackup(JSON.stringify({application:'LJT Creator',version:1,stories:[story,story]})))
})
test('provider errors produce actionable categories without displaying raw details', () => {
 const {generationError}=require('../.security-test/generationErrors.js')
 assert.equal(generationError({error:{code:'insufficient_funds'}}),'credits')
 assert.equal(generationError({code:'auth_required'}),'login')
 assert.equal(generationError({status:429}),'limit')
 assert.equal(generationError(new TypeError('Failed to fetch')),'network')
 assert.equal(generationError({code:'model_not_found'}),'model')
 assert.equal(generationError(new Error('format')),'format')
 assert.equal(generationError({message:'private data'}),'generation')
})
