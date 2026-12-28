# Lucra Marble Inventory

## Work autonomously on beta

- Use `hkaracan/lucra-marble-inventory`. Check the remote, branch and working tree before editing. Preserve existing work. Start each change on a short-lived branch from the latest `origin/beta`, or resume its existing task branch. Never base beta work on `main`.
- Handle routine decisions, implementation, tests and fixes without waiting for step-by-step approval. Keep changes focused on the requested outcome. Ask only for genuine blockers, consequential ambiguity, or actions outside the approved scope.
- Use one agent by default. For substantial changes, use at most one additional read-only reviewer if it would materially improve the result. Give it a narrow question and relevant files or diff. Skip duplicate exploration, repeated reviews and background polling.
- Start with GPT-6.2 Sol at low reasoning effort unless the user selects another setting. When delegating, decide the model and effort for that task without asking. Raise effort for subtle edge cases or conflicting evidence. Choose a stronger available model if the task needs deeper analysis across components. Apply overrides only to that task. Keep project and global defaults unchanged.

## Independent buyer review

- On request and once per significant buyer-facing milestone, use `buyer_reviewer` as the single read-only reviewer. Skip routine edits. For a milestone, focus on the changed journey before integration. A full UX review covers the whole buying process.
- Start with fresh context. Supply a safe local preview or isolated beta snapshot, revision, buyer goal and constraints. Withhold implementation notes and previous findings until first impressions are recorded. If named agents are unavailable, give one fresh reviewer the instructions in `.codex/agents/buyer_reviewer.toml`.
- Reproduce consequential findings before recommending changes. Report strengths, prioritized friction and sales impact. A review request alone does not authorize site changes.

## Functional QA

- Use `qa_tester` on request and for a focused bug hunt before integrating substantial changes to stock calculations, saved state or interactions across screens. Give it the candidate revision, an isolated preview or fixture, and the journey at risk. If named agents are unavailable, give a fresh agent the instructions in `.codex/agents/qa_tester.toml`.
- Keep one specialist by default. When a buyer milestone already calls for `buyer_reviewer`, run the functional checks yourself unless the owner requests both. Skip routine delegation and duplicate checks.
- Confirm reported defects before acting on them. For implementation tasks, fix regressions in scope and retest the failing steps. For testing-only requests, report findings without changing the app.

## UI/UX design review

- Use `ui_ux_reviewer` when the owner requests a visual design audit or a check of interface consistency, responsive layout or accessibility. Use `buyer_reviewer` for purchasing decisions and `qa_tester` for functional bugs. Choose the specialist that fits the request.
- Start with a fresh context, the target, revision and scope. If named agents are unavailable, give one fresh reviewer the instructions in `.codex/agents/ui_ux_reviewer.toml`. Reproduce significant issues before reporting them.
- Default to an isolated beta preview. An explicit request to test the live site permits this reviewer to inspect public pages read-only for that task only. It grants no release, fix or production write permission.

## Keep production separate

- Treat `main` and the live catalogue at `https://inventory.lucramarble.com/` as production. Beta approval never authorizes a production release. Require explicit owner approval for the exact release before taking any production action. Leave the final merge to the owner unless specifically directed otherwise.
- Never push directly to `main`, merge all of `beta` into it, enable auto-merge, bypass or weaken protections, or force-push shared branches. An approved release must use a separate pull request from current `main` containing only the reviewed changes.
- Keep beta work away from publishing workflows, manual Actions runs, Pages settings, domains, credentials, authentication, external writes, Drive sync, stock records and generated data. Ask for separate approval before changing any of these. Never place secrets or private data in the public preview.
- The scheduled production workflow also stages selected static files from `beta` at `/beta/` with the same validated inventory. It is public and shares the production origin. Use relative paths and isolated browser storage. Test with local fixtures or a read-only snapshot. Avoid live writes and real customer actions.

## Verify and deliver

- Review the diff against the beta base and run `git diff --check`. Run the smallest relevant tests first, for example `node --test tests/inventory-search.test.cjs` for search. Expand coverage for shared logic. For UI work, verify the changed journeys locally on desktop and mobile, capture relevant screenshots, and check for browser errors. The offline harnesses in `tools/verify-*.cjs` use Playwright.
- Once checks pass, integrate only the requested, tested changes into `beta`. Recheck the remote first. If it advanced, reconcile and retest before integrating. Leave failed or unverified work on its task branch. Let the normal publishing schedule refresh the preview. Never dispatch the shared deployment to speed it up.
- Report the outcome, tests and any limitations briefly. Distinguish local, pushed and published changes. When claiming a published beta update, check `/beta/revision.txt` against the intended commit. Do not wait in a polling loop.
