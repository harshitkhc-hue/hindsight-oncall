import {useEffect,useState} from "react";
import {Activity,Brain,ShieldCheck,Database,Siren,RefreshCw} from "lucide-react";
import {list,investigate,evaluate,resolve,reflect,trigger,reset} from "./api";

const blank={incident_id:"INC-DEMO-1001",service:"payments-api",symptoms:"HTTP 503 errors and slow API responses",severity:"critical",root_cause_hint:"Unknown",database_cpu:95,database_pool_usage:98};
export default function App(){
 const [form,setForm]=useState(blank),[rows,setRows]=useState([]),[result,setResult]=useState(null),[action,setAction]=useState("Increase database connection pool to 200"),[guardian,setGuardian]=useState(null),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[insight,setInsight]=useState("");
 async function refresh(){try{setRows((await list()).data)}catch{setNote("Start FastAPI at localhost:8000")}}
 useEffect(()=>{refresh()},[]);
 async function run(e){e.preventDefault();setBusy(true);setGuardian(null);try{const r=await investigate(form);setResult(r.data);setNote("Investigation completed");refresh()}catch(x){setNote(x.response?.data?.detail||x.message)}finally{setBusy(false)}}
 async function review(){if(!result)return;setBusy(true);try{setGuardian((await evaluate(result.incident.incident_id,action)).data)}catch(x){setNote(x.response?.data?.detail||x.message)}finally{setBusy(false)}}
 async function finish(){if(!result)return;setBusy(true);try{const r=await resolve(result.incident.incident_id,{root_cause:"Database connection leak (demo-confirmed)",failed_actions:["Blindly increase pool size"],successful_actions:["Fix connection lifecycle and verify active connections"],architecture:"Python API + PostgreSQL",verified:true});setNote(r.data.memory_retained?"Resolved and retained in Hindsight":"Saved; verification pending");refresh()}catch(x){setNote(x.response?.data?.detail||x.message)}finally{setBusy(false)}}
 async function doReflect(){setBusy(true);try{setInsight((await reflect()).data.reflection)}catch(x){setNote(x.response?.data?.detail||x.message)}finally{setBusy(false)}}
 return <div className="layout"><aside><div className="brand"><Brain/> <b>Hindsight<br/>On-Call</b></div><p className="selected"><Activity/> Incident Console</p><p><Database/> Memory & Learning</p><p><ShieldCheck/> Decision Guardian</p><small>AI-assisted SRE decision support. Human approval required.</small></aside>
 <main><header><div><small>SITE RELIABILITY ENGINEERING</small><h1>Incident Command Center</h1></div><span className="live">● API workspace</span></header>
 {note&&<div className="notice">{note}</div>}
 <section className="stats"><article><small>Stored incidents</small><strong>{rows.length}</strong></article><article><small>Unresolved</small><strong>{rows.filter(x=>x.status!=="resolved").length}</strong></article><article><small>Memory</small><strong>Hindsight</strong></article><article><small>Decision mode</small><strong>Advisory</strong></article></section>
 <div className="grid"><section className="panel"><small>NEW EVENT</small><h2>Investigate incident</h2><form onSubmit={run}>
 {["incident_id","service","symptoms","database_cpu","database_pool_usage"].map(k=><label key={k}>{k.replaceAll("_"," ")}<input value={form[k]} onChange={e=>setForm({...form,[k]:["database_cpu","database_pool_usage"].includes(k)?Number(e.target.value):e.target.value})}/></label>)}
 <button disabled={busy}>{busy?"Working...":"Run AI investigation"}</button></form><div className="actions"><button className="secondary" onClick={async()=>{await trigger();setNote("Demo metric raised; wait 15–30 seconds for Prometheus.")}}>Trigger Prometheus alert</button><button className="secondary" onClick={async()=>{await reset();setNote("Demo metric reset")}}>Reset</button></div></section>
 <section className="panel"><small>AGENT OUTPUT</small><h2>Investigation results</h2>{!result?<p className="muted">Submit an incident to see diagnosis and historical evidence.</p>:<>
 <h3>Probable causes</h3>{(result.analysis?.probable_causes||[]).map((x,i)=><article className="evidence" key={i}><b>{x.cause}</b><p>{x.evidence}</p><small>Confidence: {x.confidence}</small></article>)}
 <h3>Next checks</h3><ul>{(result.analysis?.next_checks||[]).map((x,i)=><li key={i}>{x}</li>)}</ul>
 <h3>Hindsight memories ({result.memories?.length||0})</h3>{(result.memories||[]).map((m,i)=><article className="evidence" key={i}>{m.text}</article>)}
 <button className="success" onClick={finish} disabled={busy}>Resolve & learn</button></>}</section></div>
 <section className="panel"><small>SIGNATURE FEATURE</small><h2><ShieldCheck size={19}/> Decision Guardian</h2><p className="muted">Evaluate an engineer's proposed action using telemetry and historical outcomes.</p><div className="actionline"><input value={action} onChange={e=>setAction(e.target.value)}/><button onClick={review} disabled={!result||busy}>Evaluate action</button></div>
 {guardian&&<div className={"risk "+guardian.risk_level}><b>Risk: {(guardian.risk_level||"unknown").toUpperCase()}</b><p>{guardian.recommendation}</p>{[...(guardian.rule_warnings||[]),...(guardian.reasons||[])].map((x,i)=><p key={i}>• {x}</p>)}<b>Human approval required: Yes</b></div>}</section>
 <section className="panel"><small>CONTINUOUS LEARNING</small><h2><RefreshCw size={18}/> Memory reflection & incident history</h2><button className="secondary" onClick={doReflect} disabled={busy}>Reflect on incidents</button>{insight&&<pre>{insight}</pre>}
 {rows.map(x=><div className="history" key={x.incident_id}><b>{x.incident_id}</b><span>{x.service} — {x.symptoms}</span><em>{x.status}</em></div>)}</section></main></div>
}
