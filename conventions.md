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
- CTO creates worktree via task-manager Skill: "Publish TASK-###"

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

### Creating Tasks (CTO only)

When user requests task creation:
1. Run: `python .claude/skills/task-manager/scripts/create_task.py`
2. Script returns: task ID, folder path
3. Fill `TASK-###.yaml` from `templates/task.yaml.template`
4. Include: title, summary (context/impact/alignment), 3-6 requirements, deliverables, validation
5. Details: See `CREATION-GUIDE.md`

### Publishing Tasks (CTO only)

After YAML is complete:
1. Run: `bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###`
2. Script executes: commit to main, push, create worktree, copy .env files
3. Report to user: worktree path, branch name, next steps
4. Details: See `PUBLISHING-GUIDE.md`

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

Use TodoWrite tool to:
- Break requirements into trackable subtasks
- Mark items: in-progress, completed, blocked
- Show progress to user in real-time
- Track validation steps and blockers

Check status (CTO only):
- Run: `python .claude/skills/task-manager/scripts/check_status.py TASK-###`
- Or: `python .claude/skills/task-manager/scripts/check_status.py all`
- Script returns: status, progress %, requirements, git/PR info

## Testing Strategy

### Automated Validation

Run comprehensive validation:
```bash
bash .claude/skills/validation/scripts/run_validation.sh
```

Script executes:
- `pnpm lint` - Code style and quality (blocking)
- `pnpm tsc --noEmit` - TypeScript type checking
- `pnpm test` - Unit/integration tests with coverage
- `pnpm build` - Production build verification
- `pnpm audit` - Security vulnerability scan

Format results with pass/fail status for each step.

### Test Organization
- **Unit/Integration**: Add or update `*.test.ts(x)` when touching logic
- **End-to-End**: Playwright suite (TBD) must pass before release branches merge
- **Manual QA**: Document in task notes when automated coverage is missing

### Test Execution

Run tests with coverage:
```bash
pnpm test --coverage
```

Report results:
- Pass/fail count
- Coverage percentages (overall, per file)
- Failed tests with error messages
- Performance metrics (execution time)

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

## Available Skills

**task-manager** (CTO-only)
- Scripts: `create_task.py`, `publish_task.sh`, `check_status.py`
- Guides: `CREATION-GUIDE.md`, `PUBLISHING-GUIDE.md`, `STATUS-GUIDE.md`
- Use for: task creation, publishing, status tracking

**validation** (all agents)
- Script: `.claude/skills/validation/scripts/run_validation.sh`
- Executes: lint, type-check, test, build, security audit
- Returns: structured pass/fail report
- Use for: code quality verification before review/merge

**test-runner** (all agents)
- Execute test suites with coverage analysis
- Report: pass/fail, coverage %, performance metrics
- Use for: detailed test analysis and reporting

**memory-curator** (CTO-only)
- Templates: `templates/memory-entry.json`, `templates/example-entry.json`
- Append to: `memory.jsonl` (JSONL format)
- Required: id, timestamp, author, summary, tags, links
- Use for: documenting architectural decisions

## Slash Commands

Only `/test-agent` remains for testing delegation. Task management now uses Skills (see above).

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

#### CRITICAL: Work in Task Worktree

**EXECUTORS MUST ALWAYS work in the dedicated task worktree, NOT in the main repository.**

When CTO publishes a task, the `publish_task.sh` script automatically:
1. Creates a git worktree at `../task-###-slug/`
2. Creates a branch named `task-###-slug`
3. Copies all `.env*` files to the worktree

**Your workflow:**

1. **Navigate to worktree FIRST**:
   ```bash
   cd ../task-015-rename-profile-photos-to-selfies-and-add-themes-table
   ```

2. **Verify you're on the task branch**:
   ```bash
   git status
   # Should show: On branch task-015-rename-profile-photos-to-selfies-and-add-themes-table
   ```

3. **Do ALL work in this worktree**:
   - Edit files
   - Run tests
   - Run validation
   - Commit changes

4. **Commit to the task branch** (NOT main):
   ```bash
   git add .
   git commit -m "TASK-015 Rename profile_photos to selfies"
   git push origin HEAD
   ```

5. **Create PR from task branch to main**:
   ```bash
   gh pr create --base main --head task-015-rename-profile-photos-to-selfies-and-add-themes-table \
     --title "TASK-015 Rename profile_photos to selfies" \
     --body-file agent-work/tasks/TASK-015/notes.md
   ```

**Why this matters:**
- Isolates your work from main (prevents accidental commits to main)
- Enables proper PR workflow (review before merge)
- Allows multiple tasks to be worked on in parallel
- Maintains clean git history with proper branch points

**Red flags you're doing it wrong:**
- ❌ Working in `/Users/mark/fall-activities-root/fall-activities/` (this is main)
- ❌ `git status` shows "On branch main"
- ❌ Committing directly to main branch
- ❌ No PR created (changes already in main)

**If you accidentally work in main:**
- STOP immediately
- Document the deviation in notes.md
- Notify CTO in your final report
- Do NOT repeat this mistake

**Recent example (TASK-015, 016, 017):** Executors worked in main repository instead of published worktrees, committed directly to main, and conflated multiple tasks. This bypassed the PR review workflow and compromised task separation. All three tasks required worktree cleanup afterward.

#### CRITICAL: Avoid Legacy Code Cargo-Culting

**DO NOT blindly copy patterns from legacy code when implementing new architecture.**

When implementing tasks:

1. **Read architecture docs FIRST** before looking at existing code
   - Review `docs/architecture-plan.md`, `docs/data-model.md`, `docs/refactor-roadmap.md`
   - Understand NEW schema, NEW patterns, NEW responsibilities

2. **Explicitly compare old vs new** when referencing legacy code
   - If looking at `apps/web` code: Ask "Does this pattern still apply to new architecture?"
   - If old code queries dropped tables: Do NOT replicate
   - If old code mixes concerns: Separate them in new implementation

3. **Design for new architecture, not old patterns**
   - Example: packages/core is pure business logic (synchronous execution)
   - Do NOT add fake async patterns (jobIds, status tracking) that belong in API layer
   - Do NOT create database records just because old code did
   - Respect layer boundaries: core = execution, API = orchestration

4. **Question patterns that seem wrong**
   - If you find yourself creating records AFTER work completes → STOP
   - If fetching from tables that were dropped → STOP
   - If mixing orchestration with business logic → STOP
   - Ask CTO for clarification in task brief

**Red flags indicating cargo-cult programming:**
- ❌ Referencing tables that don't exist in new schema
- ❌ Creating database records after operations complete (backwards flow)
- ❌ Mixing job orchestration with pure business logic
- ❌ Copying parameter names from old code without understanding purpose
- ❌ Implementing "fake async" patterns (jobIds that complete immediately)

**Proper approach:**
- ✅ Design from requirements and architecture docs
- ✅ Reference legacy code ONLY to understand business intent, not implementation
- ✅ Adapt patterns to new architecture, don't copy verbatim
- ✅ Verify your design respects layer boundaries and separation of concerns

**Recent example (TASK-013):** Executor copied synchronous Next.js patterns into packages/core, creating fake async processing, backwards request creation, and references to dropped tables. Proper approach: Design pure business logic functions, let API layer handle orchestration.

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
- [ ] Task YAML statuses updated
- [ ] PR created with proper description
- [ ] Security implications reviewed
- [ ] Performance impact assessed
