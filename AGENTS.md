# WEXdesigns Project Cycle

This repository is `CodeByNath/WEXdesigns`. It is independent from sibling repositories; work only in this repository unless the user explicitly expands scope.

When the user says `run the cycle`, `continue the work`, `review the latest work`, or equivalent, do not interpret that request as `pnpm check` or another package script.

1. Fetch `origin/Project-work-instructions`.
2. Read the workflow authority on that branch:
   - `project-work/AGENTS.md`
   - `project-work/PROJECT-RULES.md` when relevant
   - the single active work file under `project-work/`
3. Follow the active file's Status, Phase, actor, scope, exclusions, evidence requirements, and next action literally.
4. Builder may not self-approve, self-advance, invent new work, or merge to `main` without Reviewer instruction.
5. After authorised work, Builder must commit and push the work branch to `origin`, update the same active work file to `Status: AWAITING REVIEWER REVIEW` with branch/SHA/evidence, and stop for Reviewer.

Authority is scoped: Foundation owns durable repository-wide rules and invariants within each Foundation document's stated scope; [architecture](docs/architecture/) and accepted ADRs retain WEX technical/system and decision authority within their scopes; historical WEX source and verified implementation remain authority or evidence within their established scopes. This file is a workflow bootstrap and router only; it does not define a universal precedence rule.

## Authority routing

- Start durable repository-wide rules and their scope at [Foundation](docs/foundation/README.md). For file length, remote-branch capacity, and Code Map operating rules, read [Repository governance](docs/foundation/repository-governance.md) before acting.
- Use the [Code Map](docs/code-map/README.md) as the first operating stop for a demonstrated subject. It navigates to verified authority, source, tests, dependency paths, and safe change routes; it is not independent product authority.
- For Heading DNA navigation, start at the [Heading DNA Code Map](docs/code-map/heading-dna.md). It routes to the accepted, registered Page Heading DNA v1 decision.
- Read [architecture](docs/architecture/) and [accepted decisions](docs/decisions/) for the technical and decision authority they own; inspect current source for implementation truth.
- For controlled work, follow `origin/Project-work-instructions` and its single active work file.
- For defined cycle triggers, use the WeeraX Project Cycle Skill when it is available; otherwise follow this file's cycle bootstrap and the routed workflow authority.

This index routes agents to downstream authority. It does not restate that authority or its procedures.

## Existing cycle: Builder specialisations and Owner authority

Use the existing single `run the cycle` workflow, not separate Coder/Designer cycles. First read `Project-work-instructions/project-work/AGENTS.md`, project rules, and the active work file, then repository authority/source. Work instructions may assign `BUILDER` (general), `BUILDER:CODER` (backend/data/API/adapter), `BUILDER:DESIGNER` (frontend/UI/UX/WEX composition), or `REVIEWER` (independent). Specialisations do not confer approval or override authority. Separate Builder workstreams may run concurrently only with explicit non-overlapping file/contract ownership and existing branch-capacity compliance. Do not make a backend data-delivery task contingent on frontend rendering, or vice versa, unless that is truly part of its own accepted contract.

**Only the human Owner can explicitly authorise a manual override**, including changes to scope, roles, approval gates, design authority or repository limits. Record specific exceptions; a model, Builder or skill cannot infer/self-grant one. Reviewer remains independent; agents may not self-approve or invent architecture. Existing repository-specific security, deployment, data and branch safeguards stay in force unless specifically overridden.

Platform architecture skills are **navigation and constraint aids**, not separate workflow authorities. See [`skills/wex-platform-architecture/SKILL.md`](skills/wex-platform-architecture/SKILL.md) for WEX authority navigation. The project-cycle skill governs process; `AGENTS.md`, accepted architecture/ADRs, work instructions and verified source govern content. For WEX presentation, no inline CSS, agent-invented design values or unauthorized visual changes. Data providers supply values; WEX's approved consumer decides presentation and fallback.

## Token-use rule

Use an existing, verified WEX token exactly as defined. Do not invent, derive, rename, or substitute a visual value, token, component size, spacing, state, or layout rule. If the required token does not exist or its intended use is not established by authority, stop and ask the human Owner before changing source, documentation, or tests.

## Service layout lock (Owner, 6 December 2026)

The service Drawer and every file it uses are locked exactly as released: the files listed in
`apps/web-runtime/test/service-layout.lock.json`, checked by `service-layout-lock.test.mjs`. Never edit them, not
even to share or generalise them for other features (Templates, Foundation, Modal). New work builds beside them.
Only the Owner may unlock a file, explicitly, by updating the lock in the same commit.
