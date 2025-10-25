---
name: memory-curator
description: Manage architectural decisions and insights in memory.jsonl. Use when CTO needs to document strategic decisions, lessons learned, or architectural insights. Append-only audit trail for project knowledge.
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash
---

# Memory Curator Skill

Manage memory.jsonl as an immutable audit trail of architectural decisions for the fall-activities project. **CTO-only operation.**

## Quick Start

When CTO wants to document a decision:

1. **Read current entries**: `cat memory.jsonl | jq -s '.'`
2. **Get next ID**: Find highest ID and increment
3. **Create entry** using template: [templates/memory-entry.json](templates/memory-entry.json)
4. **Append to file**: Single-line JSON to memory.jsonl

## Entry Template

Use the template at [templates/memory-entry.json](templates/memory-entry.json):

```json
{
  "id": "mem-XXXX",
  "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
  "author": "cto",
  "summary": "Brief description with context and rationale",
  "tags": ["architecture", "category"],
  "links": ["path/to/file", "TASK-###"]
}
```

See [templates/example-entry.json](templates/example-entry.json) for a complete example.

## Operations

### 1. Generate Next ID

```bash
# Extract max ID from last entry
tail -1 memory.jsonl | jq -r '.id' | sed 's/mem-//'
# Add 1 to get next ID
```

### 2. Create Entry

Required fields:
- **id**: Sequential (mem-0001, mem-0002, etc.)
- **timestamp**: Current time in ISO 8601 format
- **author**: Always "cto"
- **summary**: Concise explanation of WHY, not just WHAT
- **tags**: 2-4 relevant tags for searchability
- **links**: Paths to relevant files or task IDs

### 3. Validate Entry

Before appending, ensure:
- [ ] ID is unique and sequential
- [ ] Timestamp is current ISO 8601
- [ ] Summary captures rationale and context
- [ ] Tags are relevant (see categories below)
- [ ] Links point to valid files/tasks
- [ ] Entry is single-line JSON

### 4. Append to Memory

```bash
# Append new entry (must be single line)
echo '{"id":"mem-XXXX","timestamp":"...","author":"cto","summary":"...","tags":[...],"links":[...]}' >> memory.jsonl
```

**Important**: Append only. Never modify or delete existing entries.

## Memory Categories

Use these tags for organization:

| Tag | Use For |
|-----|---------|
| `architecture` | Technology stack, infrastructure, API design, database schema, service boundaries |
| `process` | Workflow optimizations, tool adoptions, convention changes, automation |
| `tech-debt` | Identified debt, refactoring decisions, cleanup priorities, legacy handling |
| `performance` | Optimization strategies, benchmarks, scaling decisions, resource management |
| `security` | Security improvements, vulnerability fixes, auth changes, data protection |
| `lessons` | Post-mortem insights, mistake corrections, success patterns, team learnings |

Combine tags as needed (e.g., `["architecture", "performance", "database"]`).

## What to Capture

**DO capture**:
- **Why** decisions were made (not just what)
- Trade-offs considered and alternatives evaluated
- Expected outcomes and success criteria
- Architectural patterns and principles applied
- Context that future CTO needs to understand decision

**DON'T capture**:
- Implementation details (belong in task notes)
- Temporary workarounds
- Personal opinions without data
- Duplicate information
- Trivial changes

## Memory Queries

Useful queries for analysis:

```bash
# Find all architecture decisions
cat memory.jsonl | jq -s '.[] | select(.tags | contains(["architecture"]))'

# Get entries for specific task
cat memory.jsonl | jq -s '.[] | select(.links | contains(["TASK-005"]))'

# Recent entries (last 5)
tail -5 memory.jsonl | jq -s '.'

# Entries by date range
cat memory.jsonl | jq -s '.[] | select(.timestamp >= "2024-10-24T00:00:00Z")'

# All security-related decisions
cat memory.jsonl | jq -s '.[] | select(.tags | contains(["security"]))'
```

## Integration with Task Workflow

After completing a significant task:

1. Review task outcomes and notes.md
2. Identify architectural insights or strategic decisions
3. Determine if decision warrants memory entry
4. Create entry capturing WHY and context
5. Link to task ID and relevant files

Not every task needs a memory entry—focus on decisions that:
- Change architecture or infrastructure
- Establish new patterns or conventions
- Provide lessons for future work
- Affect multiple parts of the system
- Have long-term implications

## Memory Maintenance

Periodically review memory to:
1. Identify recurring patterns and themes
2. Update documentation based on insights
3. Create tasks for identified improvements
4. Ensure memory remains searchable and valuable

The memory should tell the story of the project's architectural evolution and strategic decisions.

## Example Workflow

```bash
# 1. Read existing memory
cat memory.jsonl | jq -s '.'

# 2. Find next ID
LAST_ID=$(tail -1 memory.jsonl | jq -r '.id' | sed 's/mem-//')
NEXT_ID=$(printf "mem-%04d" $((LAST_ID + 1)))

# 3. Get current timestamp
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# 4. Create entry (customize summary, tags, links)
echo "{\"id\":\"$NEXT_ID\",\"timestamp\":\"$TIMESTAMP\",\"author\":\"cto\",\"summary\":\"Migrated to Skills-based workflow with helper scripts for better progressive disclosure\",\"tags\":[\"architecture\",\"agents\",\"optimization\"],\"links\":[\"SKILLS-REFACTOR-SUMMARY.md\",\".claude/skills/\"]}" >> memory.jsonl

# 5. Verify entry was added
tail -1 memory.jsonl | jq '.'
```

Remember: Memory is your project's institutional knowledge. Make each entry count.
