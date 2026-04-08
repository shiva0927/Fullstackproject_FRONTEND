import React, { useEffect, useRef, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = ["#00c6ff", "#a78bfa", "#34d399", "#f59e0b", "#f87171"];

export default function StudentDashboard() {
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const [theme, setTheme] = useState("dark");
  const [showModal, setShowModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    event: "",
    title: "",
    category: "Technical",
    date: "",
  });

  // ✅ Safe user read from localStorage
  const getUser = () => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : { username: "Student" };
    } catch {
      return { username: "Student" };
    }
  };
  const user = getUser();

  // ✅ Derived stats
  const total = records.length;
  const pending = records.filter((r) => r.status === "Pending").length;
  const approved = records.filter((r) => r.status === "Approved").length;

  const getTopCategory = () => {
    if (records.length === 0) return "—";
    const count = {};
    records.forEach((r) => (count[r.category] = (count[r.category] || 0) + 1));
    return Object.keys(count).reduce((a, b) => (count[a] > count[b] ? a : b));
  };

  const getChartData = () => {
    const map = {};
    records.forEach((r) => { map[r.category] = (map[r.category] || 0) + 1; });
    return Object.keys(map).map((key) => ({ name: key, value: map[key] }));
  };

  // ✅ Fetch achievements from backend
  useEffect(() => {
    setLoading(true);
    fetch("http://localhost:8080/api/achievements")
      .then((res) => res.json())
      .then((data) => {
        const formatted = data.map((a) => ({
          id: a.id,
          event: a.title,
          title: a.title,
          category: a.category,
          date: a.date,
          status: a.status || "Pending",
        }));
        setRecords(formatted);
      })
      .catch((err) => console.error("Fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  // 🌌 Canvas: Moving Stars + Comets
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    if (theme !== "dark") {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animFrameRef.current);
      return () => window.removeEventListener("resize", resize);
    }

    // ⭐ Moving stars
    const NUM_STARS = 220;
    const stars = Array.from({ length: NUM_STARS }, () => {
      const size = Math.random() * 1.8 + 0.3;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: size,
        speedX: (Math.random() - 0.5) * 0.15,
        speedY: (Math.random() - 0.5) * 0.15,
        opacity: Math.random() * 0.7 + 0.2,
        opacityDir: Math.random() > 0.5 ? 1 : -1,
        opacitySpeed: Math.random() * 0.006 + 0.002,
      };
    });

    // ☄️ Comets
    const MAX_COMETS = 5;
    const comets = [];
    let cometTimer = 0;
    const COMET_INTERVAL = 100;

    const spawnComet = () => {
      const angleDeg = Math.random() * 35 + 15; // 15–50 degrees downward-right
      const angle = angleDeg * (Math.PI / 180);
      const speed = Math.random() * 7 + 9;
      const length = Math.random() * 180 + 100;
      const maxLife = Math.random() * 70 + 80;
      const colors = ["#ffffff", "#a5f3fc", "#c4b5fd", "#86efac", "#fde68a"];
      comets.push({
        x: Math.random() * window.innerWidth * 0.55,
        y: Math.random() * window.innerHeight * 0.45,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length,
        width: Math.random() * 1.6 + 0.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife,
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // ── Draw moving stars ──
      for (const s of stars) {
        s.x += s.speedX;
        s.y += s.speedY;
        s.opacity += s.opacityDir * s.opacitySpeed;
        if (s.opacity >= 0.95) { s.opacity = 0.95; s.opacityDir = -1; }
        if (s.opacity <= 0.1)  { s.opacity = 0.1;  s.opacityDir =  1; }

        // Wrap edges
        if (s.x < 0) s.x = canvas.width;
        if (s.x > canvas.width) s.x = 0;
        if (s.y < 0) s.y = canvas.height;
        if (s.y > canvas.height) s.y = 0;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${s.opacity})`;
        ctx.fill();
      }

      // ── Spawn comets ──
      cometTimer++;
      if (cometTimer >= COMET_INTERVAL && comets.length < MAX_COMETS) {
        spawnComet();
        cometTimer = 0;
      }

      // ── Draw comets ──
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        c.x += c.vx;
        c.y += c.vy;
        c.life++;

        // Fade in at start, fade out near end
        let fade;
        if (c.life < 12) {
          fade = c.life / 12;
        } else if (c.life > c.maxLife * 0.72) {
          fade = 1 - (c.life - c.maxLife * 0.72) / (c.maxLife * 0.28);
        } else {
          fade = 1;
        }
        fade = Math.max(0, Math.min(1, fade));

        // Normalize velocity
        const speed = Math.sqrt(c.vx * c.vx + c.vy * c.vy);
        const nx = c.vx / speed;
        const ny = c.vy / speed;

        const tailX = c.x - nx * c.length;
        const tailY = c.y - ny * c.length;

        // Tail gradient (transparent → bright)
        const grad = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
        grad.addColorStop(0, `rgba(255,255,255,0)`);
        grad.addColorStop(0.55, `rgba(180,220,255,${0.12 * fade})`);
        grad.addColorStop(1, `rgba(255,255,255,${0.88 * fade})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(c.x, c.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = c.width;
        ctx.lineCap = "round";
        ctx.stroke();

        // Bright glowing head
        const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 5);
        glow.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
        glow.addColorStop(0.5, `rgba(200,230,255,${0.4 * fade})`);
        glow.addColorStop(1, `rgba(255,255,255,0)`);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Remove if off screen or expired
        if (
          c.life >= c.maxLife ||
          c.x > canvas.width + 150 ||
          c.y > canvas.height + 150
        ) {
          comets.splice(i, 1);
        }
      }

      animFrameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [theme]);

  // ✅ Add achievement → backend
  const handleAdd = () => {
    if (!formData.event || !formData.title || !formData.date) return;
    fetch("http://localhost:8080/api/achievements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentName: user.username,
        title: formData.title,
        category: formData.category,
        date: formData.date,
        status: "Pending",
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        const newRecord = {
          id: data.id,
          event: formData.event,
          title: data.title,
          category: data.category,
          date: data.date,
          status: data.status || "Pending",
        };
        setRecords((prev) => [newRecord, ...prev]);
        setSuccessMsg("Achievement Added Successfully 🚀");
        setTimeout(() => { setShowModal(false); setSuccessMsg(""); }, 1400);
        setFormData({ event: "", title: "", category: "Technical", date: "" });
      })
      .catch((err) => console.error("Add error:", err));
  };

  // ✅ Delete → backend
  const handleDelete = (record, index) => {
    if (record.id) {
      fetch(`http://localhost:8080/api/achievements/${record.id}`, { method: "DELETE" })
        .catch((err) => console.error("Delete error:", err));
    }
    setRecords((prev) => prev.filter((_, i) => i !== index));
  };

  const isDark = theme === "dark";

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
        .light {
          background: linear-gradient(135deg, #f0f4ff 0%, #e8eef8 50%, #f5f0ff 100%);
          color: #1e293b;
        }

        /* Canvas */
        #space-canvas {
          position: fixed; inset: 0; pointer-events: none; z-index: 0;
          transition: opacity 0.6s;
        }

        .container { max-width: 1200px; width: 92%; margin: 0 auto; padding: 30px 20px 60px; position: relative; z-index: 1; }

        /* Navbar */
        .navbar {
          display: flex; justify-content: space-between; align-items: center;
          padding: 14px 22px; border-radius: 14px; margin-bottom: 28px;
          backdrop-filter: blur(16px);
        }
        .dark .navbar { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); }
        .light .navbar { background: rgba(255,255,255,0.88); border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 14px rgba(0,0,0,0.06); }

        .nav-brand { display: flex; align-items: center; gap: 10px; }
        .nav-brand h3 { font-size: 1.2rem; font-weight: 700; letter-spacing: -0.3px; }
        .dark .nav-brand h3 { color: #a5f3fc; }
        .light .nav-brand h3 { color: #1e40af; }

        .nav-user {
          font-size: 12px; font-weight: 500; font-family: 'JetBrains Mono', monospace;
          padding: 4px 10px; border-radius: 20px;
        }
        .dark .nav-user { background: rgba(165,243,252,0.1); color: #a5f3fc; border: 1px solid rgba(165,243,252,0.2); }
        .light .nav-user { background: rgba(30,64,175,0.07); color: #1e40af; border: 1px solid rgba(30,64,175,0.15); }

        .nav-actions { display: flex; align-items: center; gap: 8px; }

        .btn {
          padding: 8px 16px; border-radius: 8px; border: none; cursor: pointer;
          font-size: 13px; font-weight: 600; font-family: 'Outfit', sans-serif;
          transition: all 0.2s ease; display: inline-flex; align-items: center; gap: 6px;
        }
        .btn:hover { transform: translateY(-1px); }
        .btn:active { transform: translateY(0); }

        .toggle-btn { background: rgba(139,92,246,0.18); color: #a78bfa; border: 1px solid rgba(139,92,246,0.3); }
        .toggle-btn:hover { background: rgba(139,92,246,0.28); }
        .logout-btn { background: rgba(248,113,113,0.15); color: #f87171; border: 1px solid rgba(248,113,113,0.25); }
        .logout-btn:hover { background: rgba(248,113,113,0.25); }
        .add-btn {
          background: linear-gradient(135deg, #0ea5e9, #6366f1);
          color: white; border: none; padding: 10px 20px; font-size: 14px;
          box-shadow: 0 4px 14px rgba(99,102,241,0.35); margin-bottom: 24px;
        }
        .add-btn:hover { box-shadow: 0 6px 20px rgba(99,102,241,0.5); }
        .delete-btn {
          background: rgba(248,113,113,0.12); color: #f87171;
          border: 1px solid rgba(248,113,113,0.25);
          padding: 4px 10px; font-size: 11px; border-radius: 6px;
        }
        .delete-btn:hover { background: rgba(248,113,113,0.25); }

        /* Stats */
        .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 20px; }
        @media (max-width: 640px) { .stats-grid { grid-template-columns: 1fr; } }

        .stat-card {
          padding: 22px 24px; border-radius: 14px; backdrop-filter: blur(14px);
          position: relative; overflow: hidden; transition: transform 0.2s;
        }
        .stat-card:hover { transform: translateY(-3px); }
        .dark .stat-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); }
        .light .stat-card { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }

        .stat-label { font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px; }
        .dark .stat-label { color: #64748b; }
        .light .stat-label { color: #94a3b8; }

        .stat-value { font-size: 2.4rem; font-weight: 700; font-family: 'JetBrains Mono', monospace; line-height: 1; }
        .stat-card:nth-child(1) .stat-value { color: #38bdf8; }
        .stat-card:nth-child(2) .stat-value { color: #fbbf24; }
        .stat-card:nth-child(3) .stat-value { color: #34d399; }

        .stat-glow {
          position: absolute; width: 80px; height: 80px; border-radius: 50%;
          filter: blur(28px); right: 16px; top: 50%; transform: translateY(-50%); opacity: 0.15;
        }
        .stat-card:nth-child(1) .stat-glow { background: #38bdf8; }
        .stat-card:nth-child(2) .stat-glow { background: #fbbf24; }
        .stat-card:nth-child(3) .stat-glow { background: #34d399; }

        /* Layout */
        .bottom-grid { display: grid; grid-template-columns: 1fr 340px; gap: 16px; }
        @media (max-width: 900px) { .bottom-grid { grid-template-columns: 1fr; } }

        /* Table Card */
        .table-card { border-radius: 14px; overflow: hidden; backdrop-filter: blur(12px); }
        .dark .table-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
        .light .table-card { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }

        .card-header {
          padding: 16px 20px; display: flex; justify-content: space-between; align-items: center;
        }
        .dark .card-header { border-bottom: 1px solid rgba(255,255,255,0.06); }
        .light .card-header { border-bottom: 1px solid rgba(0,0,0,0.06); }
        .card-title { font-size: 14px; font-weight: 600; letter-spacing: 0.3px; }

        .record-count {
          font-size: 11px; font-family: 'JetBrains Mono', monospace;
          padding: 3px 8px; border-radius: 10px;
        }
        .dark .record-count { background: rgba(255,255,255,0.06); color: #64748b; }
        .light .record-count { background: #f1f5f9; color: #94a3b8; }

        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .dark thead tr { background: rgba(255,255,255,0.03); }
        .light thead tr { background: #f8fafc; }
        th { padding: 10px 16px; text-align: left; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.7px; }
        .dark th { color: #475569; }
        .light th { color: #94a3b8; }
        td { padding: 11px 16px; }
        .dark tr:not(:last-child) td { border-bottom: 1px solid rgba(255,255,255,0.04); }
        .light tr:not(:last-child) td { border-bottom: 1px solid #f1f5f9; }
        .dark tbody tr:hover td { background: rgba(255,255,255,0.02); }
        .light tbody tr:hover td { background: #f8fafc; }

        .badge { padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 600; display: inline-block; letter-spacing: 0.3px; }
        .approved { background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.25); }
        .pending { background: rgba(251,191,36,0.15); color: #fbbf24; border: 1px solid rgba(251,191,36,0.25); }

        .empty-state { padding: 40px; text-align: center; }
        .dark .empty-state { color: #334155; }
        .light .empty-state { color: #cbd5e1; }
        .empty-state p { font-size: 14px; margin-top: 8px; }

        .loading-row td { text-align: center; padding: 30px; }
        .spinner {
          display: inline-block; width: 20px; height: 20px; border-radius: 50%;
          border: 2px solid rgba(99,102,241,0.2); border-top-color: #6366f1;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Chart Card */
        .chart-card { border-radius: 14px; backdrop-filter: blur(12px); padding-bottom: 16px; }
        .dark .chart-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
        .light .chart-card { background: white; border: 1px solid rgba(0,0,0,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }
        .chart-empty { padding: 60px 20px; text-align: center; font-size: 13px; }
        .dark .chart-empty { color: #334155; }
        .light .chart-empty { color: #cbd5e1; }

        /* Modal */
        .modal-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.72);
          display: flex; justify-content: center; align-items: center; z-index: 1000;
          backdrop-filter: blur(6px); padding: 20px;
        }
        .modal-box {
          width: 100%; max-width: 480px; border-radius: 18px; padding: 32px;
          animation: modalIn 0.25s ease;
        }
        .dark .modal-box {
          background: linear-gradient(135deg, #0f172a, #1e1b4b);
          border: 1px solid rgba(139,92,246,0.2);
          box-shadow: 0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04);
        }
        .light .modal-box {
          background: white; border: 1px solid rgba(0,0,0,0.1);
          box-shadow: 0 24px 60px rgba(0,0,0,0.15);
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(16px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)  scale(1);    }
        }
        .modal-title { font-size: 1.2rem; font-weight: 700; margin-bottom: 22px; }

        .form-group { margin-bottom: 14px; }
        .form-label { display: block; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 6px; }
        .dark .form-label { color: #64748b; }
        .light .form-label { color: #94a3b8; }

        .form-input {
          width: 100%; padding: 10px 13px; border-radius: 9px; font-size: 13px;
          font-family: 'Outfit', sans-serif; outline: none; transition: border-color 0.2s;
        }
        .dark .form-input { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #d5dbe4; }
        .dark .form-input:focus { border-color: rgba(139,92,246,0.5); }
        .dark .form-input::placeholder { color: #334155; }
        .light .form-input { background: #d6dee7; border: 1px solid #000408; color: #1e293b; }
        .light .form-input:focus { border-color: #818cf8; }

        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 22px; }
        .submit-btn {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white; border: none; box-shadow: 0 4px 14px rgba(99,102,241,0.4);
        }
        .submit-btn:hover { box-shadow: 0 6px 18px rgba(99,102,241,0.55); }

        .success-msg {
          margin-top: 14px; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600;
          background: rgba(52,211,153,0.12); color: #34d399; border: 1px solid rgba(52,211,153,0.2);
          text-align: center;
        }

        .footer { margin-top: 40px; text-align: center; font-size: 12px; font-family: 'JetBrains Mono', monospace; }
        .dark .footer { color: #1e293b; }
        .light .footer { color: #cbd5e1; }
      `}</style>

      {/* 🌌 Canvas — moving stars + comets */}
      <canvas
        ref={canvasRef}
        id="space-canvas"
        style={{ opacity: isDark ? 1 : 0 }}
      />

      <div className="container">
        {/* Navbar */}
        <div className="navbar">
          <div className="nav-brand">
            <h3>🌌 AchieveTrack</h3>
            <span className="nav-user">@{user.username}</span>
          </div>
          <div className="nav-actions">
            <button className="btn toggle-btn" onClick={() => setTheme(isDark ? "light" : "dark")}>
              {isDark ? "☀️ Light" : "🌙 Dark"}
            </button>
            <button className="btn logout-btn" onClick={() => (window.location.href = "/")}>
              Logout
            </button>
          </div>
        </div>

        {/* Add Button */}
        <button className="btn add-btn" onClick={() => setShowModal(true)}>
          ➕ Add Achievement
        </button>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-glow"></div>
            <div className="stat-label">Total Achievements</div>
            <div className="stat-value">{total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-glow"></div>
            <div className="stat-label">Pending Approval</div>
            <div className="stat-value">{pending}</div>
          </div>
          <div className="stat-card">
            <div className="stat-glow"></div>
            <div className="stat-label">Top Category</div>
            <div className="stat-value" style={{ fontSize: "1.4rem", paddingTop: "6px" }}>{getTopCategory()}</div>
          </div>
        </div>

        {/* Table + Chart */}
        <div className="bottom-grid">
          {/* Records Table */}
          <div className="table-card">
            <div className="card-header">
              <span className="card-title">📋 My Records</span>
              <span className="record-count">{total} entries</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Event</th><th>Category</th><th>Title</th>
                  <th>Date</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr className="loading-row"><td colSpan={6}><div className="spinner"></div></td></tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">
                        <div style={{ fontSize: "2rem" }}>🏆</div>
                        <p>No achievements yet. Add your first one!</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  records.map((r, i) => (
                    <tr key={r.id ?? i}>
                      <td>{r.event}</td>
                      <td>{r.category}</td>
                      <td>{r.title}</td>
                      <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>{r.date}</td>
                      <td>
                        <span className={`badge ${r.status === "Approved" ? "approved" : "pending"}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <button className="btn delete-btn" onClick={() => handleDelete(r, i)}>Delete</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pie Chart */}
          <div className="chart-card">
            <div className="card-header">
              <span className="card-title">📊 By Category</span>
              <span className="record-count">{approved} approved</span>
            </div>
            {getChartData().length === 0 ? (
              <div className="chart-empty">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={getChartData()}
                    cx="50%" cy="50%"
                    innerRadius={60} outerRadius={95}
                    paddingAngle={4} dataKey="value"
                  >
                    {getChartData().map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: isDark ? "#0f172a" : "#ffffff",
                      border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e2e8f0",
                      borderRadius: "8px", color: isDark ? "#e2e8f0" : "#1e293b", fontSize: "13px",
                    }}
                  />
                  <Legend
                    iconType="circle" iconSize={8}
                    formatter={(value) => (
                      <span style={{ color: isDark ? "#94a3b8" : "#64748b", fontSize: "12px" }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="footer">© 2026 AchieveTrack • Empowering Student Excellence 🚀</div>
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <div className="modal-title">🏅 Add Achievement</div>

            <div className="form-group">
              <label className="form-label">Event Name</label>
              <input className="form-input" placeholder="e.g. Hackathon 2026"
                value={formData.event} onChange={(e) => setFormData({ ...formData, event: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Title / Position</label>
              <input className="form-input" placeholder="e.g. 1st Place Winner"
                value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                <option>Technical</option>
                <option>Cultural</option>
                <option>Sports</option>
                <option>Volunteering</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input className="form-input" type="date" value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
            </div>

            <div className="modal-actions">
              <button className="btn logout-btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn submit-btn" onClick={handleAdd}>Submit</button>
            </div>
            {successMsg && <div className="success-msg">{successMsg}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
