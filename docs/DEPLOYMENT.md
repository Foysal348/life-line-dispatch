# Deployment

Deployment is not authorized yet.

## Local production check

Use Node.js 22 or newer. Install dependencies, run unit tests, build, run browser tests against the production preview, and verify offline behavior. Exact commands and results are maintained in README and `TEST-RESULTS.md`.

## Future static hosting

The `dist/` directory can be hosted on an approved static host. The optional `api/incident-intake` endpoint requires a compatible serverless host and server-only `FIREWORKS_API_KEY` and `FIREWORKS_MODEL` values. The core application must remain usable without those values.

Before any deployment: review Git history and files for secrets, verify data redistribution rights, test signed-out access, and obtain explicit external-deployment authorization.
