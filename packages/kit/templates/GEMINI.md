# Project Agent Rules

- **Output diet:** Report only files changed, verification proof (`PASS`/`FAIL` + command), and bugs fixed. Skip step-by-step narration.
- **Model & effort calibration:** Reserve high/`xhigh` reasoning (e.g., Gemini 4 Neon `xhigh`) for shaders, 3D/physics math, architecture, and stubborn root-cause bugs; execute scoped edits and test runs with Orchestrator or faster executor models (e.g., Hydrogen/Helium).
- **Lazy MCP:** Keep MCP tools lazy-loaded (`call_mcp_tool`) unless one specific tool is hit every turn, preserving the 20,000-token customization budget.
- **2-strike reset:** If a bug survives 2 fix attempts in a long thread, revert messy edits, open a fresh thread, and trace root cause with `astra-codebase-xray` before editing again.
- **Milestone commits:** Never layer visual/shader polish onto uncommitted graybox code.
