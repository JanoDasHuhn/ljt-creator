import { spawnSync } from 'node:child_process'
const compile = spawnSync('./node_modules/.bin/tsc', ['--ignoreConfig','src/security.ts','src/mistakeWords.ts','src/storyGeneration.ts','src/storyPrompt.ts','src/savedStories.ts','src/storyBackup.ts','src/generationErrors.ts','--outDir','.security-test','--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck'], {stdio:'inherit'})
if (compile.status !== 0) process.exit(compile.status ?? 1)
const { writeFileSync } = await import('node:fs')
writeFileSync('.security-test/package.json','{"type":"commonjs"}')
process.exit(spawnSync(process.execPath,['--test','tests/security.cjs'],{stdio:'inherit'}).status ?? 1)
