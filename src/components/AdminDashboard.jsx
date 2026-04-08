import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, PieChart, Pie, Cell
} from "recharts";

const COLORS = ["#00c6ff", "#a78bfa", "#34d399", "#f59e0b", "#f87171", "#f472b6"];
const CATEGORIES = ["All", "Technical", "Cultural", "Sports", "Volunteering"];
const TABS = ["Pending", "Approved", "All"];

// ── Toast helper ──────────────────────────────────────────────────────────────
function ToastContainer({ toasts }) {
  return (
    <div style={{
      position: "fixed", bottom: "24px", right: "24px",
      display: "flex", flexDirection: "column", gap: "10px", zIndex: 9999
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          padding: "12px 18px", borderRadius: "10px", fontSize: "13px",
          fontWeight: 600, backdropFilter: "blur(12px)",
          background: t.type === "approve"
            ? "rgba(52,211,153,0.18)" : "rgba(248,113,113,0.18)",
          border: t.type === "approve"
            ? "1px solid rgba(52,211,153,0.35)" : "1px solid rgba(248,113,113,0.35)",
          color: t.type === "approve" ? "#34d399" : "#f87171",
          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
          animation: "toastIn 0.3s ease",
          maxWidth: "300px"
        }}>
          {t.type === "approve" ? "✅" : "❌"} {t.message}
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const canvasRef   = useRef(null);
  const animRef     = useRef(null);
  const [theme, setTheme]           = useState("dark");
  const [submissions, setSubmissions] = useState([]);
  const [search, setSearch]         = useState("");
  const [filter, setFilter]         = useState("All");
  const [tab, setTab]               = useState("Pending");
  const [toasts, setToasts]         = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [showLog, setShowLog]       = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [rejectModal, setRejectModal] = useState(null); // { id, student, event }
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading]       = useState(true);
  const [rowAnim, setRowAnim]       = useState({}); // id → "approve" | "reject"

  const isDark = theme === "dark";

  // ── Toast ─────────────────────────────────────────────────────────────────
  const addToast = useCallback((message, type = "approve") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  // ── Fetch achievements ────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    fetch("http://localhost:8080/api/achievements")
      .then(r => r.json())
      .then(data => {
        setSubmissions(data.map(a => ({
          id:       a.id,
          student:  a.studentName || "Unknown",
          event:    a.title,
          category: a.category,
          date:     a.date,
          status:   a.status || "Pending",
        })));
      })
      .catch(err => console.error("Fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  // ── Fetch activity log ────────────────────────────────────────────────────
  useEffect(() => {
    fetch("http://localhost:8080/api/activity-log")
      .then(r => r.json())
      .then(data => setActivityLog(data.reverse()))
      .catch(() => {});
  }, []);

  // ── Post to activity log ──────────────────────────────────────────────────
  const logAction = useCallback((action, student, event) => {
    const entry = {
      action,
      student,
      event,
      timestamp: new Date().toISOString(),
    };
    fetch("http://localhost:8080/api/activity-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    }).catch(() => {});
    setActivityLog(prev => [entry, ...prev]);
  }, []);

  // ── Approve ───────────────────────────────────────────────────────────────
  const handleApprove = useCallback((id) => {
    const sub = submissions.find(s => s.id === id);
    setRowAnim(prev => ({ ...prev, [id]: "approve" }));
    setTimeout(() => {
      fetch(`http://localhost:8080/api/achievements/${id}/approve`, { method: "PUT" })
        .then(() => {
          setSubmissions(prev =>
            prev.map(s => s.id === id ? { ...s, status: "Approved" } : s)
          );
          addToast(`Approved — ${sub?.student}'s ${sub?.event}`, "approve");
          logAction("Approved", sub?.student, sub?.event);
          setRowAnim(prev => { const n = { ...prev }; delete n[id]; return n; });
          setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        })
        .catch(err => console.error(err));
    }, 400);
  }, [submissions, addToast, logAction]);

  // ── Reject ────────────────────────────────────────────────────────────────
  const handleReject = useCallback((id) => {
    const sub = submissions.find(s => s.id === id);
    setRowAnim(prev => ({ ...prev, [id]: "reject" }));
    setTimeout(() => {
      fetch(`http://localhost:8080/api/achievements/${id}`, { method: "DELETE" })
        .then(() => {
          setSubmissions(prev => prev.filter(s => s.id !== id));
          addToast(`Rejected — ${sub?.student}'s ${sub?.event}`, "reject");
          logAction("Rejected", sub?.student, sub?.event);
          setRowAnim(prev => { const n = { ...prev }; delete n[id]; return n; });
          setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        })
        .catch(err => console.error(err));
    }, 400);
  }, [submissions, addToast, logAction]);

  // ── Bulk approve/reject ───────────────────────────────────────────────────
  const handleBulkApprove = () => {
    selectedIds.forEach(id => handleApprove(id));
    setSelectedIds(new Set());
  };
  const handleBulkReject = () => {
    selectedIds.forEach(id => handleReject(id));
    setSelectedIds(new Set());
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };
  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(s => s.id)));
    }
  };

  // ── Filtered rows ─────────────────────────────────────────────────────────
  const filtered = submissions.filter(s => {
    const matchTab =
      tab === "All" ? true :
      tab === "Pending" ? s.status === "Pending" :
      s.status === "Approved";
    const matchCat  = filter === "All" || s.category === filter;
    const matchSearch =
      s.student.toLowerCase().includes(search.toLowerCase()) ||
      s.event.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchCat && matchSearch;
  });

  // ── Stats ─────────────────────────────────────────────────────────────────
  const totalPending  = submissions.filter(s => s.status === "Pending").length;
  const totalApproved = submissions.filter(s => s.status === "Approved").length;
  const approvalRate  = submissions.length
    ? Math.round((totalApproved / submissions.length) * 100) : 0;

  // ── Leaderboard ───────────────────────────────────────────────────────────
  const leaderboard = (() => {
    const map = {};
    submissions
      .filter(s => s.status === "Approved")
      .forEach(s => { map[s.student] = (map[s.student] || 0) + 1; });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count], i) => ({ rank: i + 1, name, count }));
  })();

  // ── Category bar chart data ───────────────────────────────────────────────
  const categoryData = CATEGORIES.slice(1).map(cat => ({
    name: cat,
    Pending:  submissions.filter(s => s.category === cat && s.status === "Pending").length,
    Approved: submissions.filter(s => s.category === cat && s.status === "Approved").length,
  }));

  // ── Monthly line chart data ───────────────────────────────────────────────
  const monthlyData = (() => {
    const map = {};
    submissions.forEach(s => {
      if (!s.date) return;
      const month = s.date.slice(0, 7); // "2025-03"
      map[month] = (map[month] || 0) + 1;
    });
    return Object.entries(map)
      .sort()
      .slice(-8)
      .map(([month, count]) => ({ month: month.slice(5), count }));
  })();

  // ── Pie data ──────────────────────────────────────────────────────────────
  const pieData = [
    { name: "Approved", value: totalApproved },
    { name: "Pending",  value: totalPending  },
  ];

  // ── Canvas stars + comets ─────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    if (!isDark) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animRef.current);
      return () => window.removeEventListener("resize", resize);
    }

    const stars = Array.from({ length: 220 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.6 + 0.3,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      op: Math.random() * 0.7 + 0.2,
      opDir: Math.random() > 0.5 ? 1 : -1,
      opSpd: Math.random() * 0.005 + 0.002,
    }));

    const comets = [];
    let cometTimer = 0;
    const spawnComet = () => {
      const angle = (Math.random() * 35 + 15) * Math.PI / 180;
      const spd   = Math.random() * 7 + 9;
      comets.push({
        x: Math.random() * window.innerWidth * 0.55,
        y: Math.random() * window.innerHeight * 0.4,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        len: Math.random() * 180 + 100,
        w:   Math.random() * 1.6 + 0.6,
        life: 0,
        maxLife: Math.random() * 70 + 80,
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of stars) {
        s.x += s.vx; s.y += s.vy;
        s.op += s.opDir * s.opSpd;
        if (s.op >= 0.95) { s.op = 0.95; s.opDir = -1; }
        if (s.op <= 0.1)  { s.op = 0.1;  s.opDir =  1; }
        if (s.x < 0) s.x = canvas.width;
        if (s.x > canvas.width) s.x = 0;
        if (s.y < 0) s.y = canvas.height;
        if (s.y > canvas.height) s.y = 0;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.op})`;
        ctx.fill();
      }
      if (++cometTimer >= 100 && comets.length < 5) { spawnComet(); cometTimer = 0; }
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        c.x += c.vx; c.y += c.vy; c.life++;
        let fade = c.life < 12 ? c.life / 12
          : c.life > c.maxLife * 0.72 ? 1 - (c.life - c.maxLife * 0.72) / (c.maxLife * 0.28)
          : 1;
        fade = Math.max(0, Math.min(1, fade));
        const spd = Math.sqrt(c.vx * c.vx + c.vy * c.vy);
        const nx = c.vx / spd, ny = c.vy / spd;
        const tx = c.x - nx * c.len, ty = c.y - ny * c.len;
        const g = ctx.createLinearGradient(tx, ty, c.x, c.y);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.6, `rgba(180,220,255,${0.12 * fade})`);
        g.addColorStop(1, `rgba(255,255,255,${0.88 * fade})`);
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(c.x, c.y);
        ctx.strokeStyle = g; ctx.lineWidth = c.w; ctx.lineCap = "round"; ctx.stroke();
        const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 5);
        glow.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
        glow.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = glow; ctx.fill();
        if (c.life >= c.maxLife || c.x > canvas.width + 150 || c.y > canvas.height + 150)
          comets.splice(i, 1);
      }
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener("resize", resize); };
  }, [theme]);

  const rankEmoji = (r) => r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : `#${r}`;

  return (
    <div className={`page ${theme}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { width: 100%; height: 100%; font-family: 'Outfit', sans-serif; overflow-x: hidden; }

        .page { width: 100%; min-height: 100vh; position: relative; transition: background 0.5s, color 0.4s; }
        .dark {
          background: radial-gradient(ellipse at 18% 12%, #0d1b3e 0%, transparent 48%),
                      radial-gradient(ellipse at 82% 78%, #0a0020 0%, transparent 48%),
                      linear-gradient(160deg, #020817 0%, #050c1a 50%, #000000 100%);
          color: #e2e8f0;
        }
        .light { background: linear-gradient(135deg, #f0f4ff 0%, #e8eef8 50%, #f5f0ff 100%); color: #1e293b; }

        #space-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 0; transition: opacity 0.6s; }
        .container { max-width: 1280px; width: 93%; margin: 0 auto; padding: 28px 20px 60px; position: relative; z-index: 1; }

        /* Navbar */
        .navbar {
          display: flex; justify-content: space-between; align-items: center;
          padding: 13px 22px; border-radius: 14px; margin-bottom: 24px; backdrop-filter: blur(16px);
        }
        .dark .navbar { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); }
        .light .navbar { background: rgba(255,255,255,0.88); border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 14px rgba(0,0,0,0.06); }
        .nav-brand h3 { font-size: 1.15rem; font-weight: 700; }
        .dark .nav-brand h3 { color: #a5f3fc; }
        .light .nav-brand h3 { color: #1e40af; }
        .nav-actions { display: flex; align-items: center; gap: 8px; }

        /* Buttons */
        .btn {
          padding: 7px 14px; border-radius: 8px; border: none; cursor: pointer;
          font-size: 12px; font-weight: 600; font-family: 'Outfit', sans-serif;
          transition: all 0.18s ease; display: inline-flex; align-items: center; gap: 5px;
        }
        .btn:hover { transform: translateY(-1px); }
        .btn:active { transform: translateY(0); }
        .btn-toggle { background: rgba(139,92,246,0.18); color: #a78bfa; border: 1px solid rgba(139,92,246,0.3); }
        .btn-logout { background: rgba(248,113,113,0.15); color: #f87171; border: 1px solid rgba(248,113,113,0.25); }
        .btn-approve { background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.28); padding: 5px 11px; font-size: 11px; }
        .btn-approve:hover { background: rgba(52,211,153,0.28); }
        .btn-reject  { background: rgba(248,113,113,0.13); color: #f87171; border: 1px solid rgba(248,113,113,0.25); padding: 5px 11px; font-size: 11px; }
        .btn-reject:hover { background: rgba(248,113,113,0.25); }
        .btn-bulk-approve { background: linear-gradient(135deg,#34d399,#059669); color: white; border: none; }
        .btn-bulk-reject  { background: linear-gradient(135deg,#f87171,#dc2626); color: white; border: none; }
        .btn-log { background: rgba(251,191,36,0.15); color: #fbbf24; border: 1px solid rgba(251,191,36,0.25); }
        .btn-log:hover { background: rgba(251,191,36,0.25); }

        /* Stats grid */
        .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: 20px; }
        @media(max-width:800px){ .stats-grid { grid-template-columns: repeat(2,1fr); } }

        .stat-card {
          padding: 20px 22px; border-radius: 14px; backdrop-filter: blur(14px);
          position: relative; overflow: hidden; transition: transform 0.2s;
        }
        .stat-card:hover { transform: translateY(-2px); }
        .dark .stat-card  { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); }
        .light .stat-card { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }
        .stat-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px; }
        .dark .stat-label  { color: #64748b; }
        .light .stat-label { color: #94a3b8; }
        .stat-value { font-size: 2.2rem; font-weight: 700; font-family: 'JetBrains Mono', monospace; line-height: 1; }
        .stat-card:nth-child(1) .stat-value { color: #fbbf24; }
        .stat-card:nth-child(2) .stat-value { color: #34d399; }
        .stat-card:nth-child(3) .stat-value { color: #38bdf8; }
        .stat-card:nth-child(4) .stat-value { color: #a78bfa; }
        .stat-glow {
          position: absolute; width: 70px; height: 70px; border-radius: 50%;
          filter: blur(26px); right: 14px; top: 50%; transform: translateY(-50%); opacity: 0.14;
        }
        .stat-card:nth-child(1) .stat-glow { background: #fbbf24; }
        .stat-card:nth-child(2) .stat-glow { background: #34d399; }
        .stat-card:nth-child(3) .stat-glow { background: #38bdf8; }
        .stat-card:nth-child(4) .stat-glow { background: #a78bfa; }

        /* Charts row */
        .charts-row { display: grid; grid-template-columns: 1fr 1fr 320px; gap: 14px; margin-bottom: 18px; }
        @media(max-width:1100px){ .charts-row { grid-template-columns: 1fr 1fr; } }
        @media(max-width:700px) { .charts-row { grid-template-columns: 1fr; } }

        /* Panel (generic card) */
        .panel { border-radius: 14px; backdrop-filter: blur(12px); overflow: hidden; }
        .dark .panel  { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
        .light .panel { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }
        .panel-header {
          padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;
          font-size: 13px; font-weight: 600;
        }
        .dark .panel-header  { border-bottom: 1px solid rgba(255,255,255,0.06); }
        .light .panel-header { border-bottom: 1px solid rgba(0,0,0,0.06); }
        .panel-body { padding: 14px 18px; }

        /* Leaderboard */
        .leader-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 8px 0; font-size: 13px;
        }
        .dark  .leader-row:not(:last-child) { border-bottom: 1px solid rgba(255,255,255,0.05); }
        .light .leader-row:not(:last-child) { border-bottom: 1px solid #f1f5f9; }
        .leader-rank { font-size: 16px; width: 28px; }
        .leader-name { flex: 1; margin-left: 8px; font-weight: 500; }
        .leader-count {
          font-family: 'JetBrains Mono', monospace; font-size: 12px;
          padding: 2px 8px; border-radius: 10px;
          background: rgba(99,102,241,0.15); color: #818cf8;
        }

        /* Tabs + Controls */
        .controls-row { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
        .tabs { display: flex; gap: 4px; }
        .tab-btn {
          padding: 6px 14px; border-radius: 8px; border: none; cursor: pointer;
          font-size: 12px; font-weight: 600; font-family: 'Outfit', sans-serif;
          transition: all 0.18s;
        }
        .dark  .tab-btn { background: rgba(255,255,255,0.05); color: #64748b; }
        .light .tab-btn { background: #f1f5f9; color: #94a3b8; }
        .tab-btn.active { background: linear-gradient(135deg,#6366f1,#8b5cf6); color: white; }

        .search-box {
          flex: 1; min-width: 180px; padding: 7px 12px; border-radius: 8px;
          font-size: 13px; font-family: 'Outfit', sans-serif; outline: none;
        }
        .dark  .search-box { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #e2e8f0; }
        .dark  .search-box::placeholder { color: #334155; }
        .light .search-box { background: #f8fafc; border: 1px solid #e2e8f0; color: #1e293b; }

        .filter-select {
          padding: 7px 12px; border-radius: 8px; font-size: 12px;
          font-family: 'Outfit', sans-serif; outline: none; cursor: pointer;
        }
        .dark  .filter-select { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #e2e8f0; }
        .light .filter-select { background: #f8fafc; border: 1px solid #e2e8f0; color: #1e293b; }

        /* Table */
        .table-wrap { border-radius: 14px; overflow: hidden; }
        .dark  .table-wrap { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
        .light .table-wrap { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }

        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .dark  thead tr { background: rgba(255,255,255,0.03); }
        .light thead tr { background: #f8fafc; }
        th { padding: 10px 14px; text-align: left; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; }
        .dark  th { color: #475569; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .light th { color: #94a3b8; border-bottom: 1px solid #e2e8f0; }
        td { padding: 10px 14px; transition: background 0.15s; }
        .dark  tbody tr:not(:last-child) td { border-bottom: 1px solid rgba(255,255,255,0.04); }
        .light tbody tr:not(:last-child) td { border-bottom: 1px solid #f1f5f9; }

        /* Row animations */
        .row-approve { animation: flashGreen 0.4s ease forwards; }
        .row-reject  { animation: flashRed   0.4s ease forwards; }
        @keyframes flashGreen {
          0%   { background: transparent; }
          40%  { background: rgba(52,211,153,0.18); }
          100% { background: transparent; opacity: 0; transform: translateX(30px); }
        }
        @keyframes flashRed {
          0%   { background: transparent; }
          40%  { background: rgba(248,113,113,0.18); }
          100% { background: transparent; opacity: 0; transform: translateX(-30px); }
        }

        .badge { padding: 3px 8px; border-radius: 20px; font-size: 11px; font-weight: 600; display: inline-block; }
        .badge-approved { background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.25); }
        .badge-pending  { background: rgba(251,191,36,0.15);  color: #fbbf24; border: 1px solid rgba(251,191,36,0.25);  }

        input[type="checkbox"] { accent-color: #6366f1; width: 14px; height: 14px; cursor: pointer; }

        /* Bulk bar */
        .bulk-bar {
          display: flex; align-items: center; gap: 10px; padding: 10px 16px;
          border-radius: 10px; margin-bottom: 12px; font-size: 13px; font-weight: 500;
        }
        .dark  .bulk-bar { background: rgba(99,102,241,0.12); border: 1px solid rgba(99,102,241,0.25); color: #a78bfa; }
        .light .bulk-bar { background: rgba(99,102,241,0.07); border: 1px solid rgba(99,102,241,0.2);  color: #4f46e5; }

        /* Activity log */
        .log-panel { margin-top: 16px; }
        .log-entry {
          display: flex; align-items: flex-start; gap: 10px;
          padding: 9px 0; font-size: 12px;
        }
        .dark  .log-entry:not(:last-child) { border-bottom: 1px solid rgba(255,255,255,0.05); }
        .light .log-entry:not(:last-child) { border-bottom: 1px solid #f1f5f9; }
        .log-dot {
          width: 8px; height: 8px; border-radius: 50%; margin-top: 3px; flex-shrink: 0;
        }
        .log-dot-approve { background: #34d399; }
        .log-dot-reject  { background: #f87171; }
        .log-time { font-family: 'JetBrains Mono', monospace; font-size: 10px; opacity: 0.45; white-space: nowrap; }

        /* Approval ring */
        .ring-wrap { display: flex; align-items: center; justify-content: center; padding: 10px 0; }
        .ring-label { text-align: center; margin-top: 6px; font-size: 12px; }
        .dark  .ring-label { color: #64748b; }
        .light .ring-label { color: #94a3b8; }

        /* Empty */
        .empty { padding: 36px; text-align: center; font-size: 13px; }
        .dark  .empty { color: #334155; }
        .light .empty { color: #cbd5e1; }

        /* Spinner */
        .spinner {
          display: inline-block; width: 18px; height: 18px; border-radius: 50%;
          border: 2px solid rgba(99,102,241,0.2); border-top-color: #6366f1;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Footer */
        .footer { margin-top: 40px; text-align: center; font-size: 12px; font-family: 'JetBrains Mono', monospace; }
        .dark  .footer { color: #1e293b; }
        .light .footer { color: #cbd5e1; }

        /* Toast */
        @keyframes toastIn {
          from { opacity: 0; transform: translateY(10px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Tooltip overrides */
        .recharts-tooltip-wrapper { z-index: 100; }
      `}</style>

      <canvas ref={canvasRef} id="space-canvas" style={{ opacity: isDark ? 1 : 0 }} />
      <ToastContainer toasts={toasts} />

      <div className="container">

        {/* ── Navbar ── */}
        <div className="navbar">
          <div className="nav-brand"><h3>🛡️ Admin Dashboard</h3></div>
          <div className="nav-actions">
            <button className="btn btn-log" onClick={() => setShowLog(v => !v)}>
              📋 Activity Log
            </button>
            <button className="btn btn-toggle" onClick={() => setTheme(isDark ? "light" : "dark")}>
              {isDark ? "☀️ Light" : "🌙 Dark"}
            </button>
            <button className="btn btn-logout" onClick={() => (window.location.href = "/")}>
              Logout
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-glow" />
            <div className="stat-label">Pending</div>
            <div className="stat-value">{totalPending}</div>
          </div>
          <div className="stat-card">
            <div className="stat-glow" />
            <div className="stat-label">Approved</div>
            <div className="stat-value">{totalApproved}</div>
          </div>
          <div className="stat-card">
            <div className="stat-glow" />
            <div className="stat-label">Total Records</div>
            <div className="stat-value">{submissions.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-glow" />
            <div className="stat-label">Approval Rate</div>
            <div className="stat-value">{approvalRate}%</div>
          </div>
        </div>

        {/* ── Charts Row ── */}
        <div className="charts-row">

          {/* Bar chart */}
          <div className="panel">
            <div className="panel-header">📊 Submissions by Category</div>
            <div style={{ padding: "10px 8px 14px" }}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={categoryData} barSize={14}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "#f1f5f9"} />
                  <XAxis dataKey="name" tick={{ fill: isDark ? "#64748b" : "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: isDark ? "#64748b" : "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: isDark ? "#0f172a" : "#fff", border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e2e8f0", borderRadius: 8, fontSize: 12, color: isDark ? "#e2e8f0" : "#1e293b" }} />
                  <Bar dataKey="Pending"  fill="#fbbf24" radius={[4,4,0,0]} />
                  <Bar dataKey="Approved" fill="#34d399" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Line chart */}
          <div className="panel">
            <div className="panel-header">📈 Monthly Submissions</div>
            <div style={{ padding: "10px 8px 14px" }}>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "#f1f5f9"} />
                  <XAxis dataKey="month" tick={{ fill: isDark ? "#64748b" : "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: isDark ? "#64748b" : "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: isDark ? "#0f172a" : "#fff", border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e2e8f0", borderRadius: 8, fontSize: 12, color: isDark ? "#e2e8f0" : "#1e293b" }} />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: "#6366f1", r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Leaderboard */}
          <div className="panel">
            <div className="panel-header">🏆 Leaderboard <span style={{ fontSize: 11, opacity: 0.5 }}>top approved</span></div>
            <div className="panel-body">
              {leaderboard.length === 0 ? (
                <div style={{ textAlign: "center", padding: "20px 0", fontSize: 12, opacity: 0.4 }}>No approved records yet</div>
              ) : leaderboard.map(l => (
                <div key={l.name} className="leader-row">
                  <span className="leader-rank">{rankEmoji(l.rank)}</span>
                  <span className="leader-name">{l.name}</span>
                  <span className="leader-count">{l.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Controls ── */}
        <div className="controls-row">
          <div className="tabs">
            {TABS.map(t => (
              <button key={t} className={`tab-btn ${tab === t ? "active" : ""}`} onClick={() => { setTab(t); setSelectedIds(new Set()); }}>
                {t}
                <span style={{ marginLeft: 4, opacity: 0.6, fontSize: 10 }}>
                  {t === "Pending" ? totalPending : t === "Approved" ? totalApproved : submissions.length}
                </span>
              </button>
            ))}
          </div>
          <input className="search-box" placeholder="🔍 Search student or event…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={filter} onChange={e => setFilter(e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* ── Bulk bar ── */}
        {selectedIds.size > 0 && (
          <div className="bulk-bar">
            <span>{selectedIds.size} selected</span>
            <button className="btn btn-bulk-approve" onClick={handleBulkApprove}>✅ Approve All</button>
            <button className="btn btn-bulk-reject"  onClick={handleBulkReject}>❌ Reject All</button>
            <button className="btn" style={{ marginLeft: "auto", opacity: 0.5 }} onClick={() => setSelectedIds(new Set())}>Clear</button>
          </div>
        )}

        {/* ── Table ── */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th><input type="checkbox" checked={filtered.length > 0 && selectedIds.size === filtered.length} onChange={toggleSelectAll} /></th>
                <th>Student</th>
                <th>Event</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: 30 }}><div className="spinner" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7}><div className="empty">🎉 Nothing here — all clear!</div></td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className={rowAnim[s.id] === "approve" ? "row-approve" : rowAnim[s.id] === "reject" ? "row-reject" : ""}>
                  <td><input type="checkbox" checked={selectedIds.has(s.id)} onChange={() => toggleSelect(s.id)} /></td>
                  <td style={{ fontWeight: 500 }}>{s.student}</td>
                  <td>{s.event}</td>
                  <td>{s.category}</td>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{s.date}</td>
                  <td><span className={`badge ${s.status === "Approved" ? "badge-approved" : "badge-pending"}`}>{s.status}</span></td>
                  <td style={{ display: "flex", gap: 6 }}>
                    {s.status !== "Approved" && (
                      <button className="btn btn-approve" onClick={() => handleApprove(s.id)}>✅ Approve</button>
                    )}
                    <button className="btn btn-reject" onClick={() => handleReject(s.id)}>❌ Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Activity Log ── */}
        {showLog && (
          <div className="panel log-panel">
            <div className="panel-header">
              📋 Activity Log
              <span style={{ fontSize: 11, opacity: 0.4 }}>{activityLog.length} entries</span>
            </div>
            <div className="panel-body" style={{ maxHeight: 260, overflowY: "auto" }}>
              {activityLog.length === 0 ? (
                <div style={{ textAlign: "center", padding: "20px 0", fontSize: 12, opacity: 0.4 }}>No actions yet</div>
              ) : activityLog.map((log, i) => (
                <div key={i} className="log-entry">
                  <div className={`log-dot ${log.action === "Approved" ? "log-dot-approve" : "log-dot-reject"}`} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600 }}>{log.action}</span>
                    {" — "}{log.student}'s <em>{log.event}</em>
                  </div>
                  <div className="log-time">
                    {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="footer">🌌 AchieveTrack • Admin Panel 🚀</div>
      </div>
    </div>
  );
}