
import { useCallback, useEffect, useState } from "react";
import {
  Activity, Brain, ShieldCheck, Database, Siren, RefreshCw,
  LayoutDashboard, AlertTriangle, CheckCircle2, Clock3,
  Play, RotateCcw, Search, Server, Zap, ChevronRight,
  CircleDot, X, ClipboardCheck
} from "lucide-react";

import {
  list, investigate, evaluate, resolve, reflect, trigger, reset
} from "./api";

const blank = {
  incident_id: `INC-${Date.now()}`,
  service: "payments-api",
  symptoms: "HTTP 503 errors and slow API responses",
  severity: "critical",
  root_cause_hint: "Unknown",
  database_cpu: 95,
  database_pool_usage: 98
};

const errorMessage = (e) =>
  e.response?.data?.detail || e.message || "Something went wrong";

function Metric({ icon: Icon, label, value, detail, tone = "blue" }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={19} /></div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function Status({ value }) {
  const status = (value || "unknown").toLowerCase();
  return <span className={`status status-${status.replaceAll("_", "-")}`}>
    <i />{status.replaceAll("_", " ")}
  </span>;
}

export default function App() {
  const [form, setForm] = useState(blank);
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState("Restart the payments-api service");
  const [guardian, setGuardian] = useState(null);
  const [insight, setInsight] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [showResolve, setShowResolve] = useState(false);
  const [resolution, setResolution] = useState({
    root_cause: "",
    failed_actions: "",
    successful_actions: "",
    architecture: "",
    verified: false
  });

  const refresh = useCallback(async () => {
    try {
      const response = await list();
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.incidents || [];
      setRows(data);
      setLastUpdated(new Date());
    } catch (e) {
      setNote(`Backend connection issue: ${errorMessage(e)}`);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [refresh]);

  const updateForm = (key, value) =>
    setForm((old) => ({ ...old, [key]: value }));

  const runInvestigation = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNote("");
    setGuardian(null);
    setResult(null);
    try {
      const response = await investigate(form);
      setResult(response.data);
      setSelected(response.data.incident || form);
      setNote("AI investigation completed successfully.");
      setActiveTab("incidents");
      await refresh();
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const reviewAction = async () => {
    if (!result?.incident?.incident_id) return;
    setBusy(true);
    setNote("");
    try {
      const response = await evaluate(result.incident.incident_id, action);
      setGuardian(response.data);
      setNote("Guardian assessment completed. Review the risks before taking action.");
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const finishIncident = async (e) => {
    e.preventDefault();
    if (!result?.incident?.incident_id) return;

    if (!resolution.root_cause.trim() || !resolution.successful_actions.trim()) {
      setNote("Enter the root cause and successful resolution before submitting.");
      return;
    }

    setBusy(true);
    setNote("");
    try {
      const payload = {
        root_cause: resolution.root_cause,
        failed_actions: resolution.failed_actions
          .split("\n").map((x) => x.trim()).filter(Boolean),
        successful_actions: resolution.successful_actions
          .split("\n").map((x) => x.trim()).filter(Boolean),
        architecture: resolution.architecture,
        verified: resolution.verified
      };

      const response = await resolve(result.incident.incident_id, payload);
      setNote(
        response.data.memory_retained
          ? "Resolution saved and learning retained in Hindsight."
          : "Resolution submitted. Memory retention is not confirmed."
      );
      setShowResolve(false);
      await refresh();
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const runReflection = async () => {
    setBusy(true);
    setNote("");
    try {
      const response = await reflect();
      setInsight(response.data.reflection || JSON.stringify(response.data, null, 2));
      setActiveTab("memory");
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const triggerAlert = async () => {
    setBusy(true);
    try {
      await trigger();
      setNote("Demo metric triggered. Wait for Prometheus and Alertmanager to send the alert.");
      setTimeout(refresh, 3000);
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resetMetric = async () => {
    setBusy(true);
    try {
      await reset();
      setNote("Demo metric reset.");
      await refresh();
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const unresolved = rows.filter((x) => x.status !== "resolved").length;
  const critical = rows.filter((x) => x.severity === "critical" && x.status !== "resolved").length;

  const openIncident = (incident) => {
    setSelected(incident);
    setResult({
      incident,
      analysis: incident.investigation || incident.analysis || {},
      memories: incident.memories || []
    });
    setGuardian(null);
    setActiveTab("incidents");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Brain size={23} /></div>
          <div><b>HINDSIGHT</b><span>ON-CALL PLATFORM</span></div>
        </div>

        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}>
          <LayoutDashboard size={18} /> Overview
        </button>
        <button className={`nav-item ${activeTab === "incidents" ? "active" : ""}`}
          onClick={() => setActiveTab("incidents")}>
          <Siren size={18} /> Incidents
          <span className="nav-count">{unresolved}</span>
        </button>
        <button className={`nav-item ${activeTab === "guardian" ? "active" : ""}`}
          onClick={() => setActiveTab("guardian")}>
          <ShieldCheck size={18} /> Decision Guardian
        </button>
        <button className={`nav-item ${activeTab === "memory" ? "active" : ""}`}
          onClick={() => setActiveTab("memory")}>
          <Database size={18} /> Memory & Learning
        </button>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className="connection-dot" />
            <div><b>API workspace</b><small>localhost:8000</small></div>
          </div>
          <p>AI-assisted SRE decision support. Human approval required.</p>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">WORKSPACE <ChevronRight size={13} /> INCIDENT OPERATIONS</div>
          <div className="top-actions">
            <span className="live-indicator"><i /> Dashboard active</span>
            <button className="icon-button" onClick={refresh} title="Refresh incidents">
              <RefreshCw size={17} />
            </button>
            <div className="avatar">SR</div>
          </div>
        </header>

        <div className="page-heading">
          <div>
            <div className="eyebrow">SITE RELIABILITY ENGINEERING</div>
            <h1>{activeTab === "overview" ? "Incident Command Center" :
              activeTab === "incidents" ? "Incident Management" :
              activeTab === "guardian" ? "Decision Guardian" : "Memory & Learning"}</h1>
            <p>Monitor incidents, investigate failures and learn from verified outcomes.</p>
          </div>
          <div className="updated">
            <Clock3 size={14} />
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for data"}
          </div>
        </div>

        {note && (
          <div className="notice">
            <CircleDot size={16} />
            <span>{note}</span>
            <button onClick={() => setNote("")}><X size={15} /></button>
          </div>
        )}

        <section className="metrics-grid">
          <Metric icon={Activity} label="Total incidents" value={rows.length}
            detail="Recorded by backend" tone="blue" />
          <Metric icon={AlertTriangle} label="Unresolved incidents" value={unresolved}
            detail="Awaiting resolution" tone="orange" />
          <Metric icon={Siren} label="Critical incidents" value={critical}
            detail="Critical and unresolved" tone="red" />
          <Metric icon={Brain} label="Knowledge engine" value="Hindsight"
            detail="Incident memory system" tone="purple" />
        </section>

        {activeTab === "overview" && (
          <>
            <div className="section-heading">
              <div><h2>Operations overview</h2><p>Your incident response workspace at a glance.</p></div>
              <button className="button button-outline" onClick={refresh}><RefreshCw size={15} /> Refresh</button>
            </div>

            <div className="overview-grid">
              <section className="panel monitor-panel">
                <div className="panel-heading">
                  <div><span className="panel-kicker">MONITORING</span><h3>Prometheus demo controls</h3></div>
                  <div className="icon-tile"><Activity size={19} /></div>
                </div>
                <p className="muted">Generate a simulated payment API error spike to test your monitoring pipeline.</p>
                <div className="monitor-status"><span className="connection-dot" /> Demo monitoring controls available</div>
                <div className="button-row">
                  <button className="button button-primary" onClick={triggerAlert} disabled={busy}>
                    <Play size={15} /> Trigger demo alert
                  </button>
                  <button className="button button-outline" onClick={resetMetric} disabled={busy}>
                    <RotateCcw size={15} /> Reset metric
                  </button>
                </div>
                <div className="pipeline">
                  <span>Prometheus</span><ChevronRight size={14}/>
                  <span>Alertmanager</span><ChevronRight size={14}/>
                  <span>FastAPI</span>
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div><span className="panel-kicker">AI RESPONSE</span><h3>Agent workflow</h3></div>
                  <div className="icon-tile purple"><Brain size={19} /></div>
                </div>
                <div className="workflow-list">
                  <div><span className="workflow-number">01</span><div><b>Investigator</b><small>Finds probable causes and historical matches.</small></div><CheckCircle2 size={17}/></div>
                  <div><span className="workflow-number">02</span><div><b>Decision Guardian</b><small>Evaluates risks and recommended actions.</small></div><ShieldCheck size={17}/></div>
                  <div><span className="workflow-number">03</span><div><b>Learning Agent</b><small>Stores verified incident outcomes.</small></div><Database size={17}/></div>
                </div>
              </section>
            </div>

            <div className="section-heading">
              <div><h2>Recent incidents</h2><p>Latest incidents received by the backend.</p></div>
              <button className="text-button" onClick={() => setActiveTab("incidents")}>View all incidents <ChevronRight size={15}/></button>
            </div>
            <IncidentTable rows={rows} onSelect={openIncident}/>
          </>
        )}

        {activeTab === "incidents" && (
          <>
            <div className="section-heading">
              <div><h2>Investigate an incident</h2><p>Submit incident details to the AI Investigator.</p></div>
            </div>
            <div className="investigation-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div><span className="panel-kicker">NEW EVENT</span><h3>Incident details</h3></div>
                  <div className="icon-tile"><Siren size={19}/></div>
                </div>
                <form onSubmit={runInvestigation} className="form-grid">
                  <label>Incident ID<input value={form.incident_id} onChange={e=>updateForm("incident_id",e.target.value)} required/></label>
                  <label>Service name<input value={form.service} onChange={e=>updateForm("service",e.target.value)} required/></label>
                  <label className="full">Symptoms<textarea value={form.symptoms} onChange={e=>updateForm("symptoms",e.target.value)} required rows={3}/></label>
                  <label>Severity<select value={form.severity} onChange={e=>updateForm("severity",e.target.value)}><option>critical</option><option>high</option><option>medium</option><option>low</option></select></label>
                  <label>Root cause hint<input value={form.root_cause_hint} onChange={e=>updateForm("root_cause_hint",e.target.value)}/></label>
                  <label>Database CPU (%)<input type="number" value={form.database_cpu} onChange={e=>updateForm("database_cpu",Number(e.target.value))}/></label>
                  <label>Pool usage (%)<input type="number" value={form.database_pool_usage} onChange={e=>updateForm("database_pool_usage",Number(e.target.value))}/></label>
                  <button className="button button-primary full" disabled={busy}><Zap size={16}/>{busy ? "Investigating..." : "Run AI investigation"}</button>
                </form>
              </section>

              <section className="panel result-panel">
                <div className="panel-heading">
                  <div><span className="panel-kicker">INVESTIGATOR OUTPUT</span><h3>AI investigation results</h3></div>
                  <div className="icon-tile purple"><Brain size={19}/></div>
                </div>
                {!result ? <div className="empty-state"><Search size={28}/><b>No investigation selected</b><span>Submit an incident or select one from the incident list.</span></div> : (
                  <>
                    <div className="selected-incident"><b>{result.incident?.incident_id}</b><Status value={result.incident?.status || "investigated"}/></div>
                    <h4>Probable causes</h4>
                    {(result.analysis?.probable_causes || []).map((x,i)=><div className="finding" key={i}><b>{x.cause}</b><p>{x.evidence}</p><small>Confidence: {x.confidence}</small></div>)}
                    <h4>Recommended next checks</h4>
                    <ul className="check-list">{(result.analysis?.next_checks || []).map((x,i)=><li key={i}>{x}</li>)}</ul>
                    <h4>Historical memories ({result.memories?.length || 0})</h4>
                    {(result.memories || []).map((m,i)=><div className="finding" key={i}>{m.text}</div>)}
                    <button className="button button-outline full" onClick={()=>setActiveTab("guardian")}><ShieldCheck size={16}/> Review with Decision Guardian</button>
                  </>
                )}
              </section>
            </div>
            <div className="section-heading"><div><h2>Incident history</h2><p>Select an incident to inspect its available investigation data.</p></div></div>
            <IncidentTable rows={rows} onSelect={openIncident}/>
          </>
        )}

        {activeTab === "guardian" && (
          <section className="panel guardian-panel">
            <div className="panel-heading">
              <div><span className="panel-kicker">SAFETY & GOVERNANCE</span><h3>Decision Guardian</h3></div>
              <div className="icon-tile green"><ShieldCheck size={20}/></div>
            </div>
            <p className="muted">Evaluate a proposed recovery action against current incident details and available historical evidence.</p>
            <div className="selected-incident">
              <span>Selected incident</span><b>{result?.incident?.incident_id || selected?.incident_id || "No incident selected"}</b>
            </div>
            <label className="standalone-label">Proposed action<input value={action} onChange={e=>setAction(e.target.value)} placeholder="Describe a proposed recovery action"/></label>
            <button className="button button-primary" onClick={reviewAction} disabled={!result?.incident?.incident_id || busy || !action.trim()}>
              <ShieldCheck size={16}/>{busy ? "Evaluating..." : "Evaluate action"}
            </button>
            {!result && <p className="muted">Run an investigation first, then evaluate its proposed action.</p>}
            {guardian && (
              <div className={`guardian-result risk-${(guardian.risk_level || "unknown").toLowerCase()}`}>
                <div className="risk-heading"><div><span className="panel-kicker">GUARDIAN ASSESSMENT</span><h3>{(guardian.risk_level || "unknown").toUpperCase()} RISK</h3></div><ShieldCheck size={25}/></div>
                <p>{guardian.recommendation}</p>
                <h4>Reasons and warnings</h4>
                {[...(guardian.rule_warnings || []), ...(guardian.reasons || [])].map((x,i)=><div className="risk-reason" key={i}><AlertTriangle size={15}/>{x}</div>)}
                <h4>Checks before action</h4>
                {(guardian.checks_before_action || []).map((x,i)=><div className="risk-reason" key={i}><ClipboardCheck size={15}/>{x}</div>)}
                <h4>Historical successes</h4>
                {(guardian.historical_successes || []).map((x,i)=><div className="risk-reason" key={i}>{x}</div>)}
                <h4>Historical failures</h4>
                {(guardian.historical_failures || []).map((x,i)=><div className="risk-reason" key={i}>{x}</div>)}
                <div className="approval-note"><ShieldCheck size={17}/> Human approval required. This agent does not execute the action.</div>
              </div>
            )}
          </section>
        )}

        {activeTab === "memory" && (
          <>
            <section className="panel">
              <div className="panel-heading">
                <div><span className="panel-kicker">CONTINUOUS LEARNING</span><h3>Hindsight memory reflection</h3></div>
                <div className="icon-tile purple"><Brain size={20}/></div>
              </div>
              <p className="muted">Ask Hindsight to identify recurring root causes, successful fixes and lessons from retained incidents.</p>
              <button className="button button-primary" onClick={runReflection} disabled={busy}><RefreshCw size={16}/>{busy ? "Reflecting..." : "Reflect on incidents"}</button>
              {insight && <pre className="reflection-output">{insight}</pre>}
            </section>
            <div className="section-heading"><div><h2>Stored incident history</h2><p>Incident records returned by the backend.</p></div></div>
            <IncidentTable rows={rows} onSelect={openIncident}/>
          </>
        )}

        <footer className="footer">
          <span><Brain size={15}/> Hindsight On-Call</span>
          <span>AI-assisted incident response · Human approval required</span>
        </footer>
      </main>

      {showResolve && (
        <div className="modal-backdrop">
          <form className="modal panel" onSubmit={finishIncident}>
            <div className="panel-heading">
              <div><span className="panel-kicker">POST-INCIDENT LEARNING</span><h3>Record resolution</h3></div>
              <button type="button" className="icon-button" onClick={()=>setShowResolve(false)}><X size={17}/></button>
            </div>
            <p className="muted">Enter the actual outcome. Only mark it verified if you have confirmed the service recovered.</p>
            <label>Confirmed root cause<textarea rows={2} required value={resolution.root_cause} onChange={e=>setResolution({...resolution,root_cause:e.target.value})}/></label>
            <label>Failed actions (one per line)<textarea rows={2} value={resolution.failed_actions} onChange={e=>setResolution({...resolution,failed_actions:e.target.value})}/></label>
            <label>Successful actions (one per line)<textarea rows={2} required value={resolution.successful_actions} onChange={e=>setResolution({...resolution,successful_actions:e.target.value})}/></label>
            <label>Architecture / environment<textarea rows={2} value={resolution.architecture} onChange={e=>setResolution({...resolution,architecture:e.target.value})}/></label>
            <label className="verify-check"><input type="checkbox" checked={resolution.verified} onChange={e=>setResolution({...resolution,verified:e.target.checked})}/> I have verified that the incident is resolved.</label>
            <div className="button-row">
              <button type="button" className="button button-outline" onClick={()=>setShowResolve(false)}>Cancel</button>
              <button className="button button-primary" disabled={busy}>{busy ? "Saving..." : "Submit resolution"}</button>
            </div>
          </form>
        </div>
      )}

      {result && activeTab === "incidents" && (
        <button className="floating-resolve" onClick={()=>setShowResolve(true)}>
          <CheckCircle2 size={16}/> Record resolution
        </button>
      )}
    </div>
  );
}

function IncidentTable({ rows, onSelect }) {
  if (!rows.length) return <div className="panel empty-table">No incidents have been recorded yet.</div>;
  return (
    <div className="panel table-wrap">
      <table>
        <thead><tr><th>INCIDENT</th><th>SERVICE</th><th>SEVERITY</th><th>STATUS</th><th>SYMPTOMS</th><th></th></tr></thead>
        <tbody>
          {rows.map((x,i)=>(
            <tr key={x.incident_id || i} onClick={()=>onSelect(x)}>
              <td><b>{x.incident_id || "Unknown"}</b></td>
              <td>{x.service || "—"}</td>
              <td><span className={`severity severity-${(x.severity || "unknown").toLowerCase()}`}>{x.severity || "unknown"}</span></td>
              <td><Status value={x.status}/></td>
              <td className="symptom-cell">{x.symptoms || "—"}</td>
              <td><ChevronRight size={16}/></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
