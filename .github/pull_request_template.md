## What changed

<!-- Short description of the change. Link related issues: Closes #123 -->

## Why

<!-- Problem or motivation. For UI changes include RU and EN screenshots if relevant. -->

## How it was tested

- [ ] `node scripts/check-public-hygiene.mjs --tracked`
- [ ] Relevant package checks/tests (list commands and results)
- [ ] Design mockup checked in a browser in RU and EN (for UI changes)
- [ ] Android native build / device smoke test (if applicable)

Details:

## Checklist

- [ ] The brand «ПУЛЬТ» / launcher name «Пульт» / brand mark is unchanged and not translated.
- [ ] New UI strings are localized in both Russian and English; no hardcoded visible strings.
- [ ] No secrets, tokens, private keys, personal data, real machine paths or private conversation content.
- [ ] No build artifacts, temporary files or unrelated refactors in the diff.
- [ ] Cryptographic, authentication and permission invariants were not weakened.
- [ ] Documentation / changelog updated when behaviour or user steps change.
