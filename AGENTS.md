# Web frontend — agent guide

Read the workspace [`../../AGENTS.md`](../../AGENTS.md) and repository [`../AGENTS.md`](../AGENTS.md) first.

## References

- API contracts: [`../Endpoints.md`](../Endpoints.md)
- Shared implemented flows: [`../../docs/architecture/implemented-flows.md`](../../docs/architecture/implemented-flows.md)
- AI lawyer agent architecture: [`../../docs/architecture/ai-lawyer-agent.md`](../../docs/architecture/ai-lawyer-agent.md)
- Active work queue: [GitHub Project #6](https://github.com/users/isoto-muuyal/projects/6)

This project is the React web frontend. Keep API calls aligned with `../Endpoints.md`; update that contract when the server contract changes. The live lawyer chat calls `POST /web/api/v1/lawyers/agent`; verify current behavior in the API source and do not treat older simulated-matcher notes as current.
