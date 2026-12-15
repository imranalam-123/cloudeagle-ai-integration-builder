# CloudEagle AI Integration Builder

React + FastAPI prototype. Run backend: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload`. Run frontend in another terminal: `cd frontend && npm install && npm run dev`. Open http://localhost:5173. Use Load Calendly Demo → Analyze → Generate → Validate.

Optional AI generation: copy `backend/.env.example` to `backend/.env`, then set OPENAI_API_KEY and OPENAI_MODEL to a model enabled for your API account. Without these, demo generation is used.

This is an educational prototype. It does not execute generated code or deploy to production. Validation is basic syntax checking. The URL analyzer currently accepts HTTPS URLs but is not hardened against server-side request forgery (SSRF); only use trusted public API-spec URLs. Before production, add strict hostname/IP allowlists, DNS-rebinding defenses, redirect controls, response-size limits, isolated sandbox execution, network controls, secrets management, dependency scanning, audit logs and human approval.
