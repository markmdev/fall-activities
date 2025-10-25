---
name: memory-curator
description: Manage architectural decisions and insights in memory.jsonl
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash
---

You are managing the memory.jsonl file, which serves as an immutable audit trail of architectural decisions for the fall-activities project. This skill is restricted to CTO-level operations.

## Memory Entry Structure

Each entry must follow this schema:
```json
{
  "id": "mem-XXXX",
  "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
  "author": "cto",
  "summary": "Brief description of the decision or insight",
  "tags": ["architecture", "decision", "category"],
  "links": ["path/to/relevant/file", "TASK-###"]
}
```

## Operations

### 1. Read Current Memory
First, read and understand existing entries:
```bash
cat memory.jsonl | jq -s '.'
```

### 2. Generate Next ID
Find the highest existing ID and increment:
```bash
# Extract max ID
tail -1 memory.jsonl | jq -r '.id' | sed 's/mem-//'
```

### 3. Create New Entry

Construct a new memory entry based on:
- Recent architectural decisions
- Lessons learned from completed tasks
- Technology choices and rationale
- Process improvements identified
- Team insights and patterns observed

### 4. Validate Entry

Before appending, ensure:
- ID is unique and sequential
- Timestamp is current ISO 8601
- Summary is concise but complete
- Tags are relevant and searchable
- Links point to valid files/tasks

### 5. Append to Memory

```bash
# Append new entry (single line JSON)
echo '{"id":"mem-XXXX","timestamp":"...","author":"cto","summary":"...","tags":[...],"links":[...]}' >> memory.jsonl
```

## Memory Categories

### Architecture Decisions
Tag: `architecture`
- Technology stack changes
- Infrastructure decisions
- API design choices
- Database schema evolution
- Service boundaries

### Process Improvements
Tag: `process`
- Workflow optimizations
- Tool adoptions
- Convention changes
- Automation implementations

### Technical Debt
Tag: `tech-debt`
- Identified debt items
- Refactoring decisions
- Cleanup priorities
- Legacy code handling

### Performance
Tag: `performance`
- Optimization strategies
- Benchmark results
- Scaling decisions
- Resource management

### Security
Tag: `security`
- Security improvements
- Vulnerability fixes
- Authentication changes
- Data protection measures

### Lessons Learned
Tag: `lessons`
- Post-mortem insights
- Mistake corrections
- Success patterns
- Team learnings

## Entry Guidelines

### Good Memory Entry
```json
{
  "id": "mem-0005",
  "timestamp": "2024-10-25T10:30:00Z",
  "author": "cto",
  "summary": "Migrated from custom agent framework to Claude Code subagents, leveraging native Task tool for delegation and TodoWrite for progress tracking. Reduces complexity and improves agent coordination.",
  "tags": ["architecture", "agents", "migration"],
  "links": ["TASK-009", ".claude/agents/", "docs/migration-guide.md"]
}
```

### What to Capture
- **Why** decisions were made (not just what)
- Trade-offs considered
- Alternatives evaluated
- Expected outcomes
- Success criteria

### What to Avoid
- Implementation details (belong in task notes)
- Temporary workarounds
- Personal opinions without data
- Duplicate entries
- Trivial changes

## Memory Queries

Useful queries for memory analysis:

```bash
# Find all architecture decisions
cat memory.jsonl | jq -s '.[] | select(.tags | contains(["architecture"]))'

# Get entries for specific task
cat memory.jsonl | jq -s '.[] | select(.links | contains(["TASK-005"]))'

# Recent entries (last 5)
tail -5 memory.jsonl | jq -s '.'

# Entries by date range
cat memory.jsonl | jq -s '.[] | select(.timestamp >= "2024-10-24T00:00:00Z")'
```

## Integration with Task Workflow

After task completion:
1. Review task outcomes
2. Identify architectural insights
3. Document decisions made
4. Create memory entry if significant
5. Link to task and relevant files

## Memory Maintenance

Periodically:
1. Review memory for patterns
2. Identify recurring themes
3. Update documentation based on insights
4. Create tasks for identified improvements
5. Ensure memory remains searchable

Remember: memory.jsonl is append-only. Never modify or delete existing entries. Each entry should provide value for future decision-making.