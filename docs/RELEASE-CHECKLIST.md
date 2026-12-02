# Beta release readiness

Prepared 2026-12-02. Owner: Janis Wolf. Not yet published.

## Completed locally

- Demo-first onboarding; demo settings clearly disabled.
- Actionable generation error categories and explicit retries only.
- Shared story text renderer and missing-quiz notice.
- Versioned JSON backup/import with a confirmation step, field allowlist,
  5 MB / 500-story bounds, legacy three-question support and duplicate protection.
- WOFF2 fonts preserving all glyphs, approximately 55% smaller than original TTFs.
- Production CSP restricts scripts, frames and connections. It does not isolate
  Puter from the page's localStorage. Optional remembered tokens retain this risk.
- Unit/security tests, lint and build run before deployment.
- GitHub Pages workflow is manual, not automatically published on push.
- Mascot artwork: self-created by Janis Wolf per owner's confirmation;
  all rights reserved in public/mascot/RIGHTS.txt.

## Hosting

The repository is private. GitHub Pages from a private personal repository
requires a supporting plan (normally GitHub Pro). GitHub Free supports Pages
from public repositories. The owner intends to make the repository public for GitHub Free hosting. Visibility has not yet been changed; publication remains pending the checks below.
Source: https://docs.github.com/en/pages/getting-started-with-github-pages

Build and preview with the same base:

```sh
VITE_BASE_PATH=/ljt-creator/ npm run build
VITE_BASE_PATH=/ljt-creator/ npm run preview
```

After release approval, configure Pages to use GitHub Actions and manually run
Publish GitHub Pages. Inspect the actual deployed origin before announcing it.
A private repository does not mean its Pages website is private.
GitHub Pages does not offer arbitrary response-header configuration here;
frame-ancestors and other HTTP-only policies need a compatible host/proxy.

## Still required before public release

- Operator country and public contact details; operator-specific privacy information.
- Resolve the upstream JLPT/Tanos data license chain documented in src/data/README.md.
- Check Japanese stories and questions with a proficient Japanese reviewer:
  use the evaluation plan below. This has not been done by the automated tests.
- Live WaniKani/Puter sign-in, account switch, successful generation, insufficient
  credits and timeout on the final origin with production CSP. No paid AI calls
  were made during this implementation. Do not claim production auth is verified.
- Real-device Safari/iOS and Chrome/Android speech, pause/resume and accessibility.
- Beta feedback from 5–10 consenting testers, with no automatic data collection.

## Language evaluation (25 stories)

Use default Mini. Generate five stories at each N5–N1 level, varying themes and
sources (reviews, current level, chosen level, frequent mistakes, small pool).
Export the resulting collection for the reviewer; no tokens are included.
For each story record: level/theme/source/model, naturalness (1–5), causal plot
(1–5), level fit (1–5), past-tense narration, vocabulary misuse, and whether each
question has exactly one defensible answer supported by the story. Record missing
quizzes and generation failures too. Do not regenerate silently to hide failures.

Suggested release gate: no misleading quiz answers in the reviewed set; no severe
language errors; at least 4/5 naturalness and coherence in 80% of stories. Investigate
all failures before widening the beta. This is a proposed gate, not a passed result.

## Browser checks actually performed

- Local production build under /ljt-creator/ renders with CSP active.
- Desktop and 390px viewport: onboarding, collapsed/expanded account form,
  demo jump, disabled demo controls, library backup controls, quiz correct answer
  and reset, mascot visibility. No browser console errors in those flows.
- This viewport check is not a real iOS/Android device test.

- Browser import of a three-question test story, answer persistence after reload,
  and download/decode of the exported backup verified successfully. The test story
  exists only on the separate local preview origin (port 4173).
