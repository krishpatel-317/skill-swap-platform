---
name: fullstack-quality
description: Use when building or reviewing any page, API or feature in this project.
---

# Full-Stack Quality Checklist

A feature is done only when:
- The React page calls the real API, with no dummy data.
- It has loading, empty, error and success states.
- Forms validate on both frontend and backend.
- It works on mobile and desktop.
- Protected routes and ownership checks work.
- Tests pass and you have tried it in the browser.

## Additional Checks for SkillSwap
- Never invent or hardcode sample data in UI components (demo accounts live strictly in backend dev `DataInitializer`).
- Never silently swallow API errors — display clear inline messages and offer retry where useful.
- Respect strict participant-only visibility (swap requests, circles, sessions, chat).
- Keep all credit/balance mutations authoritative on the server (immutable ledger, idempotency, row locks).
- Verify both dark and light modes have strong WCAG contrast (no invisible text on either background).
- Every public vs protected route decision matches `SecurityConfig.java`.
