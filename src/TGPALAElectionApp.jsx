import { useState, useMemo } from "react";
import {
  Landmark, Vote, Users, UserCheck, FileText, FileCheck2, BarChart3,
  Megaphone, ClipboardList, ChevronRight, Check, X, Clock, Award,
  ShieldCheck, Search, Plus, ArrowRight, Building2, MapPin, Home,
  Layers, RefreshCcw, BadgeCheck, ListChecks, Send, CalendarDays,
  GraduationCap, Eye, ChevronDown
} from "lucide-react";

/* ============================== MOCK DATA ============================== */

const DISTRICTS = ["Hyderabad","Rangareddy","Medchal-Malkajgiri","Warangal","Karimnagar","Nizamabad","Khammam","Nalgonda","Adilabad","Mahbubnagar"];
const CADRES = ["Principal","HOD","Senior Lecturer","Lecturer","Librarian","Physical Director"];
const FIRST = ["Ramesh","Suresh","Lakshmi","Padma","Anitha","Srinivas","Kavitha","Naveen","Priya","Mahesh","Sunitha","Ravi","Swathi","Kiran","Vijaya","Prasad","Divya","Ashok","Sandhya","Nagesh","Bhavani","Rajesh","Madhavi","Srikanth"];
const LAST = ["Reddy","Rao","Naik","Goud","Sharma","Kumar","Chary","Varma","Prasad","Yadav"];

function buildColleges() {
  const list = [];
  for (let i = 1; i <= 59; i++) {
    const d = DISTRICTS[i % DISTRICTS.length];
    list.push({ id: `GC${i}`, name: `Government Polytechnic College, ${d} (Unit ${i})`, type: "Government", district: d });
  }
  for (let i = 1; i <= 56; i++) {
    const d = DISTRICTS[(i + 3) % DISTRICTS.length];
    list.push({ id: `PC${i}`, name: `${d} Private Polytechnic College (Unit ${i})`, type: "Private", district: d });
  }
  return list;
}

function buildMembers(colleges) {
  const list = [];
  const n = 48;
  for (let i = 1; i <= n; i++) {
    const college = colleges[i % colleges.length];
    const cadre = CADRES[i % CADRES.length];
    const first = FIRST[i % FIRST.length];
    const last = LAST[i % LAST.length];
    list.push({
      id: `M${1000 + i}`,
      name: `${first} ${last}`,
      cadre,
      collegeId: college.id,
      collegeName: college.name,
      district: college.district,
      collegeType: college.type,
      email: `${first}.${last}${i}@tgpala.org`.toLowerCase(),
      phone: `9${(100000000 + i * 3701).toString().slice(0, 9)}`,
      status: i <= 44 ? "approved" : "pending",
      joinedYear: 2008 + (i % 15),
    });
  }
  return list;
}

const INITIAL_POSTS = [
  { id: "P1", name: "President", level: "State", seats: 1, eligibleCadres: ["Principal", "HOD"], minYears: 8, district: null, rule: "Principal / HOD cadre, minimum 8 years of TGPALA membership" },
  { id: "P2", name: "Vice-President", level: "State", seats: 1, eligibleCadres: ["Principal", "HOD", "Senior Lecturer"], minYears: 6, district: null, rule: "Principal / HOD / Senior Lecturer, minimum 6 years" },
  { id: "P3", name: "General Secretary", level: "State", seats: 1, eligibleCadres: ["Senior Lecturer", "Lecturer"], minYears: 5, district: null, rule: "Any teaching cadre, minimum 5 years" },
  { id: "P4", name: "Treasurer", level: "State", seats: 1, eligibleCadres: ["Senior Lecturer", "Lecturer", "Librarian"], minYears: 5, district: null, rule: "Any cadre, minimum 5 years" },
  { id: "P5", name: "District Secretary — Hyderabad", level: "District", seats: 1, eligibleCadres: CADRES, minYears: 3, district: "Hyderabad", rule: "Member of a Hyderabad-district college, minimum 3 years" },
  { id: "P6", name: "District Secretary — Warangal", level: "District", seats: 1, eligibleCadres: CADRES, minYears: 3, district: "Warangal", rule: "Member of a Warangal-district college, minimum 3 years" },
];

function seedNominations(members, posts) {
  const noms = [];
  let nid = 1;
  posts.forEach((post) => {
    const eligible = members.filter(
      (m) => m.status === "approved" && post.eligibleCadres.includes(m.cadre) &&
      (post.level === "State" || m.district === post.district)
    );
    const chosen = eligible.slice(0, 3);
    chosen.forEach((m, idx) => {
      const makePending = post.id === "P3" && idx === chosen.length - 1;
      noms.push({
        id: `N${nid++}`,
        memberId: m.id,
        postId: post.id,
        appliedOn: "20 Jun 2026",
        status: makePending ? "pending" : "approved",
        remarks: "",
      });
    });
  });
  return noms;
}

const STAGES = ["Draft", "Notified", "Registration Open", "Nomination Open", "Scrutiny", "Ballot Ready", "Voting Open", "Voting Closed", "Result Declared"];

const ELECTION_DATES = [
  { stage: "Notified", date: "15 Jun 2026" },
  { stage: "Registration closes", date: "29 Jun 2026" },
  { stage: "Nomination window", date: "30 Jun – 06 Jul 2026" },
  { stage: "Scrutiny", date: "07–08 Jul 2026" },
  { stage: "Voting window", date: "13–15 Jul 2026" },
  { stage: "Counting & Result", date: "16 Jul 2026" },
];

/* ============================== HELPERS ============================== */

function yearsOfService(joinedYear) { return 2026 - joinedYear; }

function isEligible(member, post) {
  if (!member) return false;
  if (member.status !== "approved") return false;
  if (!post.eligibleCadres.includes(member.cadre)) return false;
  if (post.level === "District" && member.district !== post.district) return false;
  if (yearsOfService(member.joinedYear) < post.minYears) return false;
  return true;
}

/* ============================== UI PRIMITIVES ============================== */

function Seal({ label = "TGPALA", sub = "VERIFIED", size = 74 }) {
  return (
    <div className="seal-mark" style={{ width: size, height: size }}>
      <div className="seal-ring">
        <span className="seal-label">{label}</span>
        <BadgeCheck size={size * 0.32} strokeWidth={1.6} />
        <span className="seal-sub">{sub}</span>
      </div>
    </div>
  );
}

function StageStrip({ current }) {
  const idx = STAGES.indexOf(current);
  return (
    <div className="flex items-center flex-wrap gap-y-3">
      {STAGES.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className={`stage-pill ${i < idx ? "stage-done" : i === idx ? "stage-now" : "stage-todo"}`}>
            <span className="stage-num">{String(i + 1).padStart(2, "0")}</span>
            <span>{s}</span>
          </div>
          {i < STAGES.length - 1 && <div className={`stage-link ${i < idx ? "stage-link-done" : ""}`} />}
        </div>
      ))}
    </div>
  );
}

function Card({ children, className = "", paper = true }) {
  return <div className={`${paper ? "surface-paper" : "surface-ink"} rounded-lg p-6 ${className}`}>{children}</div>;
}

function Stat({ icon: Icon, label, value, tone = "navy" }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <Icon size={20} strokeWidth={1.8} />
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", icon: Icon, disabled, small }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`btn btn-${variant} ${small ? "btn-sm" : ""} ${disabled ? "btn-disabled" : ""}`}
    >
      {Icon && <Icon size={small ? 14 : 16} strokeWidth={2} />}
      {children}
    </button>
  );
}

function Badge({ children, tone = "navy" }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

function Eyebrow({ children }) {
  return <div className="eyebrow">{children}</div>;
}

function Empty({ text }) {
  return (
    <div className="empty-box">
      <Layers size={22} strokeWidth={1.5} />
      <p>{text}</p>
    </div>
  );
}

/* ============================== APP ============================== */

export default function TGPALAElectionApp() {
  const colleges = useMemo(buildColleges, []);
  const [members, setMembers] = useState(() => buildMembers(colleges));
  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [nominations, setNominations] = useState(() => seedNominations(buildMembers(colleges), INITIAL_POSTS));
  const [stageIdx, setStageIdx] = useState(6); // start at "Voting Open" so the demo is immediately interactive
  const [certifiedBallots, setCertifiedBallots] = useState(() => new Set(["P1", "P2", "P3", "P4", "P5", "P6"]));
  const [voteTally, setVoteTally] = useState({});
  const [voteLog, setVoteLog] = useState({});
  const [declared, setDeclared] = useState(new Set());
  const [toast, setToast] = useState(null);

  const [role, setRole] = useState("public");
  const [currentMemberId, setCurrentMemberId] = useState("M1001");
  const [view, setView] = useState("notice");

  const stage = STAGES[stageIdx];
  const currentMember = members.find((m) => m.id === currentMemberId) || null;

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function switchRole(r) {
    setRole(r);
    setView(r === "public" ? "notice" : r === "member" ? "home" : "overview");
  }

  /* ---- actions ---- */
  function approveMember(id, ok) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status: ok ? "approved" : "rejected" } : m)));
    flash(ok ? "Registration approved — credentials issued" : "Registration rejected");
  }

  function addPost(newPost) {
    setPosts((prev) => [...prev, newPost]);
    flash(`Post "${newPost.name}" created`);
  }

  function fileNomination(memberId, postId) {
    const post = posts.find((p) => p.id === postId);
    const member = members.find((m) => m.id === memberId);
    if (!isEligible(member, post)) { flash("Not eligible for this post"); return; }
    const already = nominations.some((n) => n.memberId === memberId && n.postId === postId && n.status !== "rejected");
    if (already) { flash("You have already applied for this post"); return; }
    setNominations((prev) => [...prev, { id: `N${prev.length + 1}${Math.random().toString(36).slice(2, 5)}`, memberId, postId, appliedOn: "Today", status: "pending", remarks: "" }]);
    flash("Nomination submitted for scrutiny");
  }

  function scrutinize(id, ok, remarks = "") {
    setNominations((prev) => prev.map((n) => (n.id === id ? { ...n, status: ok ? "approved" : "rejected", remarks } : n)));
    flash(ok ? "Nomination approved" : "Nomination rejected");
  }

  function certifyBallot(postId) {
    setCertifiedBallots((prev) => new Set(prev).add(postId));
    flash("Ballot certified and locked for voting");
  }

  function castVote(memberId, postId, candidateMemberId) {
    const key = `${memberId}_${postId}`;
    if (voteLog[key]) { flash("You have already voted for this post"); return; }
    setVoteTally((prev) => {
      const postTally = { ...(prev[postId] || {}) };
      postTally[candidateMemberId] = (postTally[candidateMemberId] || 0) + 1;
      return { ...prev, [postId]: postTally };
    });
    setVoteLog((prev) => ({ ...prev, [key]: true }));
    flash("Vote recorded — thank you for participating");
  }

  function declareResult(postId) {
    setDeclared((prev) => new Set(prev).add(postId));
    flash("Result declared and published");
  }

  const approvedMembers = members.filter((m) => m.status === "approved");
  const pendingMembers = members.filter((m) => m.status === "pending");
  const pendingNoms = nominations.filter((n) => n.status === "pending");
  const approvedNomsByPost = (postId) => nominations.filter((n) => n.postId === postId && n.status === "approved");

  /* ============================== RENDER ============================== */

  return (
    <div className="tg-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

        .tg-app{
          --ink:#0f1e2c; --ink-2:#16283a; --ink-line:rgba(255,255,255,0.10);
          --paper:#f7f2e4; --paper-2:#efe7d0; --paper-line:#ddd0a6;
          --seal:#8a3324; --seal-2:#a8462f; --gold:#c19a49; --gold-2:#dab875;
          --text-dark:#eef1ee; --text-dim:#9db0bd; --text-paper:#2a2115; --text-paper-dim:#6b5f47;
          --green:#3f6b4f; --green-bg:#e7efe6;
          font-family:'Inter',sans-serif;
          background:var(--ink);
          color:var(--text-dark);
          min-height:100vh;
          display:flex;
          border-radius:14px;
          overflow:hidden;
        }
        .tg-app h1,.tg-app h2,.tg-app h3,.tg-app .font-display{ font-family:'Fraunces',serif; }
        .tg-app .font-mono{ font-family:'IBM Plex Mono',monospace; }

        /* ---- layout shell ---- */
        .tg-sidebar{ width:238px; flex-shrink:0; background:var(--ink-2); border-right:1px solid var(--ink-line); display:flex; flex-direction:column; padding:22px 16px; }
        .tg-main{ flex:1; min-width:0; display:flex; flex-direction:column; background:var(--ink); }
        .tg-topbar{ display:flex; align-items:center; justify-content:space-between; padding:16px 28px; border-bottom:1px solid var(--ink-line); }
        .tg-content{ flex:1; overflow-y:auto; padding:28px; }

        .brand-row{ display:flex; align-items:center; gap:10px; padding:2px 6px 22px 6px; border-bottom:1px solid var(--ink-line); margin-bottom:16px; }
        .brand-title{ font-family:'Fraunces',serif; font-weight:700; font-size:17px; letter-spacing:0.02em; line-height:1.1; }
        .brand-sub{ font-size:10.5px; color:var(--text-dim); letter-spacing:0.06em; text-transform:uppercase; }

        .nav-group-label{ font-size:10.5px; text-transform:uppercase; letter-spacing:0.10em; color:var(--text-dim); margin:14px 8px 8px; }
        .nav-btn{ display:flex; align-items:center; gap:10px; width:100%; text-align:left; padding:9px 10px; border-radius:8px; font-size:13.5px; color:var(--text-dim); background:transparent; border:none; cursor:pointer; transition:background .15s, color .15s; }
        .nav-btn:hover{ background:rgba(255,255,255,0.05); color:var(--text-dark); }
        .nav-btn.active{ background:var(--gold); color:var(--ink); font-weight:600; }

        .role-switch{ display:flex; gap:6px; background:var(--ink-2); padding:4px; border-radius:10px; border:1px solid var(--ink-line); }
        .role-tab{ padding:6px 14px; font-size:12.5px; border-radius:7px; border:none; background:transparent; color:var(--text-dim); cursor:pointer; }
        .role-tab.active{ background:var(--paper); color:var(--text-paper); font-weight:600; }

        /* ---- surfaces ---- */
        .surface-paper{ background:var(--paper); color:var(--text-paper); border:1px solid var(--paper-line); box-shadow:0 1px 0 rgba(0,0,0,0.15); }
        .surface-ink{ background:var(--ink-2); color:var(--text-dark); border:1px solid var(--ink-line); }

        .eyebrow{ font-size:11px; text-transform:uppercase; letter-spacing:0.14em; color:var(--seal-2); font-weight:600; margin-bottom:6px; }

        /* ---- stat cards ---- */
        .stat-card{ border-radius:10px; padding:16px 18px; display:flex; flex-direction:column; gap:6px; border:1px solid var(--ink-line); background:var(--ink-2); }
        .stat-value{ font-family:'Fraunces',serif; font-size:28px; font-weight:600; line-height:1; }
        .stat-label{ font-size:12px; color:var(--text-dim); }
        .tone-gold svg{ color:var(--gold-2); } .tone-gold .stat-value{ color:var(--gold-2); }
        .tone-seal svg{ color:#d98868; } .tone-seal .stat-value{ color:#d98868; }
        .tone-green svg{ color:#7fae8c; } .tone-green .stat-value{ color:#7fae8c; }
        .tone-navy svg{ color:#9db8d4; } .tone-navy .stat-value{ color:#cfe0ee; }

        /* ---- buttons ---- */
        .btn{ display:inline-flex; align-items:center; gap:7px; font-size:13.5px; font-weight:600; padding:9px 16px; border-radius:8px; border:1px solid transparent; cursor:pointer; transition:filter .12s, transform .12s; }
        .btn:active{ transform:translateY(1px); }
        .btn-primary{ background:var(--seal); color:#fff3ea; }
        .btn-primary:hover{ filter:brightness(1.08); }
        .btn-dark{ background:var(--ink); color:var(--text-dark); border-color:var(--ink-line); }
        .btn-dark:hover{ filter:brightness(1.3); }
        .btn-outline{ background:transparent; color:var(--text-paper); border-color:var(--paper-line); }
        .btn-outline:hover{ background:rgba(0,0,0,0.05); }
        .btn-ghost{ background:transparent; color:var(--gold-2); border-color:var(--gold); }
        .btn-ghost:hover{ background:rgba(193,154,73,0.12); }
        .btn-sm{ padding:6px 11px; font-size:12px; }
        .btn-disabled{ opacity:0.4; cursor:not-allowed; }

        /* ---- badges ---- */
        .badge{ display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:600; padding:3px 9px; border-radius:99px; letter-spacing:0.02em; }
        .tone-navy.badge{ background:rgba(157,184,212,0.15); color:#bcd3e8; }
        .tone-gold.badge{ background:rgba(193,154,73,0.18); color:var(--gold-2); }
        .tone-green.badge{ background:var(--green-bg); color:var(--green); }
        .tone-seal.badge{ background:rgba(138,51,36,0.14); color:#c1583e; }
        .tone-muted.badge{ background:rgba(255,255,255,0.08); color:var(--text-dim); }

        /* ---- stage strip ---- */
        .stage-pill{ display:flex; align-items:center; gap:7px; font-size:11.5px; padding:6px 11px; border-radius:99px; border:1px solid var(--ink-line); white-space:nowrap; }
        .stage-num{ font-family:'IBM Plex Mono',monospace; font-size:10px; opacity:0.7; }
        .stage-todo{ color:var(--text-dim); }
        .stage-now{ background:var(--seal); border-color:var(--seal); color:#fff3ea; font-weight:600; }
        .stage-done{ background:rgba(127,174,140,0.15); border-color:rgba(127,174,140,0.4); color:#8fbd9c; }
        .stage-link{ width:18px; height:1px; background:var(--ink-line); margin:0 2px; }
        .stage-link-done{ background:#7fae8c; }

        /* ---- seal mark ---- */
        .seal-mark{ position:relative; display:flex; align-items:center; justify-content:center; }
        .seal-ring{ width:100%; height:100%; border-radius:50%; border:2px solid var(--gold); outline:1px dashed var(--seal-2); outline-offset:-6px; display:flex; flex-direction:column; align-items:center; justify-content:center; transform:rotate(-8deg); color:var(--gold-2); gap:2px; }
        .seal-label{ font-family:'IBM Plex Mono',monospace; font-size:7.5px; letter-spacing:0.12em; }
        .seal-sub{ font-family:'IBM Plex Mono',monospace; font-size:6.5px; letter-spacing:0.14em; opacity:0.85; }

        /* ---- ballot card (signature element) ---- */
        .ballot-card{ position:relative; background:var(--paper); border:1px solid var(--paper-line); border-radius:4px; padding:18px 20px 18px 26px; }
        .ballot-card::before{ content:""; position:absolute; left:0; top:0; bottom:0; width:10px; background-image:radial-gradient(circle, var(--ink) 2.1px, transparent 2.2px); background-size:10px 14px; background-position:2px 6px; }
        .ballot-card.selected{ outline:2px solid var(--seal); outline-offset:2px; }

        /* ---- tables ---- */
        .tg-table{ width:100%; border-collapse:collapse; font-size:13px; }
        .tg-table th{ text-align:left; font-size:10.5px; text-transform:uppercase; letter-spacing:0.07em; color:var(--text-paper-dim); padding:8px 10px; border-bottom:1px solid var(--paper-line); }
        .tg-table td{ padding:10px; border-bottom:1px solid var(--paper-line); vertical-align:middle; }
        .tg-table tr:last-child td{ border-bottom:none; }

        .empty-box{ display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:40px 20px; color:var(--text-paper-dim); text-align:center; font-size:13px; }

        .field label{ font-size:11.5px; font-weight:600; color:var(--text-paper-dim); text-transform:uppercase; letter-spacing:0.05em; display:block; margin-bottom:5px; }
        .field input, .field select, .field textarea{ width:100%; padding:9px 11px; border:1px solid var(--paper-line); border-radius:7px; background:#fffdf8; font-size:13.5px; color:var(--text-paper); font-family:'Inter',sans-serif; }
        .field input:focus, .field select:focus, .field textarea:focus{ outline:2px solid var(--seal); outline-offset:1px; }

        .toast{ position:fixed; bottom:22px; left:50%; transform:translateX(-50%); background:var(--ink); color:var(--text-dark); border:1px solid var(--gold); padding:11px 20px; border-radius:9px; font-size:13px; z-index:50; display:flex; align-items:center; gap:8px; box-shadow:0 8px 24px rgba(0,0,0,0.4); }

        .divider{ height:1px; background:var(--ink-line); margin:18px 0; }
        .divider-paper{ height:1px; background:var(--paper-line); margin:16px 0; }
      `}</style>

      {/* ================= SIDEBAR ================= */}
      <aside className="tg-sidebar">
        <div className="brand-row">
          <Seal size={44} />
          <div>
            <div className="brand-title">TGPALA</div>
            <div className="brand-sub">Election Portal</div>
          </div>
        </div>

        {role === "public" && (
          <nav>
            <div className="nav-group-label">Public</div>
            <NavBtn icon={Megaphone} label="Notice Board" active={view === "notice"} onClick={() => setView("notice")} />
            <NavBtn icon={Award} label="Results" active={view === "results-public"} onClick={() => setView("results-public")} />
          </nav>
        )}

        {role === "member" && (
          <nav>
            <div className="nav-group-label">Member</div>
            <NavBtn icon={Home} label="My Dashboard" active={view === "home"} onClick={() => setView("home")} />
            <NavBtn icon={ClipboardList} label="Apply for a Post" active={view === "apply"} onClick={() => setView("apply")} />
            <NavBtn icon={FileText} label="My Nominations" active={view === "my-noms"} onClick={() => setView("my-noms")} />
            <NavBtn icon={Vote} label="Cast Vote" active={view === "vote"} onClick={() => setView("vote")} />
            <NavBtn icon={FileCheck2} label="My Receipts" active={view === "receipts"} onClick={() => setView("receipts")} />
            <div className="nav-group-label">New Here?</div>
            <NavBtn icon={UserCheck} label="Register" active={view === "register"} onClick={() => setView("register")} />
          </nav>
        )}

        {role === "admin" && (
          <nav>
            <div className="nav-group-label">Election Control</div>
            <NavBtn icon={Home} label="Overview" active={view === "overview"} onClick={() => setView("overview")} />
            <NavBtn icon={UserCheck} label="Approvals" badge={pendingMembers.length} active={view === "approvals"} onClick={() => setView("approvals")} />
            <NavBtn icon={Building2} label="Posts & Rules" active={view === "posts"} onClick={() => setView("posts")} />
            <NavBtn icon={ListChecks} label="Scrutiny" badge={pendingNoms.length} active={view === "scrutiny"} onClick={() => setView("scrutiny")} />
            <NavBtn icon={Vote} label="Ballots" active={view === "ballots"} onClick={() => setView("ballots")} />
            <NavBtn icon={BarChart3} label="Monitoring" active={view === "monitor"} onClick={() => setView("monitor")} />
            <NavBtn icon={Award} label="Results" active={view === "results-admin"} onClick={() => setView("results-admin")} />
          </nav>
        )}

        <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid var(--ink-line)" }}>
          <div className="nav-group-label" style={{ margin: "0 8px 8px" }}>Election Stage</div>
          <Badge tone="gold">{stage}</Badge>
        </div>
      </aside>

      {/* ================= MAIN ================= */}
      <main className="tg-main">
        <div className="tg-topbar">
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Department of Technical Education · Telangana</div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 600 }}>TGPALA General Election — 2026</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {role === "member" && (
              <select
                className="font-mono"
                value={currentMemberId}
                onChange={(e) => setCurrentMemberId(e.target.value)}
                style={{ background: "var(--ink-2)", color: "var(--text-dark)", border: "1px solid var(--ink-line)", borderRadius: 7, padding: "7px 10px", fontSize: 12 }}
              >
                {members.filter((m) => m.status === "approved").map((m) => (
                  <option key={m.id} value={m.id}>{m.id} — {m.name}</option>
                ))}
              </select>
            )}
            <div className="role-switch">
              <button className={`role-tab ${role === "public" ? "active" : ""}`} onClick={() => switchRole("public")}>Public</button>
              <button className={`role-tab ${role === "member" ? "active" : ""}`} onClick={() => switchRole("member")}>Member</button>
              <button className={`role-tab ${role === "admin" ? "active" : ""}`} onClick={() => switchRole("admin")}>Admin</button>
            </div>
          </div>
        </div>

        <div className="tg-content">
          {role === "public" && view === "notice" && <PublicNotice />}
          {role === "public" && view === "results-public" && <PublicResults posts={posts} members={members} declared={declared} voteTally={voteTally} />}

          {role === "member" && view === "home" && <MemberHome member={currentMember} stage={stage} nominations={nominations} posts={posts} setView={setView} />}
          {role === "member" && view === "register" && <RegisterForm colleges={colleges} onSubmit={(rec) => { setMembers((p) => [...p, rec]); flash("Registration submitted — pending admin approval"); setView("home"); }} stage={stage} />}
          {role === "member" && view === "apply" && <ApplyForPost member={currentMember} posts={posts} nominations={nominations} stage={stage} onApply={fileNomination} />}
          {role === "member" && view === "my-noms" && <MyNominations member={currentMember} posts={posts} nominations={nominations} />}
          {role === "member" && view === "vote" && (
            <VoteCenter
              member={currentMember} posts={posts} stage={stage}
              certifiedBallots={certifiedBallots} nominations={nominations}
              members={members} voteLog={voteLog} onVote={castVote}
            />
          )}
          {role === "member" && view === "receipts" && <Receipts member={currentMember} posts={posts} voteLog={voteLog} />}

          {role === "admin" && view === "overview" && (
            <AdminOverview
              members={members} posts={posts} nominations={nominations} stageIdx={stageIdx}
              setStageIdx={setStageIdx} voteTally={voteTally} certifiedBallots={certifiedBallots}
            />
          )}
          {role === "admin" && view === "approvals" && <AdminApprovals members={members} onDecide={approveMember} />}
          {role === "admin" && view === "posts" && <AdminPosts posts={posts} onAdd={addPost} />}
          {role === "admin" && view === "scrutiny" && <AdminScrutiny nominations={nominations} members={members} posts={posts} onDecide={scrutinize} />}
          {role === "admin" && view === "ballots" && (
            <AdminBallots posts={posts} nominations={nominations} members={members} certifiedBallots={certifiedBallots} onCertify={certifyBallot} />
          )}
          {role === "admin" && view === "monitor" && <AdminMonitor members={members} posts={posts} voteLog={voteLog} />}
          {role === "admin" && view === "results-admin" && (
            <AdminResults posts={posts} nominations={nominations} members={members} voteTally={voteTally} declared={declared} onDeclare={declareResult} stage={stage} />
          )}
        </div>
      </main>

      {toast && (
        <div className="toast">
          <Check size={15} /> {toast}
        </div>
      )}
    </div>
  );
}

function NavBtn({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button className={`nav-btn ${active ? "active" : ""}`} onClick={onClick}>
      <Icon size={15} strokeWidth={1.9} />
      <span style={{ flex: 1 }}>{label}</span>
      {!!badge && <span className="font-mono" style={{ fontSize: 10, background: active ? "rgba(15,30,44,0.25)" : "var(--seal)", color: active ? "var(--ink)" : "#fff", borderRadius: 99, padding: "1px 6px" }}>{badge}</span>}
    </button>
  );
}

/* ============================== PUBLIC VIEWS ============================== */

function PublicNotice() {
  return (
    <div style={{ maxWidth: 880 }}>
      <Eyebrow>Election Notification No. TGPALA/2026/01</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 32, fontWeight: 700, marginBottom: 6, color: "var(--text-dark)" }}>
        General Election to the Executive Committee, 2026
      </h1>
      <p style={{ color: "var(--text-dim)", fontSize: 14, marginBottom: 22, lineHeight: 1.6 }}>
        Notice is hereby given to all registered members of the Telangana Polytechnic All Lecturers Association
        (TGPALA) that a General Election will be conducted to elect office bearers for the term 2026–2029, across
        115 affiliated polytechnic colleges (59 Government, 56 Private) under the Department of Technical Education.
      </p>

      <Card>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-display" style={{ fontSize: 16, fontWeight: 600 }}>Key Dates</h3>
          <Seal size={54} label="OFFICIAL" sub="NOTICE" />
        </div>
        <div className="divider-paper" />
        <table className="tg-table">
          <thead><tr><th>Stage</th><th>Schedule</th></tr></thead>
          <tbody>
            {ELECTION_DATES.map((d) => (
              <tr key={d.stage}><td style={{ fontWeight: 600 }}>{d.stage}</td><td className="font-mono">{d.date}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <Stat icon={Building2} label="Colleges Covered" value="115" tone="gold" />
        <Stat icon={Users} label="Registered Members" value="~500" tone="seal" />
        <Stat icon={Award} label="Posts Notified" value="6" tone="green" />
      </div>

      <p style={{ color: "var(--text-dim)", fontSize: 12.5, marginTop: 22, lineHeight: 1.6 }}>
        Members should switch to <strong style={{ color: "var(--text-dark)" }}>“Member”</strong> above to register or,
        if already approved, to file a nomination or cast a vote. This is a working prototype — use the role switch
        in the top-right to explore the Member and Admin experiences.
      </p>
    </div>
  );
}

function PublicResults({ posts, members, declared, voteTally }) {
  const declaredPosts = posts.filter((p) => declared.has(p.id));
  return (
    <div style={{ maxWidth: 880 }}>
      <Eyebrow>Declared so far</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>Election Results</h1>
      {declaredPosts.length === 0 && <Empty text="No results have been declared yet. Please check back after the counting date." />}
      <div className="flex flex-col gap-4">
        {declaredPosts.map((post) => {
          const tally = voteTally[post.id] || {};
          const rows = Object.entries(tally).map(([mid, count]) => ({ member: members.find((m) => m.id === mid), count })).sort((a, b) => b.count - a.count);
          const total = rows.reduce((s, r) => s + r.count, 0);
          return (
            <Card key={post.id}>
              <div className="flex items-center justify-between">
                <h3 className="font-display" style={{ fontSize: 16, fontWeight: 600 }}>{post.name}</h3>
                <Badge tone="green">Declared</Badge>
              </div>
              <div className="divider-paper" />
              {rows.length === 0 ? <Empty text="No votes were recorded for this post." /> : (
                <table className="tg-table">
                  <thead><tr><th>Candidate</th><th>College</th><th>Votes</th><th>Share</th></tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.member?.id}>
                        <td style={{ fontWeight: i === 0 ? 700 : 500 }}>{r.member?.name} {i === 0 && <Badge tone="gold">Winner</Badge>}</td>
                        <td style={{ fontSize: 12 }}>{r.member?.collegeName}</td>
                        <td className="font-mono">{r.count}</td>
                        <td className="font-mono">{total ? Math.round((r.count / total) * 100) : 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ============================== MEMBER VIEWS ============================== */

function MemberHome({ member, stage, nominations, posts, setView }) {
  if (!member) return <Empty text="Select a member from the dropdown above to continue." />;
  const myNoms = nominations.filter((n) => n.memberId === member.id);
  return (
    <div style={{ maxWidth: 900 }}>
      <Eyebrow>Member Dashboard</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginBottom: 18, color: "var(--text-dark)" }}>Welcome, {member.name}</h1>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat icon={ShieldCheck} label="Membership Status" value="Approved" tone="green" />
        <Stat icon={GraduationCap} label="Cadre" value={member.cadre} tone="navy" />
        <Stat icon={MapPin} label="District" value={member.district} tone="gold" />
      </div>

      <Card className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>Profile</h3>
          <Seal size={48} label={member.id} sub="MEMBER" />
        </div>
        <div className="divider-paper" />
        <div className="grid grid-cols-2 gap-3" style={{ fontSize: 13 }}>
          <div><span style={{ color: "var(--text-paper-dim)" }}>College: </span>{member.collegeName}</div>
          <div><span style={{ color: "var(--text-paper-dim)" }}>College Type: </span>{member.collegeType}</div>
          <div><span style={{ color: "var(--text-paper-dim)" }}>Email: </span>{member.email}</div>
          <div><span style={{ color: "var(--text-paper-dim)" }}>Phone: </span>{member.phone}</div>
          <div><span style={{ color: "var(--text-paper-dim)" }}>Years of Service: </span>{yearsOfService(member.joinedYear)}</div>
          <div><span style={{ color: "var(--text-paper-dim)" }}>Current Stage: </span>{stage}</div>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <button onClick={() => setView("apply")} className="nav-tile">
          <ClipboardList size={18} /> <div><strong>Apply for a Post</strong><p>File a nomination for an eligible post</p></div>
        </button>
        <button onClick={() => setView("vote")} className="nav-tile">
          <Vote size={18} /> <div><strong>Cast Your Vote</strong><p>{stage === "Voting Open" ? "Voting is open now" : `Opens at "Voting Open" stage`}</p></div>
        </button>
        <button onClick={() => setView("my-noms")} className="nav-tile">
          <FileText size={18} /> <div><strong>My Nominations</strong><p>{myNoms.length} filed so far</p></div>
        </button>
      </div>
      <style>{`.nav-tile{ display:flex; gap:10px; align-items:flex-start; text-align:left; background:var(--ink-2); border:1px solid var(--ink-line); border-radius:10px; padding:14px; cursor:pointer; color:var(--text-dark);} .nav-tile:hover{ border-color:var(--gold);} .nav-tile strong{ font-size:13px; display:block; margin-bottom:2px;} .nav-tile p{ font-size:11.5px; color:var(--text-dim); margin:0;} .nav-tile svg{ color:var(--gold-2); margin-top:2px; flex-shrink:0;}`}</style>
    </div>
  );
}

function RegisterForm({ colleges, onSubmit, stage }) {
  const [form, setForm] = useState({ name: "", cadre: CADRES[0], collegeId: colleges[0].id, email: "", phone: "", joinedYear: "2018" });
  const canRegister = ["Registration Open", "Nomination Open", "Scrutiny", "Ballot Ready", "Voting Open", "Voting Closed", "Result Declared"].includes(stage);

  function submit(e) {
    e.preventDefault();
    const college = colleges.find((c) => c.id === form.collegeId);
    onSubmit({
      id: `MNEW${Date.now().toString().slice(-5)}`,
      name: form.name || "New Applicant",
      cadre: form.cadre,
      collegeId: college.id, collegeName: college.name, district: college.district, collegeType: college.type,
      email: form.email, phone: form.phone, status: "pending", joinedYear: Number(form.joinedYear),
    });
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <Eyebrow>Step 1 of 1</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 6, color: "var(--text-dark)" }}>New Member Registration</h1>
      <p style={{ color: "var(--text-dim)", fontSize: 13, marginBottom: 18 }}>Submitted details are verified by the Approval Admin before your account is activated.</p>
      {!canRegister && <Badge tone="seal">Registration is currently closed for this election cycle</Badge>}
      <Card className="mt-4">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="field"><label>Full Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., K. Ramesh Reddy" /></div>
            <div className="field"><label>Cadre / Designation</label>
              <select value={form.cadre} onChange={(e) => setForm({ ...form, cadre: e.target.value })}>
                {CADRES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="field"><label>College</label>
            <select value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.type}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="field"><label>Email</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></div>
            <div className="field"><label>Mobile Number</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" /></div>
          </div>
          <div className="field" style={{ maxWidth: 220 }}><label>DOJ in Dept</label><input type="number" min="2000" max="2026" value={form.joinedYear} onChange={(e) => setForm({ ...form, joinedYear: e.target.value })} /></div>
          <div className="flex justify-end pt-2">
            <Btn variant="primary" icon={Send} disabled={!canRegister}>Submit for Approval</Btn>
          </div>
        </form>
      </Card>
    </div>
  );
}

function ApplyForPost({ member, posts, nominations, stage, onApply }) {
  if (!member) return <Empty text="Select a member to continue." />;
  const open = stage === "Nomination Open";
  return (
    <div style={{ maxWidth: 880 }}>
      <Eyebrow>Nomination</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 6, color: "var(--text-dark)" }}>Apply for a Contesting Post</h1>
      <p style={{ color: "var(--text-dim)", fontSize: 13, marginBottom: 18 }}>
        Only posts you are eligible for (cadre, district and tenure) are shown as applicable. {!open && "The nomination window is not currently open — you can still review eligibility below."}
      </p>
      <div className="flex flex-col gap-4">
        {posts.map((post) => {
          const eligible = isEligible(member, post);
          const already = nominations.some((n) => n.memberId === member.id && n.postId === post.id && n.status !== "rejected");
          return (
            <Card key={post.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{post.name}</h3>
                    <Badge tone="navy">{post.level}</Badge>
                  </div>
                  <p style={{ fontSize: 12.5, color: "var(--text-paper-dim)" }}>{post.rule}</p>
                </div>
                {eligible ? <Badge tone="green">Eligible</Badge> : <Badge tone="seal">Not Eligible</Badge>}
              </div>
              <div className="flex justify-end mt-3">
                {already ? <Badge tone="gold">Already Applied</Badge> : (
                  <Btn variant={eligible ? "primary" : "outline"} icon={Send} small disabled={!eligible || !open} onClick={() => onApply(member.id, post.id)}>
                    File Nomination
                  </Btn>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function MyNominations({ member, posts, nominations }) {
  if (!member) return <Empty text="Select a member to continue." />;
  const mine = nominations.filter((n) => n.memberId === member.id);
  return (
    <div style={{ maxWidth: 820 }}>
      <Eyebrow>Status Tracking</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>My Nominations</h1>
      <Card>
        {mine.length === 0 ? <Empty text="You have not filed any nominations yet." /> : (
          <table className="tg-table">
            <thead><tr><th>Post</th><th>Applied On</th><th>Status</th><th>Remarks</th></tr></thead>
            <tbody>
              {mine.map((n) => {
                const post = posts.find((p) => p.id === n.postId);
                return (
                  <tr key={n.id}>
                    <td style={{ fontWeight: 600 }}>{post?.name}</td>
                    <td className="font-mono">{n.appliedOn}</td>
                    <td>
                      {n.status === "approved" && <Badge tone="green">Approved</Badge>}
                      {n.status === "pending" && <Badge tone="gold">Pending Scrutiny</Badge>}
                      {n.status === "rejected" && <Badge tone="seal">Rejected</Badge>}
                    </td>
                    <td style={{ fontSize: 12 }}>{n.remarks || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function VoteCenter({ member, posts, stage, certifiedBallots, nominations, members, voteLog, onVote }) {
  const [openPostId, setOpenPostId] = useState(null);
  if (!member) return <Empty text="Select a member to continue." />;
  const applicable = posts.filter((p) => p.level === "State" || p.district === member.district);
  const votingLive = stage === "Voting Open";

  if (openPostId) {
    const post = posts.find((p) => p.id === openPostId);
    const candidates = nominations.filter((n) => n.postId === post.id && n.status === "approved").map((n) => members.find((m) => m.id === n.memberId));
    const key = `${member.id}_${post.id}`;
    const already = voteLog[key];
    return <BallotPaper post={post} candidates={candidates} already={already} onBack={() => setOpenPostId(null)} onVote={(cid) => { onVote(member.id, post.id, cid); setOpenPostId(null); }} />;
  }

  return (
    <div style={{ maxWidth: 880 }}>
      <Eyebrow>Electronic Ballot</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 6, color: "var(--text-dark)" }}>Cast Your Vote</h1>
      <p style={{ color: "var(--text-dim)", fontSize: 13, marginBottom: 18 }}>
        {votingLive ? "Select a post below to open its ballot. Each post allows exactly one vote." : `Voting opens at the "Voting Open" stage — you can preview applicable posts now.`}
      </p>
      <div className="flex flex-col gap-3">
        {applicable.map((post) => {
          const certified = certifiedBallots.has(post.id);
          const key = `${member.id}_${post.id}`;
          const voted = voteLog[key];
          const candidateCount = nominations.filter((n) => n.postId === post.id && n.status === "approved").length;
          return (
            <Card key={post.id} className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{post.name}</h3>
                  <Badge tone="navy">{post.level}</Badge>
                  {!certified && <Badge tone="seal">Ballot Not Certified</Badge>}
                </div>
                <p style={{ fontSize: 12, color: "var(--text-paper-dim)" }}>{candidateCount} candidate(s) on ballot</p>
              </div>
              {voted ? <Badge tone="green">Voted</Badge> : (
                <Btn small icon={Vote} disabled={!votingLive || !certified || candidateCount === 0} onClick={() => setOpenPostId(post.id)}>Open Ballot</Btn>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function BallotPaper({ post, candidates, already, onBack, onVote }) {
  const [selected, setSelected] = useState(null);
  const [confirming, setConfirming] = useState(false);
  return (
    <div style={{ maxWidth: 640 }}>
      <button onClick={onBack} className="btn btn-dark btn-sm mb-4" style={{ transform: "rotate(180deg)" }}><ArrowRight size={14} /></button>
      <Eyebrow>Official Electronic Ballot</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: "var(--text-dark)" }}>{post.name}</h1>
      <p style={{ color: "var(--text-dim)", fontSize: 12.5, marginBottom: 18 }}>Select one candidate, then confirm. Your choice is recorded anonymously — it cannot be traced back to you.</p>

      {already ? (
        <Card><Empty text="You have already voted for this post." /></Card>
      ) : !confirming ? (
        <div className="flex flex-col gap-3">
          {candidates.map((c) => (
            <div key={c.id} className={`ballot-card ${selected === c.id ? "selected" : ""}`} onClick={() => setSelected(c.id)} style={{ cursor: "pointer" }}>
              <div className="flex items-center justify-between">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{c.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-paper-dim)" }}>{c.cadre} · {c.collegeName}</div>
                </div>
                <div className={`radio-dot ${selected === c.id ? "on" : ""}`} />
              </div>
            </div>
          ))}
          <style>{`.radio-dot{ width:18px; height:18px; border-radius:50%; border:2px solid var(--text-paper-dim); flex-shrink:0;} .radio-dot.on{ border-color:var(--seal); background:radial-gradient(circle, var(--seal) 0 40%, transparent 42%);}`}</style>
          <div className="flex justify-end mt-2">
            <Btn variant="primary" icon={ChevronRight} disabled={!selected} onClick={() => setConfirming(true)}>Review &amp; Confirm</Btn>
          </div>
        </div>
      ) : (
        <Card>
          <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Confirm Your Vote</h3>
          <p style={{ fontSize: 13, marginBottom: 14 }}>
            You are voting for <strong>{candidates.find((c) => c.id === selected)?.name}</strong> for the post of <strong>{post.name}</strong>.
            This action is final and cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Btn variant="outline" small onClick={() => setConfirming(false)}>Go Back</Btn>
            <Btn variant="primary" icon={Check} small onClick={() => onVote(selected)}>Confirm &amp; Cast Vote</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

function Receipts({ member, posts, voteLog }) {
  if (!member) return <Empty text="Select a member to continue." />;
  const votedPosts = posts.filter((p) => voteLog[`${member.id}_${p.id}`]);
  return (
    <div style={{ maxWidth: 700 }}>
      <Eyebrow>Participation Record</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>My Voting Receipts</h1>
      {votedPosts.length === 0 ? <Empty text="No votes cast yet." /> : (
        <div className="flex flex-col gap-3">
          {votedPosts.map((p) => (
            <div key={p.id} className="ballot-card flex items-center justify-between">
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                <div style={{ fontSize: 11.5, color: "var(--text-paper-dim)" }} className="font-mono">Receipt confirms participation only — candidate choice is not stored against your name.</div>
              </div>
              <Badge tone="green">Voted</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================== ADMIN VIEWS ============================== */

function AdminOverview({ members, posts, nominations, stageIdx, setStageIdx, voteTally, certifiedBallots }) {
  const stage = STAGES[stageIdx];
  const pendingMembers = members.filter((m) => m.status === "pending").length;
  const pendingNoms = nominations.filter((n) => n.status === "pending").length;
  const votesCast = Object.values(voteTally).reduce((s, t) => s + Object.values(t).reduce((a, b) => a + b, 0), 0);

  return (
    <div style={{ maxWidth: 980 }}>
      <Eyebrow>Returning Officer Console</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginBottom: 18, color: "var(--text-dark)" }}>Election Control Center</h1>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <Stat icon={Users} label="Approved Members" value={members.filter((m) => m.status === "approved").length} tone="green" />
        <Stat icon={UserCheck} label="Pending Approvals" value={pendingMembers} tone="seal" />
        <Stat icon={ListChecks} label="Pending Scrutiny" value={pendingNoms} tone="gold" />
        <Stat icon={Vote} label="Votes Cast" value={votesCast} tone="navy" />
      </div>

      <Card className="mb-6">
        <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Election Stage Timeline</h3>
        <StageStrip current={stage} />
        <div className="divider-paper" />
        <div className="flex items-center gap-3">
          <Btn small variant="outline" disabled={stageIdx === 0} onClick={() => setStageIdx((i) => Math.max(0, i - 1))}>Back a Stage</Btn>
          <Btn small variant="primary" icon={RefreshCcw} disabled={stageIdx === STAGES.length - 1} onClick={() => setStageIdx((i) => Math.min(STAGES.length - 1, i + 1))}>Advance to Next Stage</Btn>
          <span style={{ fontSize: 11.5, color: "var(--text-paper-dim)" }}>Demo control — in production this is date-driven.</span>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>Posts &amp; Certification</h3>
          <table className="tg-table">
            <thead><tr><th>Post</th><th>Level</th><th>Ballot</th></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td className="font-mono">{p.level}</td>
                  <td>{certifiedBallots.has(p.id) ? <Badge tone="green">Certified</Badge> : <Badge tone="seal">Pending</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>College Coverage</h3>
          <div className="flex flex-col gap-2" style={{ fontSize: 13 }}>
            <div className="flex justify-between"><span>Government Colleges</span><span className="font-mono">59</span></div>
            <div className="flex justify-between"><span>Private Colleges</span><span className="font-mono">56</span></div>
            <div className="flex justify-between" style={{ fontWeight: 700 }}><span>Total</span><span className="font-mono">115</span></div>
            <div className="divider-paper" />
            <div className="flex justify-between"><span>Registered (approved)</span><span className="font-mono">{members.filter((m) => m.status === "approved").length} shown / ~500 total</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminApprovals({ members, onDecide }) {
  const pending = members.filter((m) => m.status === "pending");
  const decided = members.filter((m) => m.status !== "pending").slice(-6);
  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Module 2</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>Member Registration Approvals</h1>
      <Card className="mb-6">
        <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Pending Queue ({pending.length})</h3>
        {pending.length === 0 ? <Empty text="No registrations awaiting approval." /> : (
          <table className="tg-table">
            <thead><tr><th>Name</th><th>Cadre</th><th>College</th><th>District</th><th>Contact</th><th></th></tr></thead>
            <tbody>
              {pending.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td>{m.cadre}</td>
                  <td style={{ fontSize: 12 }}>{m.collegeName}</td>
                  <td>{m.district}</td>
                  <td className="font-mono" style={{ fontSize: 11.5 }}>{m.email}</td>
                  <td>
                    <div className="flex gap-2">
                      <Btn small variant="primary" icon={Check} onClick={() => onDecide(m.id, true)}>Approve</Btn>
                      <Btn small variant="outline" icon={X} onClick={() => onDecide(m.id, false)}>Reject</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card>
        <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Recent Decisions</h3>
        <table className="tg-table">
          <thead><tr><th>Name</th><th>Decision</th></tr></thead>
          <tbody>
            {decided.map((m) => (
              <tr key={m.id}><td>{m.name}</td><td>{m.status === "approved" ? <Badge tone="green">Approved</Badge> : <Badge tone="seal">Rejected</Badge>}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function AdminPosts({ posts, onAdd }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", level: "State", seats: 1, minYears: 5, district: "", cadres: [] });

  function toggleCadre(c) {
    setForm((f) => ({ ...f, cadres: f.cadres.includes(c) ? f.cadres.filter((x) => x !== c) : [...f.cadres, c] }));
  }
  function submit(e) {
    e.preventDefault();
    onAdd({
      id: `P${Date.now().toString().slice(-4)}`, name: form.name, level: form.level, seats: Number(form.seats),
      eligibleCadres: form.cadres.length ? form.cadres : CADRES, minYears: Number(form.minYears),
      district: form.level === "District" ? form.district : null,
      rule: `${form.cadres.length ? form.cadres.join("/") : "Any cadre"}, minimum ${form.minYears} years${form.level === "District" ? `, ${form.district} district` : ""}`,
    });
    setForm({ name: "", level: "State", seats: 1, minYears: 5, district: "", cadres: [] });
    setShow(false);
  }

  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Module 3</Eyebrow>
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, color: "var(--text-dark)" }}>Contesting Posts &amp; Eligibility Rules</h1>
        <Btn variant="primary" icon={Plus} small onClick={() => setShow((s) => !s)}>{show ? "Close" : "New Post"}</Btn>
      </div>

      {show && (
        <Card className="mb-6">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="field"><label>Post Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Joint Secretary" /></div>
              <div className="field"><label>Level</label>
                <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                  <option>State</option><option>District</option><option>College</option>
                </select>
              </div>
              <div className="field"><label>Seats</label><input type="number" min="1" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></div>
            </div>
            {form.level === "District" && (
              <div className="field" style={{ maxWidth: 300 }}><label>District</label>
                <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                  <option value="">Select district</option>
                  {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
            )}
            <div className="field"><label>Eligible Cadres (leave blank = all)</label>
              <div className="flex gap-2 flex-wrap">
                {CADRES.map((c) => (
                  <button type="button" key={c} onClick={() => toggleCadre(c)} className={`badge tone-${form.cadres.includes(c) ? "green" : "muted"}`} style={{ cursor: "pointer", border: "none" }}>{c}</button>
                ))}
              </div>
            </div>
            <div className="field" style={{ maxWidth: 220 }}><label>Minimum Years of Membership</label><input type="number" min="0" value={form.minYears} onChange={(e) => setForm({ ...form, minYears: e.target.value })} /></div>
            <div className="flex justify-end"><Btn variant="primary" icon={Check}>Create Post</Btn></div>
          </form>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {posts.map((p) => (
          <Card key={p.id} className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</h3>
                <Badge tone="navy">{p.level}</Badge>
                <Badge tone="muted">{p.seats} seat{p.seats > 1 ? "s" : ""}</Badge>
              </div>
              <p style={{ fontSize: 12.5, color: "var(--text-paper-dim)" }}>{p.rule}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AdminScrutiny({ nominations, members, posts, onDecide }) {
  const [remarksMap, setRemarksMap] = useState({});
  const pending = nominations.filter((n) => n.status === "pending");
  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Module 4</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>Nomination Scrutiny</h1>
      <Card>
        {pending.length === 0 ? <Empty text="No nominations pending scrutiny." /> : (
          <div className="flex flex-col gap-4">
            {pending.map((n) => {
              const member = members.find((m) => m.id === n.memberId);
              const post = posts.find((p) => p.id === n.postId);
              return (
                <div key={n.id} className="ballot-card">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{member?.name} <span style={{ fontWeight: 400, color: "var(--text-paper-dim)" }}>→ {post?.name}</span></div>
                      <div style={{ fontSize: 11.5, color: "var(--text-paper-dim)" }}>{member?.cadre} · {member?.collegeName} · Applied {n.appliedOn}</div>
                    </div>
                    <Badge tone="gold">Pending</Badge>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input placeholder="Remarks (required for rejection)" className="font-mono" style={{ flex: 1, padding: "7px 10px", border: "1px solid var(--paper-line)", borderRadius: 6, fontSize: 12, background: "#fffdf8" }}
                      value={remarksMap[n.id] || ""} onChange={(e) => setRemarksMap({ ...remarksMap, [n.id]: e.target.value })} />
                    <Btn small variant="primary" icon={Check} onClick={() => onDecide(n.id, true, remarksMap[n.id])}>Approve</Btn>
                    <Btn small variant="outline" icon={X} onClick={() => onDecide(n.id, false, remarksMap[n.id] || "Did not meet eligibility criteria")}>Reject</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminBallots({ posts, nominations, members, certifiedBallots, onCertify }) {
  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Module 5</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>Ballot Generation &amp; Certification</h1>
      <div className="flex flex-col gap-4">
        {posts.map((post) => {
          const candidates = nominations.filter((n) => n.postId === post.id && n.status === "approved").map((n) => members.find((m) => m.id === n.memberId));
          const certified = certifiedBallots.has(post.id);
          return (
            <Card key={post.id}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{post.name}</h3>
                {certified ? <Badge tone="green">Certified &amp; Locked</Badge> : <Badge tone="seal">Awaiting Certification</Badge>}
              </div>
              <div className="divider-paper" />
              {candidates.length === 0 ? <Empty text="No approved candidates yet — ballot cannot be certified." /> : (
                <div className="flex flex-col gap-2">
                  {candidates.map((c) => (
                    <div key={c.id} className="flex justify-between" style={{ fontSize: 13 }}>
                      <span>{c.name}</span><span style={{ color: "var(--text-paper-dim)", fontSize: 12 }}>{c.collegeName}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end mt-3">
                <Btn small variant="primary" icon={ShieldCheck} disabled={certified || candidates.length === 0} onClick={() => onCertify(post.id)}>
                  {certified ? "Certified" : "Certify Ballot"}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function AdminMonitor({ members, posts, voteLog }) {
  const eligibleVoters = members.filter((m) => m.status === "approved");
  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Live</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: "var(--text-dark)" }}>Voter Turnout Monitoring</h1>
      <div className="flex flex-col gap-3">
        {posts.map((post) => {
          const scope = post.level === "State" ? eligibleVoters : eligibleVoters.filter((m) => m.district === post.district);
          const voted = scope.filter((m) => voteLog[`${m.id}_${post.id}`]).length;
          const pct = scope.length ? Math.round((voted / scope.length) * 100) : 0;
          return (
            <Card key={post.id}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display" style={{ fontSize: 14.5, fontWeight: 600 }}>{post.name}</h3>
                <span className="font-mono" style={{ fontSize: 12.5 }}>{voted} / {scope.length} voted ({pct}%)</span>
              </div>
              <div style={{ height: 8, background: "var(--paper-2)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: "var(--seal)", borderRadius: 99, transition: "width .3s" }} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function AdminResults({ posts, nominations, members, voteTally, declared, onDeclare, stage }) {
  const canDeclare = ["Voting Closed", "Result Declared"].includes(stage);
  return (
    <div style={{ maxWidth: 950 }}>
      <Eyebrow>Module 7</Eyebrow>
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 6, color: "var(--text-dark)" }}>Result Compilation &amp; Declaration</h1>
      {!canDeclare && <p style={{ fontSize: 12.5, color: "var(--text-dim)", marginBottom: 14 }}>Tallies are visible for preview; declaration unlocks once voting closes. Use “Advance Stage” on the Overview screen to simulate this.</p>}
      <div className="flex flex-col gap-4 mt-3">
        {posts.map((post) => {
          const tally = voteTally[post.id] || {};
          const rows = Object.entries(tally).map(([mid, count]) => ({ member: members.find((m) => m.id === mid), count })).sort((a, b) => b.count - a.count);
          const total = rows.reduce((s, r) => s + r.count, 0);
          const isDeclared = declared.has(post.id);
          return (
            <Card key={post.id}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{post.name}</h3>
                {isDeclared ? <Badge tone="green">Declared</Badge> : <Badge tone="gold">Tally Preview</Badge>}
              </div>
              <div className="divider-paper" />
              {rows.length === 0 ? <Empty text="No votes recorded yet for this post." /> : (
                <table className="tg-table">
                  <thead><tr><th>Candidate</th><th>Votes</th><th>Share</th></tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.member?.id}>
                        <td style={{ fontWeight: i === 0 ? 700 : 500 }}>{r.member?.name}{i === 0 && total > 0 && <Badge tone="gold">Leading</Badge>}</td>
                        <td className="font-mono">{r.count}</td>
                        <td className="font-mono">{total ? Math.round((r.count / total) * 100) : 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="flex justify-end mt-3">
                <Btn small variant="primary" icon={Award} disabled={isDeclared || !canDeclare || rows.length === 0} onClick={() => onDeclare(post.id)}>
                  {isDeclared ? "Declared" : "Declare Result"}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
