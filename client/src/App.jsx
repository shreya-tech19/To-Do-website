import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, CalendarDays, Check, CheckCheck, CircleHelp, ClipboardList, Clock3, Filter, LayoutDashboard, LogOut, Plus, Search, ShieldCheck, Sparkles, Target, Trash2, X } from "lucide-react";
import api, { getErrorMessage } from "./api";

const blank = { title: "", description: "", category: "Personal", priority: "Medium", dueDate: "" };
const dateLabel = value => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "No due date";

function Auth({ mode, onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setError("");
    if (mode === "register" && form.name.trim().length < 2) return setError("Please enter your name.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      localStorage.setItem("taskflow_token", data.token); onAuth(data.user); navigate("/");
    } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  }
  return <main className="auth-page"><section className="auth-card">
    <div className="brand-mark"><CheckCheck size={23}/></div><p className="eyebrow">MAKE SPACE FOR WHAT MATTERS</p>
    <h1>{mode === "login" ? "Welcome back." : "Build a better day."}</h1>
    <p className="muted">{mode === "login" ? "Sign in to pick up where you left off." : "Create your TaskFlow account and get organized."}</p>
    <form onSubmit={submit} className="auth-form">
      {mode === "register" && <label>Your name<input required maxLength="60" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Alex Morgan"/></label>}
      <label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label>
      <label>Password<input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></label>
      {error && <p className="error-msg">{error}</p>}
      <button className="primary-btn full" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={17}/></button>
    </form>
    <p className="auth-switch">{mode === "login" ? "New to TaskFlow?" : "Already have an account?"} <a href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create an account" : "Sign in"}</a></p>
    <div className="secure-note"><ShieldCheck size={15}/> Your tasks are private to your account.</div>
  </section></main>;
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState(task ? {...task, dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0,10) : ""} : blank);
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError("");
    if (!form.title.trim()) return setError("Give your task a title before saving.");
    if (form.dueDate && form.dueDate < new Date().toISOString().slice(0,10) && !task) return setError("Choose today or a future date.");
    setSaving(true);
    try { await onSave({...form, title: form.title.trim(), description: form.description.trim()}); onClose(); }
    catch (err) { setError(getErrorMessage(err)); } finally { setSaving(false); }
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="modal">
    <div className="modal-head"><div><p className="eyebrow">{task ? "KEEP IT UP TO DATE" : "A SMALL STEP FORWARD"}</p><h2>{task ? "Edit task" : "Create a task"}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></div>
    <form onSubmit={submit} className="task-form">
      <label>Task title *<input autoFocus maxLength="100" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="What needs to get done?"/></label>
      <label>Description <span className="optional">Optional</span><textarea maxLength="500" rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Add a few useful details..."/></label>
      <div className="form-grid"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Personal","College","Work","Health","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{["Low","Medium","High"].map(x=><option key={x}>{x}</option>)}</select></label></div>
      <label>Due date <span className="optional">Optional</span><input type="date" value={form.dueDate || ""} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label>
      {error && <p className="error-msg">{error}</p>}
      <div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button disabled={saving} className="primary-btn">{saving ? "Saving..." : task ? "Save changes" : "Add task"} <ArrowRight size={16}/></button></div>
    </form>
  </section></div>;
}

function Dashboard({ user, onLogout }) {
  const [tasks,setTasks] = useState([]); const [stats,setStats] = useState({total:0,pending:0,completed:0,overdue:0});
  const [search,setSearch] = useState(""); const [status,setStatus] = useState("all"); const [priority,setPriority] = useState("all");
  const [modal,setModal] = useState(null); const [error,setError] = useState(""); const [loading,setLoading] = useState(true);
  async function load() {
    setError(""); setLoading(true);
    try {
      const params = {};
      if (status !== "all") params.status = status;
      if (priority !== "all") params.priority = priority;
      if (search.trim()) params.search = search.trim();
      const [taskRes,statsRes] = await Promise.all([api.get("/tasks",{params}),api.get("/tasks/stats/summary")]);
      setTasks(taskRes.data.tasks); setStats(statsRes.data);
    } catch(err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  }
  useEffect(()=>{ load(); },[status,priority,search]);
  async function saveTask(data) {
    if (modal?._id) await api.put(`/tasks/${modal._id}`,data); else await api.post("/tasks",data);
    await load();
  }
  async function toggle(task) { try { await api.patch(`/tasks/${task._id}/complete`); await load(); } catch(e){setError(getErrorMessage(e));} }
  async function remove(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try { await api.delete(`/tasks/${task._id}`); await load(); } catch(e){setError(getErrorMessage(e));}
  }
  const today = new Date(); const hour = today.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayTasks = tasks.filter(t=>!t.completed);
  return <div className="app-shell">
    <aside className="sidebar"><a className="brand" href="/"><span className="brand-mark"><CheckCheck size={21}/></span><span>taskflow<small>PERSONAL WORKSPACE</small></span></a>
      <div className="side-label">WORKSPACE</div><a className="side-link active" href="/"><LayoutDashboard size={18}/> Overview</a>
      <div className="side-tip"><Sparkles size={18}/><strong>One thing at a time.</strong><p>Progress is built by finishing small tasks consistently.</p></div>
      <div className="sidebar-bottom"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div className="user-meta"><strong>{user.name}</strong><small>{user.email}</small></div><button className="icon-btn logout" title="Sign out" onClick={onLogout}><LogOut size={17}/></button></div>
    </aside>
    <main className="main-content"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Overview</div><div className="top-user"><span className="online-dot"/> Personal workspace</div></header>
      <section className="welcome-row"><div><p className="eyebrow">{today.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase()}</p><h1>{greeting}, {user.name.split(" ")[0]} <span className="wave">✦</span></h1><p className="muted">Let's make today count. Here's your focus at a glance.</p></div><button className="primary-btn" onClick={()=>setModal({})}><Plus size={18}/> New task</button></section>
      <section className="stats-grid">
        <Stat icon={<ClipboardList/>} label="Total tasks" value={stats.total} note="All your tasks"/>
        <Stat icon={<Clock3/>} label="To do" value={stats.pending} note="Still in progress"/>
        <Stat icon={<Check/>} label="Completed" value={stats.completed} note={stats.total ? `${Math.round(stats.completed/stats.total*100)}% completion rate` : "Ready when you are"}/>
        <Stat icon={<CalendarDays/>} label="Overdue" value={stats.overdue} note="Needs your attention" alert={stats.overdue>0}/>
      </section>
      <section className="tasks-section"><div className="section-heading"><div><p className="eyebrow">YOUR PERSONAL BOARD</p><h2>My tasks <span className="task-count">{stats.total}</span></h2></div><button className="text-btn" onClick={()=>{setStatus("all");setPriority("all");setSearch("");}}>Clear filters <X size={14}/></button></div>
        <div className="toolbar"><div className="search-wrap"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search your tasks..."/></div>
          <div className="filter-wrap"><Filter size={16}/><select aria-label="Filter status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All status</option><option value="pending">To do</option><option value="completed">Completed</option></select>
          <select aria-label="Filter priority" value={priority} onChange={e=>setPriority(e.target.value)}><option value="all">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select></div></div>
        {error && <div className="error-banner">{error} <button onClick={load}>Try again</button></div>}
        {loading ? <div className="empty-state"><div className="spinner"/><p>Loading your workspace...</p></div> : tasks.length === 0 ? <div className="empty-state"><div className="empty-icon"><Target size={26}/></div><h3>{search || status!=="all" || priority!=="all" ? "No matching tasks" : "Your board is a blank canvas."}</h3><p>{search || status!=="all" || priority!=="all" ? "Try changing your search or filters." : "Add your first task and turn your plans into progress."}</p>{!search && status==="all" && priority==="all" && <button className="primary-btn" onClick={()=>setModal({})}><Plus size={17}/> Create first task</button>}</div> :
        <div className="task-list">{tasks.map(task=><article className={`task-card ${task.completed?"is-complete":""}`} key={task._id}>
          <button className={`complete-check ${task.completed?"checked":""}`} onClick={()=>toggle(task)} aria-label={task.completed?"Mark as pending":"Mark as complete"}>{task.completed&&<Check size={14}/>}</button>
          <div className="task-main"><div className="task-title-row"><h3>{task.title}</h3><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></div>
            {task.description && <p className="task-description">{task.description}</p>}
            <div className="task-meta"><span className="category-pill">{task.category}</span><span className={task.dueDate && !task.completed && new Date(task.dueDate)<new Date(new Date().setHours(0,0,0,0))?"due overdue-text":"due"}><CalendarDays size={13}/>{dateLabel(task.dueDate)}</span></div>
          </div><div className="task-actions"><button className="icon-btn" title="Edit task" onClick={()=>setModal(task)}><Activity size={16}/></button><button className="icon-btn delete-btn" title="Delete task" onClick={()=>remove(task)}><Trash2 size={16}/></button></div>
        </article>)}</div>}
      </section>
      <footer className="footer-note"><ShieldCheck size={14}/> Your workspace is private and synced to your account.</footer>
    </main>
    {modal && <TaskModal task={modal._id?modal:null} onClose={()=>setModal(null)} onSave={saveTask}/>}
  </div>;
}
function Stat({icon,label,value,note,alert}) { return <article className={`stat-card ${alert?"stat-alert":""}`}><div className="stat-top"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span></div><div className="stat-value">{value}</div><p>{note}</p></article>; }

export default function App() {
  const [user,setUser] = useState(null); const [checking,setChecking] = useState(true);
  useEffect(()=>{ const token=localStorage.getItem("taskflow_token"); if(!token){setChecking(false);return;} api.get("/auth/me").then(r=>setUser(r.data.user)).catch(()=>localStorage.removeItem("taskflow_token")).finally(()=>setChecking(false)); },[]);
  function logout(){localStorage.removeItem("taskflow_token");setUser(null);}
  if(checking) return <div className="loading-screen"><div className="spinner"/></div>;
  return <Routes>
    <Route path="/login" element={user?<Navigate to="/"/>:<Auth mode="login" onAuth={setUser}/>}/>
    <Route path="/register" element={user?<Navigate to="/"/>:<Auth mode="register" onAuth={setUser}/>}/>
    <Route path="/" element={user?<Dashboard user={user} onLogout={logout}/>:<Navigate to="/login"/>}/>
    <Route path="*" element={<Navigate to="/"/>}/>
  </Routes>;
}