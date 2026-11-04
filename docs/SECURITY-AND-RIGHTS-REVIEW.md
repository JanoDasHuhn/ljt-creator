# Security and rights review — 2026-10-29

Scope: local React/Vite source, public files, dependencies, token/network paths, AI response rendering, generated illustrations, fonts and dataset provenance. No deployed production service exists to test. This is a source review and targeted automated testing, not an independent penetration test or legal opinion. No real credentials or paid AI calls were used in verification.

## Implemented safeguards

- Exact HTTPS WaniKani origin and endpoint allowlist, rejecting credentials, fragments and other endpoints; redirects rejected.
- API credentials omitted from URL, persistent storage, AI prompt and logs by application code. Fetch uses no-store, omit credentials and no-referrer.
- 30-second API request timeouts; 8 MB streamed response cap; pagination loop detection, page and item limits; input/profile/collection/subject checks.
- Token input length/character limits and secret-file Git ignores.
- Generation in-flight ref guard; errors release lock. Pending requests abort on unmount. Result updates check cancellation.
- AI output is React text, never raw HTML. Prompt asks for original stories. Output lengths and paragraph counts bounded. At most two repair requests after original request, with last-readable-text fallback retained.
- Local Noto fonts, their original OFL notices, no Google Fonts runtime requests.
- Minimal meta CSP: object-src none, base-uri self, form-action self. This does NOT provide script isolation, frame-ancestors or a full XSS defense. No strict untested Puter CSP was claimed.
- Visible unofficial-product label at top and a privacy/sources page; local license notices packaged with static site.

## Verification

- npm audit: zero known findings in installed dependency tree (2026-10-29). Does not cover remotely loaded Puter SDK.
- npm run test:security: endpoint escape/header injection/response limit/repair-limit tests passed.
- npm run build: passed.
- Source review: no dangerouslySetInnerHTML/eval paths for generated content. Persistent application storage contains language selection only.
- End-to-end WaniKani/Puter sign-in after hardening remains to be checked by the user. Provider behavior, popup behavior and remote scripts were not penetration-tested.

## Remaining security and deployment risks

1. HIGH impact if vendor compromised: https://js.puter.com/v2/ is mutable third-party code in the same page realm. Memory-only tokens do not protect against malicious same-realm JavaScript. Only load on explicit user action; keep WaniKani tokens read-only. Stronger separation needs a distinct-origin AI frontend/broker with validated messages, or a reviewed pinned SDK and tested CSP. Do not claim these measures have been implemented. A sandboxed iframe without verifying Puter storage/login support could break auth and is not a verified fix.
2. Hosting must enforce HTTPS. Configure/test CSP, frame-ancestors, nosniff and Permissions-Policy as HTTP headers where supported. GitHub Pages does not apply a generic _headers file. Do not mistake meta CSP for those headers.
3. Client-only limits prevent accidental UI duplication, not a malicious user's direct API usage. Puter owns billing/auth and provider limits.
4. Browser extensions, compromised hosting, and dependencies remain trust boundaries. No guarantee of complete safety.
5. Operator identity, applicable jurisdiction, privacy notice/contact and any legally required imprint need real operator information before public launch. The current about page is a technical disclosure, not a completed legal compliance package.

## Rights findings

- WaniKani: https://docs.api.wanikani.com/20170710/#branding-rules requires an unofficial description at the top and a distinct interface. WaniRead does not contain the exact name WaniKani; no official artwork/code was intentionally copied. Similar colors alone do not establish compliance or infringement. Added top disclosure. No trademark clearance performed; obtain Tofugu feedback if visual similarity is in doubt. API data is not relabeled as our own open dataset.
- Mascot: run-frames.png and idle-front.png were generated with explicit Chiikawa-inspired instructions. AI generation does not establish clearance. Similarity to protected character features requires a case-specific assessment. Keep as an unapproved prototype; safest public-release path is a more independently designed character without franchise reference or rights-holder permission. No silent replacement of user-approved artwork performed. German reference only, not a jurisdiction determination: https://www.gesetze-im-internet.de/urhg/__23.html . Other countries may differ.
- Fonts: unmodified Noto Sans and Noto Sans JP from google/fonts; OFL files copied locally. Sources: https://github.com/google/fonts/tree/main/ofl/notosans and https://github.com/google/fonts/tree/main/ofl/notosansjp ; https://notofonts.github.io/noto-docs/website/use/ . Open font licenses permit use subject to conditions; they are not exclusive WaniKani assets.
- JLPT: our jlpt.json contains only cumulative jlpt_new character memberships extracted from davidluzgouveia/kanji-data. Repository MIT notice is present, but that project identifies Jonathan Waller/Tanos as the upstream JLPT source and KANJIDIC for other fields. Tanos page could not be fetched in this review (502). Do not assume repository MIT overrides third-party rights. Clarify the JLPT mapping license or replace with verified licensed data before publishing. EDRDG CC BY-SA 4.0 conditions apply to its covered derivatives; this review does not establish that our jlpt_new-only extract is such a derivative. Attribution is not a substitute for permission.
- Generated stories: prompting for original text reduces but cannot exclude overlap with existing works. User-Pays Puter integration is subject to provider terms: https://puter.com/terms . No output-ownership guarantee or exhaustive similarity screening.

Recommendation: local prototype is hardened, but do not describe it as legally cleared or fully secure. Resolve mascot and dataset provenance, operator disclosures, and validate deployed auth/security headers before public release.
