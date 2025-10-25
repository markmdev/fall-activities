---
description: Test agent delegation with a simple task
---

Test the Claude Code agent delegation system by having the CTO agent analyze the current task backlog and create a prioritized list.

Use the Task tool to delegate this to the CTO agent:

```
Please review the task backlog in docs/task-backlog.md and:
1. Identify the top 3 highest priority tasks
2. Explain the rationale for prioritization
3. Check if any completed tasks (TASK-001 through TASK-008) have follow-up items
4. Suggest the next task (TASK-009) that should be created
5. Document any architectural insights that should be added to memory.jsonl
```

This test will verify:
- Agent can be successfully invoked via Task tool
- Agent has proper access to read files
- Agent can analyze and provide strategic recommendations
- Tool permissions are correctly configured
- Agent maintains its role boundaries (strategic, not implementation)