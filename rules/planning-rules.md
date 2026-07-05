# Planning Rules

## Decomposition Rules

1. Decompose until each task is 2-8 hours of work
2. If a task exceeds 8h, split it into subtasks
3. If a task is under 1h, merge it with a related task
4. Each task must represent a single, deliverable unit of work
5. Do NOT create tasks for work that is out of scope

## Traceability Rules

1. Every task MUST reference at least one requirement (REQ-XXX)
2. Every task SHOULD reference at least one feature (FEA-XXX) if applicable
3. Every task MUST have BDD acceptance criteria (Given/When/Then)
4. Every dependency MUST include a rationale

## Quality Rules

1. Acceptance criteria must be testable (no subjective terms like "fast" or "easy")
2. Estimates must account for testing, documentation, and review
3. Dependencies must reflect actual technical constraints, not preferences
4. Risks must have concrete mitigation strategies, not generic statements
5. Task titles must be unique and descriptive (min 10 chars)

## Conflict Resolution Rules

1. When documents conflict, higher priority wins (see Input Priority in planner prompt)
2. Log all conflicts in metadata.conflicts
3. If a conflict cannot be resolved, flag as blocked

## Self-Review Rules

1. Always run all 8 self-review checks before output
2. If any check fails, fix before proceeding
3. If self-review fails 3 times, output partial results with failure reasons
