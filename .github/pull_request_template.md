## Summary

<!-- What does this PR change and why? -->

## Type

- [ ] Bug fix
- [ ] Feature (Persian/RTL fork)
- [ ] Upstream sync / build
- [ ] Documentation / community
- [ ] Tests / CI

## Testing

- [ ] `pnpm test:fa`
- [ ] `pnpm typecheck`
- [ ] Manually verified in the desktop app (describe below)

<!-- Steps, OS, and what you checked. -->

## Screenshots (if UI changed)

<!-- Use sanitized/demo content only. Never attach private chats, tokens, or credentials. -->

## Checklist

- [ ] Direction detection uses the shared helpers (`bidi.ts`) and mixed-line cases have tests where relevant.
- [ ] Code blocks stay LTR and Persian comments use the isolated `splitPersianCodeComment` path.
- [ ] Layout uses logical spacing/alignment (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`).
- [ ] No private chats, credentials, personal paths, or generated build artifacts are committed.
- [ ] Changes remain easy to rebase onto upstream `zai-org/ZCode`.
