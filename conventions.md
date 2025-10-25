# Conventions (Claude Code)

## Commit Style

- Use imperative mood (`TASK-010 add friend invitation banner`).
- Prefix commits with the task ID when applicable.
- Keep subject lines ≤ 72 characters; add concise bodies for context or follow-ups.
- Avoid emoji and merge commits; squash merge via GitHub if multiple commits remain.

## Pull Request Template

```
## Summary
- What changed?
- Why now?

## Testing
- [ ] pnpm lint
- [ ] pnpm test
- [ ] pnpm build
- [ ] Other (describe)

## Screenshots / Evidence
- N/A or attach images/GIFs/output.

## Checklist
- [ ] Linked task folder: agent-work/tasks/TASK-###/
- [ ] Updated docs or TODOs if behavior changed
- [ ] Added follow-up issues (if needed)
```

## Git & GitHub Workflow

### Branch Management
- Worktree already exists for each task; stay on the provided branch (e.g., `task-###-slug`).
- Create worktree via `/task-publish TASK-###` or `./taskctl.sh publish TASK-###`

### Preferred Commands
```bash
git status                  # Ensure only intended files appear
git add <files>            # Stage specific files
git commit -m "TASK-### short summary"
git push origin HEAD       # Push current branch
```

### Pull Request Creation
Using GitHub CLI (preferred):
```bash
gh pr create \
  --base main \
  --head <branch> \
  --title "TASK-### Brief description" \
  --body-file agent-work/tasks/TASK-###/notes.md
```

### Important Rules
- **Avoid** `git commit --amend`, `git push --force`, or rewriting history unless the CTO instructs you to
- **Reviewers** should stage their `review.md`/`notes.md` updates in a dedicated commit (e.g., `TASK-### review notes`) and `git push origin HEAD` after recording feedback
- **Never** force-push to main branch

## Code Style

- **TypeScript/React** with strict ESLint rules; no untyped `any`
- **TailwindCSS** for styling; prefer utility classes and component variants
- **Fonts** currently rely on Tailwind's system `font-sans`; avoid `next/font` or remote downloads until we self-host assets
- **Module Organization**: Keep modules small and feature-scoped; colocate hooks and components under `apps/web/src`
- **Server Code**: Supabase/Hono code belongs under `apps/api` (when introduced) or shared packages
- **Pure Functions**: Favor pure functions and explicit return types; document edge cases with short comments

## Task Management (Claude Code)

### Creating Tasks

**Option 1: Slash Command** (from any session):
```bash
/task-create Implement Redis caching for API responses
```
Claude Code generates comprehensive YAML brief automatically.

**Option 2: Manual** (for more control):
1. Copy `agent-work/tasks/TASK-000-template` to `TASK-###`
2. Customize `TASK-###.yaml` with requirements and validation
3. Initialize `notes.md`, `review.md`, `patch.diff`

### Publishing Tasks

Prepare task worktree:
```bash
/task-publish TASK-###
```

Or via script:
```bash
./taskctl.sh publish TASK-### [slug]
```

This automatically:
- Commits task folder to main branch
- Pushes to origin
- Creates git worktree at `../task-###-slug`
- Copies `.env*` files for local development

### Task Execution

**Direct Launch**:
```bash
cd ../task-009-feature
./executor.sh TASK-009
```

**CTO Delegation**:
```
# From CTO session:
"Delegate TASK-009 to executor agent for implementation"
```

### Progress Tracking

**TodoWrite Tool**: Agents use TodoWrite to show real-time progress:
- Break down requirements into subtasks
- Mark items as in-progress, completed, or blocked
- Provide visibility into implementation workflow
- Track validation steps

**Check Status**:
```bash
/task-status TASK-009    # Specific task
/task-status all         # All tasks
```

## Testing Strategy

### Automated Validation
Use the `validation` skill for comprehensive checks:
```
"Run the validation suite"
```

This executes:
- `pnpm lint` - Code style and quality (blocking)
- `pnpm test` - Unit/integration tests with coverage
- `pnpm build` - Production build verification
- Security audit and dependency checks

### Test Organization
- **Unit/Integration**: Add or update `*.test.ts(x)` when touching logic
- **End-to-End**: Playwright suite (TBD) must pass before release branches merge
- **Manual QA**: Document in task notes when automated coverage is missing

### Test Execution
Run tests via `test-runner` skill:
```
"Execute full test suite with coverage analysis"
```

Provides structured report with:
- Pass/fail status for each test
- Coverage percentages
- Performance metrics
- Actionable recommendations

## Branching & Releases

- **Feature branches** named `task-###-short-description`
- **Keep branches short-lived**; open PRs early for visibility
- **Main branch is always releasable**; rely on feature flags for incomplete functionality
- **Squash merge** PRs to keep clean history

## Documentation

### When to Update
- Architecture, commands, or dependencies change → update `docs/`
- Significant product/tech decisions → update `memory.jsonl` (CTO only)
- Task work → maintain artifacts in `agent-work/tasks/TASK-###/`
- Process changes → update `conventions.md`, `docs/agent-collaboration.md`

### Documentation Files
- **README.md** - Project overview and quick start
- **CLAUDE.md** - Repository guidelines for Claude Code
- **docs/architecture-plan.md** - Long-term technical strategy
- **docs/task-backlog.md** - Prioritized work items
- **docs/refactor-roadmap.md** - Near-term refactoring priorities
- **docs/data-model.md** - Database schema and relationships
- **docs/environment.md** - Environment variable matrix
- **docs/agent-collaboration.md** - Multi-agent workflow
- **docs/agent-ops-guide.md** - Human operator procedures

### Memory Management
Only CTO agent can update `memory.jsonl`:
- Capture **why** decisions were made, not just what
- Include context and rationale
- Link to relevant files and tasks
- Use `memory-curator` skill for assistance

Format:
```json
{
  "id": "mem-XXXX",
  "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
  "author": "cto",
  "summary": "Decision summary with rationale",
  "tags": ["architecture", "category"],
  "links": ["path/to/file", "TASK-###"]
}
```

## Claude Code Agent Skills

### Available Skills
- **validation** - Comprehensive validation suite (lint, test, build, security)
- **test-runner** - Execute and analyze tests with detailed reporting
- **memory-curator** - Manage memory.jsonl (CTO-only)

### Skill Invocation
Skills are automatically invoked based on request context:
```
"Run the validation suite"           → validation skill
"Execute tests with coverage"        → test-runner skill
"Update memory with this decision"   → memory-curator skill
```

## Slash Commands

### Task Management
- `/task-create <description>` - Create new task with brief
- `/task-status [TASK-ID|all]` - Check task progress
- `/task-publish TASK-###` - Prepare git worktree

### Agent Testing
- `/test-agent` - Verify agent delegation works correctly

## Agent Responsibilities

### CTO Agent (Main Session)
- Strategic planning and prioritization
- Task creation and assignment
- Memory.jsonl curation
- Final review and go/no-go decisions
- Conflict resolution between executor and reviewer

### Executor Agent
- Code implementation within task scope
- Writing tests and documentation
- Running validation suite
- Creating PRs with comprehensive notes
- **Cannot** modify memory.jsonl or review.md

### Reviewer Agent
- Code quality and security review
- Running validation and tests
- Documenting findings in review.md
- PR approval or change requests
- **Cannot** modify implementation or memory.jsonl

## Code Quality Standards

- Follow established patterns and conventions
- Handle errors gracefully with appropriate logging
- Include comments for complex logic
- Use meaningful, descriptive names
- Properly type all functions and variables
- Avoid code duplication
- Consider performance implications
- Write tests for new functionality

## Security Requirements

- Validate all user inputs
- Use parameterized queries (prevent SQL injection)
- Sanitize output (prevent XSS)
- Implement CSRF protection where needed
- Proper authentication/authorization checks
- Never expose secrets in client code
- Secure session management
- Rate limiting for APIs

## Review Checklist

Before marking task complete:
- [ ] All requirements implemented and tested
- [ ] Validation suite passing
- [ ] Documentation updated
- [ ] notes.md comprehensive with outcome section
- [ ] patch.diff generated
- [ ] Task YAML statuses updated
- [ ] PR created with proper description
- [ ] Security implications reviewed
- [ ] Performance impact assessed

## Migration Notes

Original Codex conventions preserved in `codex-agent-docs/conventions.md` for reference. Current conventions enhanced for Claude Code with:
- Native task management slash commands
- Agent skill integration
- TodoWrite progress tracking
- Structured validation reporting
- Enhanced documentation requirements

See `docs/claude-code-migration.md` for migration details.
