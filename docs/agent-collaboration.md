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
└── skills/                     # Reusable capabilities with helper scripts
    ├── task-manager/           # Task lifecycle management
    │   ├── SKILL.md
    │   ├── scripts/            # Helper scripts (create, publish, status)
    │   └── templates/          # Task templates
    ├── validation/             # Code quality validation
    └── memory-curator/         # Memory.jsonl management
```

## Task Lifecycle

### 1. Task Creation (CTO)

**CTO**: Create task brief with requirements

When user requests task creation:
1. Run: `python .claude/skills/task-manager/scripts/create_task.py`
2. Script returns: task ID, folder path
3. Fill `TASK-###.yaml` from template with:
   - Title and summary (context/impact/alignment)
   - 3-6 specific, testable requirements
   - Deliverables with paths
   - Validation commands and manual steps
   - Implementation notes and resources

### 2. Task Publication (CTO)

**CTO**: Publish task for execution

After YAML is complete:
1. Run: `bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###`
2. Script executes: commit to main, push, create worktree, copy .env
3. Report to user: worktree path, branch, next steps

Script output includes:
- Worktree location: `../task-###-slug`
- Branch name: `task-###-slug`
- Next steps for delegation or direct launch

### 3. Implementation (Executor)

**Executor**: Implement requirements in task worktree

Launch options:
- Direct: `cd ../task-009-feature && ./executor.sh TASK-009`
- Delegation: CTO says "Delegate TASK-009 to executor agent for implementation"

Implementation workflow:
1. Read task brief and existing notes
2. Implement code changes following conventions
3. Update notes.md with decisions and progress
4. Use TodoWrite tool to track implementation steps
5. Run validation suite
6. Update task YAML requirement statuses
7. Create pull request
8. Add Outcome section to notes.md

### 4. Review (Reviewer)

**Reviewer**: Validate implementation quality

Launch options:
- Direct: `cd ../task-009-feature && ./reviewer.sh TASK-009`
- Delegation: CTO says "Delegate TASK-009 to reviewer agent for validation"

Review workflow:
1. Read task brief and executor notes
2. Inspect code changes via `git diff origin/main...HEAD`
3. Run validation suite and tests
4. Check security, performance, and quality
5. Verify requirements compliance
6. Document findings in review.md
7. Comment on GitHub PR with verdict
8. Approve, request changes, or block

### 5. Coordination & Resolution (CTO)

**CTO**: Coordinate final steps and make go/no-go decision

Resolution workflow:
1. Review executor's notes.md
2. Check changes via `git diff` if needed
3. Review reviewer's findings in review.md
4. Resolve any conflicts or disagreements
5. If changes needed:
   - Pass reviewer feedback to executor
   - Executor makes changes
   - Delegate back to reviewer for re-validation
6. Make final go/no-go decision
7. Update memory.jsonl with insights
8. Update architecture docs if needed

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
# 1. Create task
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-009.yaml

# 2. Publish task
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# 3. Delegate to executor
"Delegate TASK-009 to executor agent"

# 4. Wait for completion, then delegate to reviewer
"Delegate TASK-009 to reviewer agent"

# 5. Review outcomes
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
- **Git commits**: All code changes viewable via `git diff` / `git log`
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
