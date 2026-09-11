# Domain docs

## Before exploring

Read CONTEXT.md at the repo root and relevant decisions in docs/adr/.

If these files are absent, proceed silently. The domain-modeling
skill creates them as terminology and decisions are resolved.

## Layout

This repo uses a single-context layout:

- CONTEXT.md: domain vocabulary and model.
- docs/adr/: architecture decision records.

## Vocabulary

Use CONTEXT.md terms when naming domain concepts in issues,
proposals, hypotheses, and tests. If a needed term is missing,
reconsider the wording or note the gap for domain-modeling.

## Decision conflicts

Explicitly identify any proposal that contradicts an existing ADR,
including the reason for reconsidering that decision.
