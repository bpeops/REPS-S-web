import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BookOpen, Dumbbell, FlaskConical, House, Info, Moon, Stethoscope, Sun } from "lucide-react";
import { useData } from "./data.jsx";
import Overview from "./pages/Overview.jsx";
import Clinician from "./pages/Clinician.jsx";
import Researcher from "./pages/Researcher.jsx";
import Trainer from "./pages/Trainer.jsx";
import About from "./pages/About.jsx";

const NAV = [
  ["/", "Overview", House], ["/clinician", "Clinician", Stethoscope], ["/researcher", "Researcher", FlaskConical],
  ["/trainer", "Trainer", Dumbbell], ["/about", "About", Info],
];

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("reps-s-theme", theme); } catch { /* private mode: theme just isn't remembered */ }
  }, [theme]);
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" className="icon-button" onClick={() => setTheme(next)}
            aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <Icon className="icon" aria-hidden="true" />
    </button>
  );
}

// Brand mark: four rising bars in the threshold ramp (SWC 0.2 → MDC 95).
function BrandMark() {
  return (
    <span className="brand__mark" aria-hidden="true">
      {[["swc02", 7], ["swc05", 11], ["mcid", 14], ["mdc95", 18]].map(([k, h]) => (
        <i key={k} className={`thr-${k}`} style={{ height: h }} />
      ))}
    </span>
  );
}

function Footer() {
  const { meta } = useData();
  return (
    <footer className="footer">
      <span>REPS-S · Resistance Exercise Performance and Size Standards</span>
      <span>Data exported {meta.generated.slice(0, 10)} · strength v{meta.versions.strength.analysis} · size v{meta.versions.size.analysis}</span>
      <a href="REPS-S_User_Guide.pdf" target="_blank" rel="noopener">User guide (PDF)</a>
    </footer>
  );
}

export default function App() {
  const { pathname } = useLocation();
  // Braces matter: newer Chrome returns a Promise from scrollTo(), and an
  // effect must return nothing or a cleanup function.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <header className="topbar">
        <NavLink to="/" className="brand"><BrandMark />REPS-S <span className="beta">beta</span></NavLink>
        <nav className="nav segmented" aria-label="Main">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === "/"} aria-label={label}><Icon className="icon" aria-hidden="true" /><span className="nav__label">{label}</span></NavLink>
          ))}
        </nav>
        <div className="header-actions">
          <a className="icon-button" href="REPS-S_User_Guide.pdf" target="_blank" rel="noopener"
             aria-label="User guide (PDF)" title="User guide (PDF)"><BookOpen className="icon" aria-hidden="true" /></a>
          <ThemeToggle />
        </div>
      </header>
      {/* key: replays the short enter animation on every page change */}
      <main className="page page-enter" key={pathname}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/clinician" element={<Clinician />} />
          <Route path="/researcher" element={<Researcher />} />
          <Route path="/trainer" element={<Trainer />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
