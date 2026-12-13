# Documentation Guidelines

This document outlines how to write clear, maintainable READMEs, design docs, ADRs, and operational runbooks.

## Core Principles

1. **Conclusion First**:
   - State what the document is for and what the reader can achieve within the first 2–3 lines.
2. **Single Source of Truth**:
   - Avoid duplicating specifications across files; maintain one canonical source and link to it.
   - Update docs in the same PR as the code change so they never drift.
3. **Cite Primary Sources**:
   - Link official documentation, RFCs, or specs whenever referencing external behavior or configuration schemas.
4. **Runnable Examples**:
   - Provide copy-pasteable commands and config snippets with clear placeholders (e.g. `<YOUR_TOKEN>`).

## Standard Templates

### 1. Service / Project README
- **Overview**: What it does in 1–3 lines.
- **Architecture**: Key endpoints, components, and external bindings.
- **Local Development**: Install, dev, test, typecheck, and lint commands.
- **Configuration & Secrets**: Variable names and how to configure them (never real secret values).
- **Deployment**: Production deploy command and post-deploy verification.

### 2. Design Doc
- **Background & Problem**: Why this change is needed.
- **Goals & Non-Goals**: Explicit scope boundaries.
- **Architecture & Data Flow**: Use concise tables or Mermaid diagrams (`flowchart` / `sequenceDiagram`) for complex flows.
- **Trade-offs**: Chosen design, alternatives considered, and rationale.
- **Impact & Rollback**: Blast radius and safe rollback steps.

### 3. ADR (Architecture Decision Record)
- Metadata (`Date`, `Status`), `Context`, `Decision`, `Alternatives Considered`, and `Consequences`.

## Markdown Style

- Use a single `#` (H1) per document and keep heading levels sequential (`##` → `###`).
- Use self-contained editable `.drawio.svg` as the single source of truth for system, ER, and navigation diagrams; use ASCII or Mermaid for lightweight text flows.
- Keep canonical specs strictly present-tense for shipped behavior; separate unshipped plans or history into `planning/` or `decisions/` / `proposals/`.
- Wrap commands, file paths, identifiers, and environment variables in backticks.
- Use tables for side-by-side comparisons, numbered lists for ordered steps, and bullet lists for checklists/constraints.
- Never commit secrets, real tokens, or sensitive internal credentials.

---

Related Documents:
- [Development Workflow & AI Collaboration](../playbook/workflow.md)
- [Standard Directory Structure & Layer Architecture](../playbook/directory-structure.md)
- [Implementation Patterns & Rules](./implementation.md)
- [Issue Creation Policy](../code/issue.md)
- [Pull Request Creation Policy](../code/pull-request.md)
