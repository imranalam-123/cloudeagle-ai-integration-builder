import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

function App() {
  const [name, setName] = useState("Calendly");
  const [url, setUrl] = useState("https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer");
  const [analysis, setAnalysis] = useState(null);
  const [code, setCode] = useState("");
  const [validation, setValidation] = useState(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);

  async function api(path, options) {
    const response = await fetch(API_BASE_URL + path, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Request failed");
    return data;
  }

  async function analyze() {
    setBusy(true); setError("");
    try {
      let data;
      if (file) {
        const form = new FormData(); form.append("file", file);
        data = await api("/analyze-upload?application_name=" + encodeURIComponent(name), { method: "POST", body: form });
      } else {
        data = await api("/analyze", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ application_name: name, spec_url: url })
        });
      }
      setAnalysis(data.analysis);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function generate() {
    setBusy(true); setError("");
    try {
      const data = await api("/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_name: name, analysis })
      });
      setCode(data.code); setStep(1);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function validate() {
    setBusy(true); setError("");
    try {
      const data = await api("/validate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      setValidation(data); setStep(2);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function loadDemo() {
    setBusy(true); setError("");
    try {
      const data = await api("/demo/calendly");
      setName("Calendly"); setFile(null); setAnalysis(data.analysis);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="app">
      <aside>
        <h2>CloudEagle</h2><small>AI INTEGRATION BUILDER</small>
        {["Overview", "Integrations", "Integration Builder", "API Connections", "Logs & Monitoring"].map(item =>
          <p key={item} className={item === "Integration Builder" ? "active" : ""}>{item}</p>
        )}
      </aside>
      <main>
        <header>Integrations / Integration Builder <span>Prototype workspace</span></header>
        <h1>Build a new integration</h1>
        <p>Turn API documentation into integration code with AI.</p>
        <nav>{["Documentation", "Generate", "Test", "Deploy"].map((item, i) =>
          <b key={item} className={step === i ? "on" : ""}>{i + 1}. {item}</b>
        )}</nav>
        {error && <p className="error">{error}</p>}

        {step === 0 && <section>
          <h3>API documentation</h3>
          <label>Application name</label>
          <input value={name} onChange={e => setName(e.target.value)} />
          <label>API documentation URL</label>
          <input value={url} onChange={e => { setUrl(e.target.value); setFile(null); }} />
          <label>Or upload OpenAPI JSON/YAML</label>
          <input type="file" accept=".json,.yaml,.yml" onChange={e => setFile(e.target.files[0])} />
          <button className="light" disabled={busy} onClick={loadDemo}>Load Calendly demo</button>
          <button disabled={busy} onClick={analyze}>Analyze documentation</button>
          {analysis && <div className="result">
            <h3>{analysis.api_title} · {analysis.endpoint_count} endpoints</h3>
            <p>Server: {analysis.server} · Auth: {analysis.auth_schemes.join(", ")}</p>
            {analysis.endpoints.map((endpoint, i) => <p key={i}>
              <b>{endpoint.method}</b> &nbsp; <code>{endpoint.path}</code> — {endpoint.summary}
            </p>)}
            <button disabled={busy} onClick={generate}>Generate integration code →</button>
          </div>}
        </section>}

        {step === 1 && <section>
          <h3>Generated Python code</h3>
          <textarea value={code} onChange={e => setCode(e.target.value)} />
          <p>Review endpoint paths and permissions. Code is not executed.</p>
          <button className="light" onClick={() => setStep(0)}>Back</button>
          <button disabled={busy} onClick={validate}>Validate code →</button>
        </section>}

        {step === 2 && <section>
          <h3>Validation results</h3>
          <h2>{validation?.message}</h2>
          <p>{validation?.valid_syntax ? "Python syntax valid" : "Fix syntax errors"}</p>
          {validation?.issues?.map((item, i) => <p className="error" key={i}>{item}</p>)}
          <p className="note">Basic syntax validation only; not a sandbox security test.</p>
          <button className="light" onClick={() => setStep(1)}>Back to code</button>
          <button onClick={() => setStep(3)}>Deployment review →</button>
        </section>}

        {step === 3 && <section>
          <h3>Sandbox-first deployment</h3>
          <p>Production deployment is intentionally disabled. Test generated code in an isolated sandbox with test credentials, review results and obtain customer approval before production.</p>
          <button onClick={() => { setStep(0); setAnalysis(null); setCode(""); setValidation(null); }}>Start another integration</button>
        </section>}

        <footer>CloudEagle AI Integration Builder · Educational prototype · Not production ready</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
