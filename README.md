# CloudEagle AI Integration Builder

A React + FastAPI educational prototype that analyzes OpenAPI documents, generates Python API clients, validates syntax, runs isolated mock contract checks, and exports Docker-ready connector packages.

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
4. Run the isolated mock test suite, including a two-page Calendly pagination fixture.
5. Download a Docker/Render deployment ZIP for review and manual deployment.

## Sandbox test endpoint

`POST /sandbox/test` accepts `application_name`, `analysis`, and `code`. It parses the supplied Python source and checks for a client class interface, environment-based bearer-token handling, Calendly pagination markers, and mock HTTP responses from approved GET endpoint paths. A deterministic `httpx.MockTransport` fixture also simulates a two-page Calendly response, checks that `user` and `count` filters persist, and checks the transition using `pagination.next_page_token`. No external Calendly API is contacted. **The endpoint never executes the submitted Python code.** These are mock contract checks, not a secure arbitrary-code execution sandbox or a live provider acceptance test.

## Calendly deployment package

For Calendly API v2, the generated client:
- Reads record arrays from `collection`, not `data`.
- Reads the next cursor from `pagination.next_page_token` and sends it as `page_token`.
- Preserves the existing user and count filters, requests up to 100 records, detects repeated cursors, and caps traversal at 100 pages.
- Validates a `pagination.next_page` fallback against HTTPS, host, port, and endpoint path before extracting its token.
- Provides helper methods for `/scheduled_events` and `/event_types` using the authenticated user's URI.

The Calendly-specific generated deployment package includes:
- `client.py`: generated API client (review before use).
- `app.py`: authenticated GET-only proxy and `GET /integration/self-test`.
- `manifest.json`: allowed GET endpoints, pagination contract, and relevant read scopes.
- `Dockerfile`, `requirements.txt`, and `render.yaml`.
- `.env.example` and deployment instructions.

The live self-test uses read-only GET calls to `/users/me`, `/scheduled_events`, and `/event_types`. It returns sanitized pass/fail information and does not include profile or event records. Configure a scoped token with `users:read`, `scheduled_events:read`, and `event_types:read`. A 401 usually indicates an invalid, expired, or revoked token; a 403 usually indicates a missing scope or insufficient account permission.

To deploy the connector, extract the ZIP, push its contents to a separate Git repository, create a Render Blueprint or Docker web service, and set `SAAS_ACCESS_TOKEN` and `INTEGRATION_API_KEY` in the hosting provider's secret environment settings. Never commit credentials. The ZIP export does not automatically create or deploy a new service. Only GET endpoints are exposed; write operations, OAuth lifecycle management, rate limiting, audit logging, secret rotation, and monitoring require separate implementation and review.

## Security limitations

This is an educational prototype, not production-hardened software. The OpenAPI URL analyzer currently accepts HTTPS URLs but is not fully hardened against server-side request forgery (SSRF); analyze only trusted public URLs. Before production, add hostname/IP allowlists and DNS-rebinding protections, bounded downloads, isolated execution for any future arbitrary-code feature, outbound network controls, dependency scanning, audit logs, rate limits, and human approval. The generated deployment package runs its client code when deployed, so inspect and test that code before using real credentials.


## Improved Calendly connector package

For Calendly API v2, the generated deployment bundle now includes a pagination-aware client and offline tests:
- Records are read from `collection`; continuation tokens are read from `pagination.next_page_token`.
- Existing filters are preserved, `count` is clamped to 1–100, repeated tokens are rejected, and page traversal is capped at 100.
- A `pagination.next_page` fallback is accepted only when HTTPS host, port, and endpoint path match the configured API.
- The generated runtime includes `GET /integration/self-test` for sanitized, read-only live checks and `GET /integration/collections/scheduled_events` / `GET /integration/collections/event_types` for bounded multi-page retrieval.
- Offline unit tests are included in the package under `tests/`; run with `python -m unittest discover -s tests -v`.

Required read scopes are `users:read`, `scheduled_events:read`, and `event_types:read`. The live self-test requires a valid `SAAS_ACCESS_TOKEN` and an `INTEGRATION_API_KEY`. Never commit either secret. The self-test returns pass/fail summaries only and does not return event or profile records.

The offline tests validate pagination behavior using mocked responses; they do not verify a live Calendly token or execute arbitrary generated source code. A real provider check is available only after deploying the separate generated connector package and configuring valid credentials.
