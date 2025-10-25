# Agent Collaboration Workflow

## Overview

The fall-activities project uses a multi-agent development framework powered by Claude Code. Three specialized agents work together in a coordinated workflow, each with specific responsibilities and tool permissions.

## Agent Roles

### CTO Agent (Main Session)
**Focus**: Strategic planning, architecture, and coordination

**Responsibilities**:
- Create and maintain task briefs
- Make architectural decisions
- Curate memory.jsonl with key insights
- Coordinate work between executor and reviewer
- Provide final go/no-go recommendations
- Resolve conflicts and ambiguities

**Tool Access**: Full access including Task delegation, memory updates, documentation changes

**Launch Method**: `./cto.sh`

### Executor Agent (Subagent or Direct Session)
**Focus**: Implementation and delivery

**Responsibilities**:
- Implement code changes within task scope
- Write tests and documentation
- Run validation suite
- Create pull requests
- Update notes.md with decisions and progress
- Generate patch.diff of changes

**Tool Access**: Read/Write/Edit for code, TodoWrite for progress, validation skills

**Restrictions**: Cannot modify memory.jsonl or review.md

**Launch Method**: `./executor.sh TASK-###` or delegated from CTO

### Reviewer Agent (Subagent or Direct Session)
**Focus**: Quality assurance and validation

**Responsibilities**:
- Review code for quality, security, and correctness
- Run validation and test suites
- Check requirements compliance
- Document findings in review.md
- Approve PRs or request changes
- Provide constructive feedback

**Tool Access**: Read-only for code, validation skills, can write review.md

**Restrictions**: Cannot modify implementation or memory.jsonl

**Launch Method**: `./reviewer.sh TASK-###` or delegated from CTO

## Folder Structure

### Multi-Agent Workspace
```
agent-work/
├── review-checklist.md         # Reviewer QA rubric
└── tasks/
    └── TASK-###/               # Per-task folder
        ├── TASK-###.yaml       # Task brief and requirements
        ├── notes.md            # Executor implementation log
        ├── patch.diff          # Unified diff of changes
        └── review.md           # Reviewer findings
```

### Documentation
```
docs/
├── architecture-plan.md        # Long-term technical strategy
├── task-backlog.md            # Prioritized work items
├── refactor-roadmap.md        # Near-term refactoring
├── data-model.md              # Database schema
├── environment.md             # Environment variables
├── agent-collaboration.md     # This file
└── agent-ops-guide.md         # Human operator procedures
```

### Configuration
```
.claude/
├── agents/                     # Subagent configurations
│   ├── executor.md
│   └── reviewer.md
├── skills/                     # Reusable capabilities
│   ├── validation.md
│   ├── test-runner.md
│   └── memory-curator.md
└── commands/                   # Slash commands
    ├── task-create.md
    ├── task-status.md
    └── task-publish.md
```

## Task Lifecycle

### 1. Task Creation (CTO)

**CTO agent** creates task brief with requirements:

Via slash command:
```
/task-create Implement Redis caching for API responses
```

Or manually:
- Copy `agent-work/tasks/TASK-000-template`
- Populate `TASK-###.yaml` with requirements, validation, deliverables
- Define acceptance criteria and success metrics

### 2. Task Publication (CTO)

**Prepare worktree** for execution:
```
/task-publish TASK-###
```

This automatically:
- Commits task folder to main
- Creates git worktree at `../task-###-slug`
- Sets up task branch
- Copies environment files

### 3. Implementation (Executor)

**Executor agent** implements changes:

Direct launch:
```bash
cd ../task-009-feature
./executor.sh TASK-009
```

Or CTO delegates:
```
"Delegate TASK-009 to executor agent for implementation"
```

Executor workflow:
1. Read task brief and existing notes
2. Implement code changes following conventions
3. Update notes.md with decisions and progress (use TodoWrite for tracking)
4. Run validation suite (`validation` skill)
5. Generate patch.diff
6. Update task YAML statuses
7. Create pull request
8. Add Outcome section to notes.md

### 4. Review (Reviewer)

**Reviewer agent** validates work:

Direct launch:
```bash
cd ../task-009-feature
./reviewer.sh TASK-009
```

Or CTO delegates:
```
"Delegate TASK-009 to reviewer agent for validation"
```

Reviewer workflow:
1. Read task brief, executor notes, and patch.diff
2. Inspect code changes thoroughly
3. Run validation suite and tests (`validation` and `test-runner` skills)
4. Check security, performance, and quality
5. Verify requirements compliance
6. Document findings in review.md
7. Comment on GitHub PR with verdict
8. Approve, request changes, or block

### 5. Coordination & Resolution (CTO)

**CTO agent** coordinates final steps:

1. Review executor's notes.md and patch.diff
2. Review reviewer's findings in review.md
3. Resolve any conflicts or disagreements
4. If changes needed:
   - Pass reviewer feedback to executor
   - Executor makes changes
   - Delegate back to reviewer for re-validation
5. Make final go/no-go decision
6. Update memory.jsonl with insights (`memory-curator` skill)
7. Update architecture docs if needed

### 6. Merge (Human Operator)

After CTO approval:
- Human operator merges PR to main
- Archive task or keep for audit trail
- Close any related issues

## Agent Delegation Patterns

### Direct Launch Pattern
Each agent launched independently in sequence:
```bash
./cto.sh                      # Strategic planning
cd ../task-009 && ./executor.sh TASK-009    # Implementation
cd ../task-009 && ./reviewer.sh TASK-009    # Validation
```

### CTO Delegation Pattern
CTO coordinates from main session:
```
# CTO session workflow:
/task-create New feature description
/task-publish TASK-009
"Delegate TASK-009 to executor agent"
# Wait for completion
"Delegate TASK-009 to reviewer agent"
# Review outcomes
"Update memory with architectural decision"
```

### Parallel Execution Pattern
CTO delegates multiple tasks concurrently:
```
"Delegate TASK-009 and TASK-010 to executor agent in parallel"
```

## Communication Between Agents

### Executor → Reviewer
- **notes.md**: Comprehensive implementation documentation
- **patch.diff**: All code changes
- **YAML updates**: Requirement statuses
- **PR description**: High-level summary

### Reviewer → Executor (via CTO)
- **review.md**: Detailed findings
- **PR comments**: Specific issues and suggestions
- **YAML updates**: Review status

### Any Agent → CTO
- **Task artifacts**: All work documented in task folder
- **Delegation reports**: Results returned from subagent invocations
- **Blockers**: Documented in notes.md or raised directly

### CTO → All
- **Task briefs**: Clear requirements and acceptance criteria
- **memory.jsonl**: Architectural decisions and context
- **Documentation**: Updated architecture and roadmap docs

## Shared Conventions

### File References
- Use relative paths with line markers: `src/components/Button.tsx:42`
- Reference task IDs: `TASK-009`
- Link to documentation: `@docs/architecture-plan.md`

### Command Execution
- Record all commands executed in notes.md
- Document pass/fail status
- Include relevant error messages
- Note any workarounds applied

### Progress Tracking
All agents should use TodoWrite to show progress:
- Break work into trackable items
- Mark items as in-progress, completed, or blocked
- Update statuses in real-time
- Make workflow visible to operator

### Response Style
- **Concise**: Clear and direct communication
- **Structured**: Use bullet lists and sections
- **Evidence-based**: Reference specific files and lines
- **Actionable**: Provide clear next steps
- **Professional**: Maintain respectful, collaborative tone

## Task YAML Structure

All agents reference the task YAML:

```yaml
id: TASK-###
title: Brief descriptive title
status: pending|in-progress|review|completed|changes-requested
summary: |
  Why this task exists and strategic importance

requirements:
  - id: R1
    description: Specific acceptance criterion
    status: todo|in-progress|done|blocked

deliverables:
  - Description of expected outputs with paths

implementation_notes:
  - Architectural constraints
  - Technical guidelines
  - API documentation links

validation:
  commands:
    - pnpm lint
    - pnpm test
    - pnpm build
  manual_steps:
    - Manual QA procedures

resources:
  docs: [relevant documentation paths]
  code_paths: [files likely to be modified]

review:
  checklist: agent-work/review-checklist.md
```

## Quality Standards

All agents should ensure:
- **Code Quality**: Follows conventions, readable, maintainable
- **Testing**: Adequate coverage, tests pass
- **Security**: No vulnerabilities, proper validation
- **Performance**: No regressions, efficient implementation
- **Documentation**: Code comments, updated docs, clear notes

## Conflict Resolution

When executor and reviewer disagree:
1. Reviewer documents concerns in review.md
2. CTO reviews both perspectives
3. CTO makes authoritative decision based on:
   - Project conventions
   - Architectural principles
   - Security/performance requirements
   - Long-term maintainability
4. CTO communicates decision with rationale
5. Executor implements resolution
6. Reviewer validates resolution

## Best Practices

### For All Agents
- Read task brief carefully before starting
- Update progress frequently via TodoWrite
- Document decisions and rationale
- Reference specific files and lines
- Keep responses focused and concise
- Follow established conventions

### For CTO
- Provide clear, unambiguous requirements
- Set realistic scope and timelines
- Review work thoroughly before approval
- Update memory.jsonl with insights
- Resolve conflicts decisively

### For Executor
- Implement minimal, focused changes
- Test thoroughly before completion
- Document decisions in notes.md
- Run full validation suite
- Create comprehensive PRs

### For Reviewer
- Be thorough but fair
- Provide specific, actionable feedback
- Check security and performance
- Verify all requirements met
- Approve only production-ready code

## Maintenance

### Regular Updates
- Keep conventions.md current as processes evolve
- Update agent prompts when roles change
- Refresh project.yaml and workspace.map.json
- Maintain memory.jsonl with key decisions

### Continuous Improvement
- Document lessons learned in memory.jsonl
- Refine task templates based on experience
- Improve validation and testing processes
- Enhance agent coordination patterns

## Getting Help

- **Documentation**: See `docs/` for detailed guides
- **Quick Reference**: `docs/claude-code-quick-reference.md`
- **Operations Guide**: `docs/agent-ops-guide.md`
- **Test Delegation**: Use `/test-agent` to verify system works

Remember: Effective collaboration requires clear communication, well-defined responsibilities, and mutual respect between all agents.
