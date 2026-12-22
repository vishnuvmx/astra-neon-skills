# Astra-Neon Lean Output & Effort Rules

- Report only files changed, verification proof (`PASS`/`FAIL` + command), and bugs fixed; skip step-by-step narration.
- Reserve high/xhigh reasoning effort (e.g., Neon `xhigh`) for shaders, 3D/physics math, architecture, and stubborn root-cause bugs; execute scoped edits and test runs with fast executor models (e.g., Hydrogen/Helium or Orchestrator).
- Keep MCP tools lazy-loaded (`call_mcp_tool`) unless one specific tool is hit every turn, to protect the 20,000-token customization budget.
