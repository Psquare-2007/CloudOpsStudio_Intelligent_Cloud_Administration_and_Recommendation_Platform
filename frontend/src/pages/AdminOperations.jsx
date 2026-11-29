import React, { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/adminOperations.css";
import BackButton from "../components/BackButton";
import AWSOperations from "./AWSOperations";
import {
  AlertTriangle, Boxes, CheckCircle2, ChevronDown, Cloud, Container,
  Database, FileText, History, Layers, Loader2, Play, RefreshCw, RotateCcw,
  Search, Server, Settings, ShieldCheck, Square, Terminal, Trash2, X,
  XCircle, Zap, Activity, HardDrive,
} from "lucide-react";
import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:8080/api", timeout: 15000 });
const unwrap = (r) => r?.data?.success === true && "data" in r.data ? r.data.data : r?.data;
const nameOf = (x) => x?.name || x?.metadata?.name || x?.resource_id || x?.id || "Unknown";
const nsOf = (x) => x?.namespace || x?.metadata?.namespace || "default";
const idOf = (x) => x?.id || x?.container_id || x?.ID || x?.Id || "";
const statusOf = (x) => x?.status || x?.state || x?.phase || x?.metadata?.status || "Unknown";
const errOf = (e) => e?.response?.data?.error || e?.response?.data?.message || e?.message || "Operation failed.";
const listOf = (x, key) => Array.isArray(x) ? x : x?.[key] || x?.items || [];
const pretty = (x) => typeof x === "string" ? x : JSON.stringify(x, null, 2);

function StatusBadge({ value }) {
  const v = String(value || "unknown").toLowerCase();
  const cls = v.includes("running") || v.includes("ready") || v.includes("healthy") || v.includes("success") || v.includes("active")
    ? "admin-status-success" : v.includes("pending") || v.includes("progress") || v.includes("warning")
      ? "admin-status-warning" : v.includes("failed") || v.includes("error") || v.includes("crash") || v.includes("terminated")
        ? "admin-status-danger" : "admin-status-neutral";
  return <span className={`admin-status-badge ${cls}`}>{String(value || "Unknown")}</span>;
}
function ActionButton({ children, onClick, danger = false, loading = false }) {
  return <button type="button" className={`admin-action-button ${danger ? "admin-danger-button" : ""}`} onClick={onClick} disabled={loading}>
    {loading ? <Loader2 size={14} className="admin-spin" /> : children}
  </button>;
}
function LoadingState() { return <div className="admin-loading-state"><Loader2 size={20} className="admin-spin" /><span>Loading resources...</span></div>; }
function EmptyState({ message }) { return <div className="admin-empty-state"><Database size={24} /><span>{message}</span></div>; }
function Panel({ title, icon, children, description }) { return <section className="admin-panel"><div className="admin-panel-header"><div><h2>{icon}{title}</h2>{description && <p>{description}</p>}</div></div>{children}</section>; }

export default function AdminOperations() {
  const [activeTab, setActiveTab] = useState("kubernetes");
  const [loading, setLoading] = useState(false), [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState(""), [success, setSuccess] = useState("");
  const [history, setHistory] = useState([]), [searchText, setSearchText] = useState("");
  const [namespace, setNamespace] = useState("default"), [namespaces] = useState(["default"]);
  const [nodes, setNodes] = useState([]), [podItems, setPodItems] = useState([]), [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]), [events, setEvents] = useState([]);
  const [containers, setContainers] = useState([]), [images, setImages] = useState([]);
  const [selectedDeployment, setSelectedDeployment] = useState(""), [replicas, setReplicas] = useState(1);
  const [selectedContainer, setSelectedContainer] = useState(null), [containerStats, setContainerStats] = useState(null);
  const [deploymentDetail, setDeploymentDetail] = useState(null), [nodeDetail, setNodeDetail] = useState(null);
  const [rolloutStatus, setRolloutStatus] = useState(null), [rolloutHistory, setRolloutHistory] = useState(null);
  const [rollbackRevision, setRollbackRevision] = useState("");
  const [pullImage, setPullImage] = useState("nginx:alpine"), [logs, setLogs] = useState("");
  const [deploymentForm, setDeploymentForm] = useState({ name: "", image: "", namespace: "default", replicas: 1, port: 8080 });

  const addHistory = useCallback((operation, status, message) => setHistory(h => [{ id: `${Date.now()}-${Math.random()}`, operation, status, message, timestamp: new Date().toLocaleString() }, ...h].slice(0, 30)), []);
  const run = useCallback(async (operation, callback) => {
    setError(""); setSuccess(""); setActionLoading(operation);
    try { const r = await callback(); const message = r?.message || `${operation} completed successfully.`; setSuccess(message); addHistory(operation, "Success", message); return r; }
    catch (e) { const message = errOf(e); setError(message); addHistory(operation, "Failed", message); return null; }
    finally { setActionLoading(""); }
  }, [addHistory]);

  const loadKubernetes = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [n, p, d] = await Promise.all([api.get("/kubernetes/nodes"), api.get("/kubernetes/pods", { params: { namespace } }), api.get("/kubernetes/deployments", { params: { namespace } })]);
      const ni = listOf(unwrap(n)); const pi = listOf(unwrap(p)); const di = listOf(unwrap(d));
      setNodes(ni); setPodItems(pi); setDeployments(di); if (!selectedDeployment && di[0]) setSelectedDeployment(nameOf(di[0]));
    } catch (e) { setError(errOf(e)); } finally { setLoading(false); }
  }, [namespace, selectedDeployment]);
  const loadDocker = useCallback(async () => {
    setLoading(true); setError("");
    try { const [c, i] = await Promise.all([api.get("/docker/containers"), api.get("/docker/images")]); setContainers(listOf(unwrap(c), "containers")); setImages(listOf(unwrap(i), "images")); }
    catch (e) { setError(errOf(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { if (activeTab === "kubernetes") loadKubernetes(); if (activeTab === "docker") loadDocker(); }, [activeTab, loadKubernetes, loadDocker]);

  const kGet = async (label, path, params = {}) => run(label, async () => { const r = await api.get(path, { params }); return unwrap(r); });
  const scale = () => !selectedDeployment ? setError("Select a deployment first.") : run(`Scale deployment ${selectedDeployment}`, async () => { const r = await api.post("/kubernetes/deployments/scale", { namespace, deployment: selectedDeployment, replicas: Number(replicas) }); await loadKubernetes(); return unwrap(r); });
  const restart = () => !selectedDeployment ? setError("Select a deployment first.") : run(`Restart deployment ${selectedDeployment}`, async () => { if (!window.confirm(`Restart deployment "${selectedDeployment}"?`)) return { message: "Restart cancelled." }; const r = await api.post("/kubernetes/deployments/restart", { namespace, deployment: selectedDeployment }); await loadKubernetes(); return unwrap(r); });
  const rollback = () => !selectedDeployment ? setError("Select a deployment first.") : !rollbackRevision ? setError("Enter a revision first.") : run(`Rollback deployment ${selectedDeployment}`, async () => { const r = await api.post("/kubernetes/deployments/rollback", { namespace, deployment: selectedDeployment, revision: Number(rollbackRevision) }); await loadKubernetes(); return unwrap(r); });
  const deploymentInfo = () => selectedDeployment && kGet(`Get deployment ${selectedDeployment}`, `/kubernetes/deployments/${encodeURIComponent(selectedDeployment)}`, { namespace }).then(setDeploymentDetail);
  const rolloutInfo = () => selectedDeployment && kGet(`Get rollout status ${selectedDeployment}`, `/kubernetes/deployments/${encodeURIComponent(selectedDeployment)}/rollout/status`, { namespace }).then(setRolloutStatus);
  const rolloutHist = () => selectedDeployment && kGet(`Get rollout history ${selectedDeployment}`, `/kubernetes/deployments/${encodeURIComponent(selectedDeployment)}/rollout/history`, { namespace }).then(setRolloutHistory);
  const nodeInfo = (node) => kGet(`Get node ${nameOf(node)}`, `/kubernetes/nodes/${encodeURIComponent(nameOf(node))}`).then(setNodeDetail);
  const podLogs = (pod) => run(`Load logs for ${nameOf(pod)}`, async () => { const r = await api.get("/kubernetes/pods/logs", { params: { namespace, pod: nameOf(pod) } }); const d = unwrap(r); setLogs(d?.logs ?? d); return { message: `Logs loaded for ${nameOf(pod)}.` }; });
  const deletePod = (pod) => run(`Delete pod ${nameOf(pod)}`, async () => { if (!window.confirm(`Delete pod "${nameOf(pod)}"?`)) return { message: "Delete cancelled." }; const r = await api.delete("/kubernetes/pods", { params: { namespace, pod: nameOf(pod) } }); await loadKubernetes(); return unwrap(r); });
  const loadServices = () => kGet("Load Kubernetes services", "/kubernetes/services", { namespace }).then(d => setServices(listOf(d, "services")));
  const loadEvents = () => kGet("Load Kubernetes events", "/kubernetes/events", { namespace }).then(d => setEvents(listOf(d, "events")));

  const dockerAction = (action, c) => run(`${action} container ${nameOf(c)}`, async () => { const r = await api.post(`/docker/containers/${idOf(c) || nameOf(c)}/${action}`); await loadDocker(); return unwrap(r); });
  const inspect = (c) => run(`Inspect ${nameOf(c)}`, async () => { const r = await api.get(`/docker/containers/${idOf(c) || nameOf(c)}`); setSelectedContainer(unwrap(r)); return { message: `Inspection loaded for ${nameOf(c)}.` }; });
  const containerLogs = (c) => run(`Load logs for ${nameOf(c)}`, async () => { const r = await api.get(`/docker/containers/${idOf(c) || nameOf(c)}/logs`); const d = unwrap(r); setLogs(d?.logs ?? d); return { message: `Logs loaded for ${nameOf(c)}.` }; });
  const removeContainer = (c) => run(`Remove container ${nameOf(c)}`, async () => { if (!window.confirm(`Remove container "${nameOf(c)}"?`)) return { message: "Remove cancelled." }; const r = await api.delete(`/docker/containers/${idOf(c) || nameOf(c)}`); await loadDocker(); return unwrap(r); });
  const stats = (c) => run(`Load stats for ${nameOf(c)}`, async () => { const r = await api.get(`/docker/containers/${idOf(c) || nameOf(c)}/stats`); setContainerStats(unwrap(r)); return { message: `Stats loaded for ${nameOf(c)}.` }; });
  const pull = () => !pullImage.trim() ? setError("Docker image is required.") : run(`Pull image ${pullImage}`, async () => { const r = await api.post("/docker/images/pull", { image: pullImage.trim() }); await loadDocker(); return unwrap(r); });
  const deploy = () => run(`Deploy application ${deploymentForm.name}`, async () => { if (!deploymentForm.name.trim() || !deploymentForm.image.trim()) throw new Error("Application name and Docker image are required."); const r = await api.post("/kubernetes/deployments", { ...deploymentForm, replicas: Number(deploymentForm.replicas), port: Number(deploymentForm.port) }); return unwrap(r); });

  const pods = useMemo(() => podsFilter(podItems, searchText), [podItems, searchText]);
  function podsFilter(x, q) { const s = q.trim().toLowerCase(); return !s ? x : x.filter(v => nameOf(v).toLowerCase().includes(s)); }
  const filteredDeployments = useMemo(() => podsFilter(deployments, searchText), [deployments, searchText]);
  const filteredContainers = useMemo(() => podsFilter(containers, searchText), [containers, searchText]);

  const tabs = [["kubernetes", Boxes, "Kubernetes"], ["docker", Container, "Docker"], ["aws", Cloud, "AWS / EC2"], ["applications", Zap, "Applications"], ["alerts", AlertTriangle, "Alerts"], ["history", History, "History"]];
  return <div className="admin-operations-page">
    <BackButton />
    <div className="admin-page-header"><div><div className="admin-eyebrow"><ShieldCheck size={15} /> ADMIN CONTROL CENTER</div><h1>Admin Operations</h1><p>Manage Kubernetes workloads, Docker containers, deployments, and operational activity from one control panel.</p></div><button type="button" className="admin-refresh-button" onClick={() => activeTab === "docker" ? loadDocker() : activeTab === "kubernetes" ? loadKubernetes() : null}><RefreshCw size={16} /> Refresh</button></div>
    {error && <div className="admin-message admin-message-error"><XCircle size={17} /><span>{error}</span><button type="button" onClick={() => setError("")}><X size={15} /></button></div>}
    {success && <div className="admin-message admin-message-success"><CheckCircle2 size={17} /><span>{success}</span><button type="button" onClick={() => setSuccess("")}><X size={15} /></button></div>}
    <div className="admin-summary-grid">{[[Server,"Nodes",nodes.length],[Boxes,"Pods",pods.length],[Layers,"Deployments",deployments.length],[Container,"Containers",containers.length]].map(([I,t,n]) => <div className="admin-summary-card" key={t}><div className="admin-summary-icon admin-cyan"><I size={20}/></div><div><span>{t}</span><strong>{n}</strong></div></div>)}</div>
    <div className="admin-tabs">{tabs.map(([id,I,label]) => <button key={id} type="button" className={activeTab === id ? "admin-tab active" : "admin-tab"} onClick={() => { setActiveTab(id); setSearchText(""); setLogs(""); }}>{<I size={16}/>} {label}</button>)}</div>
    {(activeTab === "kubernetes" || activeTab === "docker") && <div className="admin-toolbar"><div className="admin-search-box"><Search size={16}/><input placeholder="Search resources..." value={searchText} onChange={e => setSearchText(e.target.value)}/></div>{activeTab === "kubernetes" && <label className="admin-select-wrapper"><span>Namespace</span><select value={namespace} onChange={e => { setNamespace(e.target.value); setSelectedDeployment(""); }}><option value="default">default</option>{namespaces.filter(n => n !== "default").map(n => <option key={n}>{n}</option>)}</select><ChevronDown size={15}/></label>}</div>}

    {activeTab === "kubernetes" && <div className="admin-section-stack">
      <Panel title="Kubernetes Nodes" icon={<Server size={18}/>} description="Current nodes available in the cluster.">{loading ? <LoadingState/> : <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Node</th><th>Status</th><th>Role</th><th>Actions</th></tr></thead><tbody>{nodes.map((n,i)=><tr key={n?.uid||nameOf(n)||i}><td>{nameOf(n)}</td><td><StatusBadge value={statusOf(n)}/></td><td>{n?.role||n?.roles||"Worker"}</td><td><ActionButton onClick={()=>nodeInfo(n)}><Search size={13}/> Details</ActionButton></td></tr>)}</tbody></table></div>}</Panel>
      <Panel title="Deployment Controls" icon={<Layers size={18}/>} description="Scale, restart, inspect rollout state, and rollback a Kubernetes deployment."><div className="admin-control-grid"><label className="admin-field"><span>Deployment</span><select value={selectedDeployment} onChange={e=>setSelectedDeployment(e.target.value)}><option value="">Select deployment</option>{deployments.map(d=><option key={nameOf(d)} value={nameOf(d)}>{nameOf(d)}</option>)}</select></label><label className="admin-field"><span>Replicas</span><input type="number" min="0" max="100" value={replicas} onChange={e=>setReplicas(e.target.value)}/></label><label className="admin-field"><span>Rollback revision</span><input type="number" min="1" value={rollbackRevision} onChange={e=>setRollbackRevision(e.target.value)} placeholder="2"/></label><div className="admin-control-actions"><ActionButton loading={actionLoading.startsWith("Scale deployment")} onClick={scale}><Settings size={14}/> Scale</ActionButton><ActionButton loading={actionLoading.startsWith("Restart deployment")} onClick={restart}><RotateCcw size={14}/> Restart</ActionButton><ActionButton onClick={deploymentInfo}><Search size={14}/> Details</ActionButton><ActionButton onClick={rolloutInfo}><Activity size={14}/> Rollout</ActionButton><ActionButton onClick={rolloutHist}><History size={14}/> History</ActionButton><ActionButton danger onClick={rollback}><RotateCcw size={14}/> Rollback</ActionButton></div></div></Panel>
      {deploymentDetail && <Panel title="Deployment Detail" icon={<Layers size={18}/>}><pre className="admin-code-view">{pretty(deploymentDetail)}</pre></Panel>}
      {rolloutStatus && <Panel title="Rollout Status" icon={<Activity size={18}/>}><pre className="admin-code-view">{pretty(rolloutStatus)}</pre></Panel>}
      {rolloutHistory && <Panel title="Rollout History" icon={<History size={18}/>}><pre className="admin-code-view">{pretty(rolloutHistory)}</pre></Panel>}
      {nodeDetail && <Panel title="Node Detail" icon={<Server size={18}/>}><pre className="admin-code-view">{pretty(nodeDetail)}</pre></Panel>}
      <Panel title="Kubernetes Pods" icon={<Boxes size={18}/>} description="View logs or delete pods.">{loading ? <LoadingState/> : pods.length === 0 ? <EmptyState message="No pods found."/> : <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Pod</th><th>Namespace</th><th>Status</th><th>Node</th><th>Actions</th></tr></thead><tbody>{pods.map((p,i)=><tr key={p?.uid||nameOf(p)||i}><td>{nameOf(p)}</td><td>{nsOf(p)}</td><td><StatusBadge value={statusOf(p)}/></td><td>{p?.node||p?.node_name||p?.spec?.nodeName||"N/A"}</td><td><div className="admin-row-actions"><ActionButton onClick={()=>podLogs(p)}><FileText size={13}/> Logs</ActionButton><ActionButton danger onClick={()=>deletePod(p)}><Trash2 size={13}/> Delete</ActionButton></div></td></tr>)}</tbody></table></div>}</Panel>
      <Panel title="Deployments" icon={<Layers size={18}/>}><div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Name</th><th>Namespace</th><th>Replicas</th><th>Ready</th><th>Available</th></tr></thead><tbody>{filteredDeployments.map((d,i)=><tr key={nameOf(d)||i}><td>{nameOf(d)}</td><td>{nsOf(d)}</td><td>{d?.replicas??d?.spec?.replicas??0}</td><td>{d?.ready_replicas??d?.readyReplicas??d?.status?.readyReplicas??0}</td><td>{d?.available_replicas??d?.availableReplicas??d?.status?.availableReplicas??0}</td></tr>)}</tbody></table></div></Panel>
      <div className="admin-control-actions"><ActionButton onClick={loadServices}><HardDrive size={14}/> Services</ActionButton><ActionButton onClick={loadEvents}><Activity size={14}/> Events</ActionButton></div>
      {(services.length > 0 || events.length > 0) && <Panel title="Cluster Services / Events" icon={<Activity size={18}/>}><pre className="admin-code-view">{pretty({ services, events })}</pre></Panel>}
    </div>}

    {activeTab === "docker" && <div className="admin-section-stack">
      <Panel title="Docker Containers" icon={<Container size={18}/>} description="Manage the Docker container lifecycle.">{loading ? <LoadingState/> : filteredContainers.length===0 ? <EmptyState message="No Docker containers found."/> : <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Container</th><th>Image</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredContainers.map((c,i)=><tr key={idOf(c)||nameOf(c)||i}><td>{nameOf(c)}</td><td>{c?.image||c?.Image||"N/A"}</td><td><StatusBadge value={statusOf(c)}/></td><td><div className="admin-row-actions"><ActionButton onClick={()=>dockerAction("start",c)}><Play size={13}/> Start</ActionButton><ActionButton onClick={()=>dockerAction("stop",c)}><Square size={13}/> Stop</ActionButton><ActionButton onClick={()=>dockerAction("restart",c)}><RotateCcw size={13}/> Restart</ActionButton><ActionButton onClick={()=>inspect(c)}><Search size={13}/> Inspect</ActionButton><ActionButton onClick={()=>stats(c)}><Activity size={13}/> Stats</ActionButton><ActionButton onClick={()=>containerLogs(c)}><Terminal size={13}/> Logs</ActionButton><ActionButton danger onClick={()=>removeContainer(c)}><Trash2 size={13}/> Delete</ActionButton></div></td></tr>)}</tbody></table></div>}</Panel>
      <Panel title="Docker Images" icon={<HardDrive size={18}/>} description="List local images or pull a new image."><div className="admin-form-grid"><label className="admin-field"><span>Image</span><input value={pullImage} onChange={e=>setPullImage(e.target.value)} placeholder="nginx:alpine"/></label><div className="admin-form-actions"><ActionButton onClick={pull}><Play size={14}/> Pull Image</ActionButton><ActionButton onClick={loadDocker}><RefreshCw size={14}/> Refresh Images</ActionButton></div></div><div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Repository</th><th>Tag</th><th>Image ID</th><th>Size</th></tr></thead><tbody>{images.map((i,n)=><tr key={i?.id||i?.ID||n}><td>{i?.repository||i?.Repository||i?.repo||"N/A"}</td><td>{i?.tag||i?.Tag||"N/A"}</td><td>{i?.id||i?.ID||"N/A"}</td><td>{i?.size||i?.Size||"N/A"}</td></tr>)}</tbody></table></div></Panel>
      {selectedContainer && <Panel title="Container Inspection" icon={<Search size={18}/>}><pre className="admin-code-view">{pretty(selectedContainer)}</pre></Panel>}
      {containerStats && <Panel title="Container Stats" icon={<Activity size={18}/>}><pre className="admin-code-view">{pretty(containerStats)}</pre></Panel>}
    </div>}

    {activeTab === "aws" && <AWSOperations/>}
    {activeTab === "applications" && <Panel title="Deploy Application" icon={<Zap size={18}/>} description="Deploy a Docker image as a Kubernetes workload."><div className="admin-form-grid">{[["name","Application name","cloudops-app"],["image","Docker image","nginx:latest"],["namespace","Namespace","default"]].map(([k,l,p])=><label className="admin-field" key={k}><span>{l}</span><input value={deploymentForm[k]} placeholder={p} onChange={e=>setDeploymentForm({...deploymentForm,[k]:e.target.value})}/></label>)}<label className="admin-field"><span>Replicas</span><input type="number" min="1" value={deploymentForm.replicas} onChange={e=>setDeploymentForm({...deploymentForm,replicas:e.target.value})}/></label><label className="admin-field"><span>Container port</span><input type="number" min="1" value={deploymentForm.port} onChange={e=>setDeploymentForm({...deploymentForm,port:e.target.value})}/></label></div><div className="admin-form-actions"><ActionButton onClick={deploy}><Play size={14}/> Deploy Application</ActionButton></div></Panel>}
    {activeTab === "alerts" && <Panel title="Alerts and Events" icon={<AlertTriangle size={18}/>} description="Review Kubernetes events from the active namespace."><ActionButton onClick={loadEvents}><RefreshCw size={14}/> Load Events</ActionButton>{events.length > 0 && <pre className="admin-code-view">{pretty(events)}</pre>}</Panel>}
    {activeTab === "history" && <Panel title="Operation History" icon={<History size={18}/>} description="Recent actions performed from this page."><button type="button" className="admin-clear-button" onClick={()=>setHistory([])}>Clear history</button>{history.length===0?<EmptyState message="No operations have been performed yet."/>:history.map(h=><div className="admin-history-item" key={h.id}><div className="admin-history-icon">{h.status==="Success"?<CheckCircle2 size={17}/>:<XCircle size={17}/>}</div><div className="admin-history-content"><strong>{h.operation}</strong><p>{h.message}</p><span>{h.timestamp}</span></div><StatusBadge value={h.status}/></div>)}</Panel>}
    {logs && <Panel title="Logs" icon={<Terminal size={18}/>}><button type="button" className="admin-icon-button" onClick={()=>setLogs("")}><X size={16}/></button><pre className="admin-code-view">{logs}</pre></Panel>}
  </div>;
}
