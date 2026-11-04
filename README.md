# LJT Creator

**Learning Japanese Text Creator — turn your WaniKani vocabulary into Japanese reading practice.**

LJT Creator is a React and TypeScript web app that generates short Japanese stories from your learning vocabulary, then checks your understanding with three multiple-choice questions. A bamboo-inspired interface and an animated mascot accompany the reading experience.

> Independent, unofficial WaniKani companion. This project is a work in progress; AI-generated Japanese and quiz answers are not guaranteed to be correct.

## Features

- **Personal vocabulary:** due reviews, current level, a selected level, or vocabulary with the most recorded WaniKani errors.
- **Focused stories:** up to 40 candidate words; the model chooses up to 10 suitable target words. Smaller vocabulary pools work too.
- **Difficulty and themes:** JLPT-inspired N5–N1 settings, plus daily life, food, travel, friendship, nature, or a surprise theme.
- **Reading comprehension:** three Japanese questions with three choices, mascot reactions, saved answers, and supporting passages revealed after correct answers.
- **Read aloud:** Japanese browser speech synthesis with pause, resume, stop, and 1×, 0.75×, 0.5×, and 0.25× speed.
- **My stories:** automatically save stories, vocabulary, quizzes, and answers in the current browser; reopen or delete them later.
- **German and English interface**, plus a prepared demo story that needs no account.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No `.env` file or developer-owned AI API key is needed.

1. Try the demo without signing in.
2. For personal vocabulary, create a **read-only** token in [WaniKani settings](https://www.wanikani.com/settings/personal_access_tokens) and connect it in the app.
3. Load Puter and sign in to your own Puter account.
4. Choose a vocabulary source, level, and theme, then generate a story.

AI usage is charged to the user's Puter account according to its allowance and model pricing. “No developer API key” does not mean unlimited free generation. The configured model is currently `claude-sonnet-5`; account availability may vary.

## How generation works

```text
WaniKani API → available vocabulary → up to 40 candidates
                                         ↓
                        selected theme + level + allowed kanji
                                         ↓
                              one Puter AI request
                                         ↓
                          Japanese story + 3 questions
                                         ↓
                           reader + local story library
```

Allowed story kanji combine the JLPT-inspired study list, unlocked WaniKani kanji, and selected target vocabulary. These are generation instructions, not a guarantee of strict compliance. The first readable response is displayed; there are **no automatic correction requests**. Quiz structure is validated locally, and malformed quizzes may be omitted.

## Development

```sh
npm run build          # TypeScript checks and production build in dist/
npm run preview        # Preview the production build
npm run test:security  # API boundaries, response limits and generation tests
npm run lint           # Static analysis
```

Tests do not make live WaniKani or paid AI requests. They do not establish Japanese-language quality or replace browser testing.

### Project structure

| File | Responsibility |
| --- | --- |
| `src/WaniKani.tsx` | Account connection, vocabulary sources and session cache |
| `src/Generator.tsx` | Puter integration and generation UI |
| `src/storyPrompt.ts` | Story and quiz instructions |
| `src/storyGeneration.ts` | Response parsing and advisory checks |
| `src/ReadingQuiz.tsx` | Quiz interaction and mascot reactions |
| `src/StoryLibrary.tsx` | Browser storage and saved stories |
| `src/StorySpeech.tsx` | Browser speech synthesis |
| `src/security.ts` | WaniKani endpoint allowlist and bounded response reading |

## Privacy and security

- The app has no custom backend or application account system.
- WaniKani tokens stay in memory by default. **Remember on this device** optionally saves the token in localStorage; **Disconnect** removes it.
- Puter's SDK runs in the same page context and can technically access browser storage. Persistent tokens therefore carry a third-party-script/XSS risk; use read-only tokens and trusted devices.
- Our application sends vocabulary, readings, meanings, level and allowed kanji to Puter, not the WaniKani token or username.
- Stories and quiz progress stay in this browser. Clearing site data removes them; there is no account backup or cross-device synchronization.
- Read-aloud uses browser/system voices. Depending on the available voice, the browser may use an external speech service.
- Never commit tokens, `.env` files or browser-storage exports. Local secrets, dependencies and build outputs are excluded by `.gitignore`.

See [privacy and sources](public/about.html) and the [security and rights review](docs/SECURITY-AND-RIGHTS-REVIEW.md). The review is a historical snapshot, not a security certification.

## Known limitations and next steps

- Japanese fluency, coherent plots and correct quiz answers still need systematic evaluation.
- Speech support and speed behavior differ between browsers and installed voices.
- Same-story edits in different tabs are not conflict-merged; cross-device export/import is not implemented.
- Stronger deployment security headers and isolation of third-party scripts remain future work.
- Some lint warnings remain in the current prototype.

## Credits and publication status

- [WaniKani](https://www.wanikani.com/) supplies user-authorized learning data; this project is not affiliated with Tofugu or WaniKani.
- [Puter.js](https://docs.puter.com/) provides authentication and AI access.
- Noto Sans and Noto Sans JP are bundled under the SIL Open Font License; notices are in `public/fonts/`.
- Kanji study-list provenance and license notes are in [src/data/README.md](src/data/README.md) and `public/licenses/`. The upstream licensing chain still needs review before public release.
- The current AI-generated mascot was developed from a Chiikawa-inspired brief. It has no rights-holder clearance and should be independently redesigned or cleared before public distribution.

No blanket open-source license is granted by this repository. Third-party materials retain their respective license terms. This private repository does not itself publish a live website.
