import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiCheck, FiCopy, FiMenu, FiMoon, FiSearch, FiSun, FiUsers, FiX } from "react-icons/fi";

import { RiMovie2Fill } from "react-icons/ri";

export function Wordmark() {
  return <span className="wordmark"><RiMovie2Fill aria-hidden="true" />CineTrack</span>;
}

const links = [["discover", "Discover"], ["diary", "Diary"], ["watchlist", "Watchlist"]];

export default function Navbar({ view, shared, onExitShared, profile, authUser, onAuth, onLogout, onCommunity, onSearch }) {
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("theme") !== "light");
  const menuRef = useRef(null);

  const landing = view === "discover" && !shared;
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", !landing && dark);
    root.classList.toggle("landing", landing);
  }, [landing, dark]);
  useEffect(() => {
    if (!menu) return;
    const outside = event => { if (!menuRef.current?.contains(event.target)) setMenu(false); };
    const escape = event => {
      if (event.key === "Escape") {
        setMenu(false);
        menuRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  async function share() {
    const url = new URL(window.location.pathname, window.location.origin);
    if (authUser?.username) url.searchParams.set("u", authUser.username);
    else {
      const bytes = new TextEncoder().encode(JSON.stringify(profile));
      url.searchParams.set("share", btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join("")));
    }
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      window.prompt("Copy your diary link", url.href);
    }
  }

  return <header className="site-header">
    <div className="page-width header-inner">
      <a href="#discover" aria-label="CineTrack home" onClick={shared ? onExitShared : undefined}><Wordmark /></a>
      {!shared && <nav aria-label="Main navigation" className="main-nav">
        {links.map(([id, label]) => {
          return <a key={id} href={`#${id}`} aria-current={view === id ? "page" : undefined}>{label}</a>;
        })}
      </nav>}
      <div className="header-actions">
        {shared ? <button className="sign-in" onClick={onExitShared}>Back to CineTrack</button> : <>
          <button className="icon-button search-toggle" onClick={onSearch} aria-label="Search films"><FiSearch /></button>
          {!authUser && <button className="sign-in" onClick={onAuth}>Sign in</button>}
        </>}
        <div className="menu-wrap" ref={menuRef}>
          <button className="icon-button" aria-label="More options" aria-expanded={menu} onClick={() => {setMenu(!menu); setCopied(false);}}>{menu ? <FiX /> : <FiMenu />}</button>
          {menu && <div className="site-menu">
            {!shared && profile && <button onClick={share}>{copied ? <FiCheck /> : <FiCopy />}{copied ? "Link copied" : "Share my diary"}</button>}
            <button onClick={() => {setMenu(false); onCommunity();}}><FiUsers />Community</button>
            {!landing && <button onClick={() => {localStorage.setItem("theme", dark ? "light" : "dark"); setDark(!dark); setMenu(false);}}>{dark ? <FiSun /> : <FiMoon />}{dark ? "Light" : "Dark"} appearance</button>}
            {authUser && <button onClick={() => { setMenu(false); onLogout(); }}>Sign out @{authUser.username}</button>}
          </div>}
        </div>
      </div>
    </div>
  </header>;
}
