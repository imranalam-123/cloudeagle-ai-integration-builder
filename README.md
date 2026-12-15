# CloudEagle AI Integration Builder

A React + FastAPI educational prototype that analyzes OpenAPI documents, generates a Python API client, validates its syntax, runs isolated mock contract checks, and exports a Docker-ready connector package.

## Live application
- Frontend: https://cloudeagle-integration-builder.onrender.com
- Backend health: https://cloudeagle-integration-builder-api.onrender.com/health

## Run locally

Backend:
```bash
cd backend
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend (in a second terminal):
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Optional AI generation: copy `backend/.env.example` to `backend/.env`, then set `OPENAI_API_KEY` and `OPENAI_MODEL` to a model enabled for your API account. Without those values the app uses its demo generator.

## Workflow
1. Load the built-in Calendly demo or upload a valid OpenAPI JSON/YAML file.
2. Generate a Python client from the API metadata.
3. Validate Python syntax.
4. Run the isolated mock test suite.
5. Download a Docker/Render deployment ZIP for review and manual deployment.

## Sandbox test endpoint

`POST /sandbox/test` accepts `application_name`, `analysis`, and `code`. It parses the supplied Python source and checks for a client class interface, environment-based bearer-token handling, and mock HTTP responses from approved GET endpoint paths. The HTTP checks use `httpx.MockTransport`, so no external SaaS API is contacted. **The endpoint never executes the submitted Python code.** These are mock contract checks, not a secure arbitrary-code execution sandbox or a provider acceptance test.

## Deployment package

`POST /deployment/package` creates a ZIP containing:
- `client.py`: generated client source (review before use).
- `app.py`: authenticated GET-only proxy limited to paths in the OpenAPI manifest.
- `manifest.json`: API server and allowed GET endpoints.
- `Dockerfile`, `requirements.txt`, and `render.yaml`.
- `.env.example` and deployment instructions.

To deploy a generated connector, extract the ZIP, push its contents to a separate Git repository, create a Render Blueprint or Docker web service, and set `SAAS_ACCESS_TOKEN` and `INTEGRATION_API_KEY` in the hosting provider's secret environment settings. Never commit credentials. Start with a least-privilege, read-only SaaS token. The ZIP export does not automatically create or deploy a new service; provider-specific OAuth, write operations, rate limiting, audit logging, secret rotation, and monitoring need to be implemented and reviewed separately.

## Security limitations

This is an educational prototype, not production-hardened software. The OpenAPI URL analyzer currently accepts HTTPS URLs but is not fully hardened against server-side request forgery (SSRF); analyze only trusted public URLs. Before production, add hostname/IP allowlists and DNS-rebinding protections, bounded downloads, isolated execution for any future code-running feature, outbound network controls, dependency scanning, audit logs, rate limits, and human approval. The generated deployment package runs its client code when deployed, so inspect and test that code before using real credentials.
