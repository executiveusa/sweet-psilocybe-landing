# KUPURI bilingual handoff recovery (local only)

- Receiver base: 4e3117d0ec3f0f17e3feb01a9d23a6dfc2bdb973.
- Source: executiveusa/kupurimediacreativo Draft PR 39, exact head 0be0aa1d31b95afdf58779ab33bd599cf01713fc, staged sweet-psilocybe-bilingual.patch SHA256 2bd226ac64c81c57c34c6e89aaf7b6196d049750c43cfa35fba51c11e25c16d5.
- Original scratch reset lost local commits 913ed3e9228a630bf956e171b5e7aa7a65230d85 and 14f9003cfbf7f05350a45d7737e52a6bc36e83ce (tree 08ed0aef78560a40494ad5aa51aab30d4077fc3c). Their historical receipts: locked build 29/29, local browser 5/5, synthetic schema/resolver 6/6, npm audit zero.
- Reconstructed exact staged source patch and prior same-major security lock refresh sequence, Zod 4.6.7 and resolver 5.9.2, with two env compatibility lines. Previously five app files changed 756+/1118-; recovery has identical diff line counts, not proven byte-identical original lock.
- New official bd 0.50.3 ready/claim for sweet-psilocybe-landing-main-2 in original JSONL --no-db mode. New timestamps are authentic recovery; historical closed Bead bytes intact. No duplicate remote ledger.
- Brownfield governance pin Vibe 3dc1b1de56e262afe990584c6f9c4d9c2780d4c2, package 3.1.0. Existing project-specific AGENTS.md retained and minimally routed. Minimal local activation/catalog only; other skills load on demand from exact source pin.
- Recovery exact locked install succeeded and prebuild safety gate passed; full build was interrupted on coordination request to prioritize durable preservation. New complete candidate build/audit/browser/independent review pending. No production credentials or customer data used.
- Status HOLD: existing draft PR workflow may launch Vercel preview; no remote push, branch, PR, or deployment. Rollback: revert eventual authorized receiver merge and restore prior deployment only after appropriate approval.

## Strict Mode locale restoration correction (recovery)
The original staged GatewayShell restoration effect queued saved locale, while the next effect immediately persisted the initial English render. Strict Mode mount replay could then read the overwritten English preference. The minimal fix uses committed langRestored state, avoids restore-time writes and persists only after restoration is committed. Age verification and query precedence remain unchanged.
Run `node scripts/test-gateway-language.mjs`: actual source effect operations are extracted via TypeScript and exercised in a deterministic mount replay. Old version fails with two premature EN writes; corrected version 7/7 PASS, including ES/EN query precedence, saved and invalid query fallback, fresh browser, storage denied, and user toggle. This harness complements, not replaces, actual browser tests. New dev/production browser, build, audit and independent review pending; no push or preview.

## Reverified corrected recovery candidate
- Locked npm ci on the reconstructed lock: 495 packages installed; safety prebuild PASS.
- Current npm audit: 0 all severities; audit JSON SHA256 62caae6147121c72b60aad9ab8c248bc47e855f67e423ee4f3114720ee24ffff exactly matches historical audit output.
- Full Next 16.4.6 production build and TypeScript PASS; 29/29 static pages.
- `node scripts/test-gateway-language-browser.mjs http://127.0.0.1:18374/` against local Next dev: 5/5 PASS. Saved ES and invalid fallback each wrote only ES; requested query language only; no page errors; age gate and toggle/reload persist. Production start: same 5/5 PASS. Shared Chromium headless v1194, browser external requests blocked.
- `node scripts/test-gateway-language.mjs`: pre-fix regression expected FAIL with EN/EN premature writes; guarded candidate 7/7 PASS.
- Repeated synthetic Zod/resolver valid/invalid/empty email and environment defaults, explicit true and invalid URL rejection: 6/6 PASS. No real inputs submitted or stored externally.
- Both test servers stopped. Existing preview triggers remain unchanged. No remote writes, deploys or spending. Council/Judge review and authorized preview/production releases pending.

## Receiver CI compatibility correction
Initial PR #8 exact head a09e239b87c96820fe923308e2d309bd447e3d76 used baseline workflow CI #53184441122. Node 18 build rejected because Next.js requires Node >=20.9; standalone tsc on fresh checkout failed four static asset imports without generated Next ambient types. Node20 matrix build cancelled by the Node18 failure. Local clean source archive reproduced all four TS2307 failures; `next typegen && tsc --noEmit` generated types and passed. Approved minimum workflow correction replaces Node18 with supported Node22 while retaining Node20, and runs Next typegen in the existing standalone type-check job. No checks disabled or bypassed.
Vercel commit status independently reported account deployment blocked (https://vercel.com/knowledge/why-is-my-account-deployment-blocked); preview remains unverified. No account changes, manual deployment or spend.
