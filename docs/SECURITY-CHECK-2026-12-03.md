# Security check — 2026-12-03

## Scope and results

- Fetched origin and scanned all locally reachable Git history: 13 commits and 125 blob versions, including deleted and replaced text files. Binary contents were not secret-scanned.
- Pattern checks covered common provider keys, private keys, JWTs, UUID-shaped WaniKani token candidates, literal credential assignments, credential URLs and sensitive filenames. No apparent real credentials found. Candidates were test fixtures (including an ascending-hex dummy UUID and a dummy credential URL).
- No tracked environment files, private-key files or credential files found. `.gitignore` excludes environment secrets and private keys.
- `npm audit --audit-level=moderate`: zero reported vulnerabilities, including development dependencies.
- Lint, all 16 security/regression tests and production build passed.
- Reviewed WaniKani request destination restrictions, redirect refusal, response bounds, token handling, external SDK loading, production CSP, story rendering, backup validation and Actions permissions. No additional confirmed exploitable flaw identified in this review.

## Remaining risks and limits

- Optional remembered WaniKani tokens live in localStorage. Same-origin scripts, including the remotely loaded Puter SDK, can access them. The UI discloses this; remembering is optional. Use read-only WaniKani tokens. CSP is not an isolation boundary against an allowed third-party script.
- Puter's externally hosted SDK is mutable and not integrity-pinned. An isolated integration would require a separate architectural change and live authentication tests.
- GitHub Pages projects on the same host share a browser origin and storage; a dedicated domain would isolate this app from other projects on that host.
- This was source review and pattern-based history scanning, not a penetration test or proof that no secret ever existed. GitHub Actions logs, artifacts, unreachable/deleted remote objects, browser credentials and binary asset contents were not audited.
- GitHub Issues are enabled, but the repository is currently private. Ordinary visitors cannot file issues until it is public or they have repository access.

The local feedback form was removed and replaced by a GitHub Issues footer link. Never post credentials in issues.
