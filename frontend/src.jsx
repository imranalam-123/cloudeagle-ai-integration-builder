import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

function App() {
  const [name, setName] = useState("Calendly");
  const [url, setUrl] = useState("https://api.example.com/openapi.json");
  const [analysis, setAnalysis] = useState(null);
  const [code, setCode] = useState("");
  const [generationMode, setGenerationMode] = useState("Demo");
  const [validation, setValidation] = useState(null);
  const [sandbox, setSandbox] = useState(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [packageReady, setPackageReady] = useState(false);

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
        const form = new FormData();
        form.append("file", file);
        data = await api("/analyze-upload?application_name=" + encodeURIComponent(name), { method: "POST", body: form });
      } else {
        data = await api("/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ application_name: name, spec_url: url })
        });
      }
      setAnalysis(data.analysis);
      setCode("");
      setValidation(null);
      setSandbox(null);
      setPackageReady(false);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function generate() {
    setBusy(true); setError("");
    try {
      const data = await api("/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_name: name, analysis })
      });
      setCode(data.code);
      setGenerationMode(data.mode || "Demo");
      setValidation(null);
      setSandbox(null);
      setPackageReady(false);
      setStep(1);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function validate() {
    setBusy(true); setError("");
    try {
      const data = await api("/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      setValidation(data);
      setSandbox(null);
      setStep(2);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function runSandbox() {
    setBusy(true); setError("");
    try {
      const data = await api("/sandbox/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_name: name, analysis, code })
      });
      setSandbox(data);
      setPackageReady(false);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function downloadPackage() {
    setBusy(true); setError("");
    try {
      const response = await fetch(API_BASE_URL + "/deployment/package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_name: name, analysis, code })
      });
      if (!response.ok) {
        let detail = "Could not create deployment package.";
        try { detail = (await response.json()).detail || detail; } catch (_) {}
        throw new Error(detail);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = (name || "saas-integration").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
      anchor.href = objectUrl;
      anchor.download = safeName + "-deployment.zip";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      setPackageReady(true);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function loadDemo() {
    setBusy(true); setError("");
    try {
      const data = await api("/demo/calendly");
      setName("Calendly");
      setFile(null);
      setAnalysis(data.analysis);
      setCode("");
      setValidation(null);
      setSandbox(null);
      setPackageReady(false);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  function reset() {
    setStep(0);
    setAnalysis(null);
    setCode("");
    setValidation(null);
    setSandbox(null);
    setPackageReady(false);
    setError("");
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
        <p>Analyze API documentation, generate a connector, run isolated mock tests and package it for deployment.</p>
        <nav>{["Documentation", "Generate", "Test", "Deploy"].map((item, i) =>
          <b key={item} className={step === i ? "on" : ""}>{i + 1}. {item}</b>
        )}</nav>
        {error && <p className="error">{error}</p>}

        {step === 0 && <section>
          <h3>API documentation</h3>
          <label>Application name</label>
          <input value={name} onChange={e => setName(e.target.value)} />
          <label>Direct OpenAPI JSON/YAML URL</label>
          <input value={url} onChange={e => { setUrl(e.target.value); setFile(null); }} />
          <p className="note">Use a direct link to an OpenAPI JSON/YAML document, not a documentation web page. Only analyze trusted public URLs.</p>
          <label>Or upload OpenAPI JSON/YAML</label>
          <input type="file" accept=".json,.yaml,.yml" onChange={e => setFile(e.target.files[0])} />
          <button className="light" disabled={busy} onClick={loadDemo}>Load Calendly demo</button>
          <button disabled={busy} onClick={analyze}>Analyze documentation</button>
          {analysis && <div className="result">
            <h3>{analysis.api_title} · {analysis.endpoint_count} endpoints</h3>
            <p>Server: {analysis.server} · Auth: {(analysis.auth_schemes || []).join(", ") || "Not specified"}</p>
            {analysis.endpoints.map((endpoint, i) => <p key={i}>
              <b>{endpoint.method}</b> &nbsp; <code>{endpoint.path}</code> — {endpoint.summary}
            </p>)}
            <button disabled={busy} onClick={generate}>Generate integration code →</button>
          </div>}
        </section>}

        {step === 1 && <section>
          <h3>Generated Python connector</h3>
          <p className="note">Generation mode: {generationMode}. Review endpoint names, permissions and provider documentation before using this code.</p>
          <textarea value={code} onChange={e => { setCode(e.target.value); setValidation(null); setSandbox(null); }} />
          <p>Generated code is parsed for validation; it is not executed by the test service.</p>
          <button className="light" onClick={() => setStep(0)}>Back</button>
          <button disabled={busy || !code.trim()} onClick={validate}>Validate code →</button>
        </section>}

        {step === 2 && <section>
          <h3>Validation and isolated mock tests</h3>
          <h2>{validation?.message}</h2>
          <p>{validation?.valid_syntax ? "Python syntax valid" : "Fix syntax errors before testing."}</p>
          {validation?.issues?.map((item, i) => <p className="error" key={i}>{item}</p>)}
          <p className="note">The sandbox parses your submitted Python but never executes it. HTTP contract checks use a local MockTransport and make no external API calls.</p>
          <button disabled={busy || !validation?.valid_syntax} onClick={runSandbox}>Run isolated mock tests</button>
          {sandbox && <div className="result">
            <h3>{sandbox.passed ? "Mock test suite passed" : "Mock test suite needs attention"}</h3>
            <p>{sandbox.mode}</p>
            {sandbox.tests.map((test, i) => <div className="testRow" key={i}>
              <b className={test.passed ? "pass" : "fail"}>{test.passed ? "PASS" : "CHECK"}</b>
              <div><strong>{test.name}</strong><p>{test.details}</p></div>
            </div>)}
            <button disabled={!sandbox.passed} onClick={() => setStep(3)}>Continue to deployment package →</button>
          </div>}
          <button className="light" onClick={() => setStep(1)}>Back to code</button>
        </section>}

        {step === 3 && <section>
          <h3>Package for deployment</h3>
          <p>The ZIP contains your generated client, a manifest of approved GET endpoints, an authenticated FastAPI wrapper, a live read-only Calendly self-test, paginated collection routes, offline pagination tests, Dockerfile, Render Blueprint, requirements and an environment-variable template.</p>
          <p className="note">For Calendly, the package supports collection pagination and can test a real read-only connection after you configure a token with the required scopes. ZIP creation does not automatically deploy the connector to Calendly or another SaaS provider. Review generated code and permissions before deploying.</p>
          <h4>Required deployment secrets</h4>
          <ul>
            <li><code>SAAS_ACCESS_TOKEN</code> — a dedicated, least-privilege token from the SaaS provider.</li>
            <li><code>INTEGRATION_API_KEY</code> — a strong secret used to protect the generated proxy.</li>
          </ul>
          <button disabled={busy || !sandbox?.passed} onClick={downloadPackage}>Download deployable ZIP</button>
          {packageReady && <p className="success">Deployment package created. Review its README and configure secrets in Render before deploying.</p>}
          <button className="light" onClick={() => setStep(2)}>Back to tests</button>
          <button className="light" onClick={reset}>Start another integration</button>
        </section>}

        <footer>CloudEagle AI Integration Builder · Educational prototype · Review generated code before deployment</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
