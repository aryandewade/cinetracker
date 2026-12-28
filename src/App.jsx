import { useCallback, useEffect, useState } from "react";
import Dashboard from "./pages/Dashboard";
import AuthModal from "./components/AuthModal";
import CommunityModal from "./components/CommunityModal";
import { getCurrentUser, logoutUser } from "./api/auth";
import { saveMediaItem, deleteMediaItem, syncLocalMedia, fetchUserProfile } from "./api/media";
import { getToken } from "./api/client";

import Discover from "./pages/Discover";
import Navbar from "./components/Navbar";
import SearchBar from "./components/SearchBar";
import AddModal from "./components/AddModal";
import useModalA11y, { backdropClick } from "./hooks/useModalA11y";
import { FiX } from "react-icons/fi";
import { Analytics } from "@vercel/analytics/react";
import "./App.css";

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value.filter(item => item && typeof item === "object") : [];
  } catch {
    return [];
  }
}

function currentView() {
  const hash = window.location.hash.slice(1);
  return ["diary", "watchlist"].includes(hash) ? hash : "discover";
}

function SearchDialog({ onClose, onSelect }) {
  const ref = useModalA11y({onClose});
  return <div ref={ref} className="cinema-backdrop" role="dialog" aria-modal="true" aria-labelledby="search-title" tabIndex={-1} onClick={backdropClick(onClose)}>
    <section className="search-panel">
      <button className="dialog-close icon-button" aria-label="Close search" onClick={onClose}><FiX /></button>
      <h2 className="search-heading" id="search-title">Find a film</h2>
      <SearchBar onSelect={onSelect} suggestions />
    </section>
  </div>;
}

export default function App() {
  const [view, setView] = useState(currentView);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    function navigate() {
      setView(currentView());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const [authUser, setAuthUser] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [sharedProfile, setSharedProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);

  const loadGuestProfiles = useCallback(() => {
    let savedProfiles = readList("cineTrack_profiles").map(profile => ({...profile, data: Array.isArray(profile.data) ? profile.data : []}));
    const legacyData = readList("cineTrack");

    if (!savedProfiles || savedProfiles.length === 0) {
      const initialData = legacyData && legacyData.length > 0 ? legacyData : [];
      const guestProfile = {
        id: "profile-guest",
        name: "Guest User",
        avatar: "🍿",
        avatarBg: "from-red-500 to-amber-500 text-white",
        bio: "Local watchlist & reviews collection.",
        data: initialData,
      };
      savedProfiles = [guestProfile];
      localStorage.setItem("cineTrack_profiles", JSON.stringify(savedProfiles));
    }

    setProfiles(savedProfiles);
    setActiveProfile(savedProfiles[0]);
  }, []);

  useEffect(() => {
    const initApp = async () => {
      try {
        const params = new URLSearchParams(window.location.search);

        // 1. Check for Direct Username share URL (?u=username or ?user=username)
        const usernameParam = params.get("u") || params.get("user");
        if (usernameParam) {
          try {
            const res = await fetchUserProfile(usernameParam);
            if (res && res.user) {
              setSharedProfile({
                ...res.user,
                data: res.data || []
              });
              setIsLoading(false);
              return;
            }
          } catch (e) {
            console.error("Failed to load user profile from URL parameter:", e);
          }
        }

        // 2. Check for self-contained Base64 share parameter (?share=...)
        const shareData = params.get("share");
        if (shareData) {
          try {
            const bytes = Uint8Array.from(atob(shareData.replace(/ /g, "+")), char => char.charCodeAt(0));
            const decodedText = new TextDecoder().decode(bytes);
            const decoded = JSON.parse(decodedText.startsWith("%") ? decodeURIComponent(decodedText) : decodedText);
            if (decoded && (decoded.name || decoded.username)) {
              setSharedProfile({...decoded, data: Array.isArray(decoded.data) ? decoded.data.filter(Boolean) : []});
              setIsLoading(false);
              return;
            }
          } catch (e) {
            console.error("Failed to decode share parameter:", e);
          }
        }

        // 3. Check for active authenticated user session
        const token = getToken();
        if (token) {
          try {
            const res = await getCurrentUser();
            if (res && res.user) {
              setAuthUser(res.user);
              const remoteMedia = res.data || [];

              // Check for cached user data in local storage
              const cachedMedia = readList(`cineTrack_cache_${res.user.id}`);

              // Check for legacy or guest local data to sync
              const localProfiles = readList("cineTrack_profiles");
              const legacyData = readList("cineTrack");
              let itemsToSync = [];

              if (localProfiles.length > 0) {
                localProfiles.forEach(p => {
                  if (Array.isArray(p.data)) itemsToSync.push(...p.data);
                });
              } else if (legacyData.length > 0) {
                itemsToSync = legacyData;
              }

              // Deduplicate itemsToSync against remote items
              itemsToSync = itemsToSync.filter(item => !remoteMedia.some(rm => rm.id === item.id));

              let finalMedia = remoteMedia.length > 0 ? remoteMedia : (cachedMedia || []);

              if (itemsToSync.length > 0) {
                try {
                  const syncRes = await syncLocalMedia(itemsToSync);
                  if (syncRes && syncRes.data && syncRes.data.length > 0) {
                    // Merge without duplicating
                    const existingIds = new Set(finalMedia.map(m => m.id));
                    const newItems = syncRes.data.filter(m => !existingIds.has(m.id));
                    finalMedia = [...finalMedia, ...newItems];
                    localStorage.removeItem("cineTrack_profiles");
                    localStorage.removeItem("cineTrack");
                  }
                } catch (syncErr) {
                  console.error("Failed auto-syncing local media:", syncErr);
                }
              }

              // Save refreshed media to local cache
              localStorage.setItem(`cineTrack_cache_${res.user.id}`, JSON.stringify(finalMedia));

              const profileObj = {
                id: res.user.id,
                username: res.user.username,
                name: res.user.name || res.user.username,
                avatar: res.user.avatar || "🍿",
                avatarBg: res.user.avatarBg || "from-red-500 to-amber-500 text-white",
                bio: res.user.bio || "",
                data: finalMedia,
              };

              setActiveProfile(profileObj);
              setProfiles([profileObj]);
              setIsLoading(false);
              return;
            }
          } catch (e) {
            console.warn("Stored token invalid or fetch error, falling back to guest:", e);
            logoutUser();
          }
        }

        // 4. Fallback to Guest/Local storage mode
        loadGuestProfiles();
      } catch (err) {
        console.error("Critical init error:", err);
        loadGuestProfiles();
      } finally {
        setIsLoading(false);
      }
    };

    let mounted = true;
    Promise.resolve().then(() => { if (mounted) initApp(); });
    return () => { mounted = false; };
  }, [loadGuestProfiles]);

  const handleAuthSuccess = async (user) => {
    if (!user || !user.id) {
      setIsLoading(false);
      return;
    }
    setAuthUser(user);
    setIsLoading(true);
    try {
      const res = await getCurrentUser();
      let userMedia = (res && res.data && res.data.length > 0) ? res.data : [];

      // Check local cache if remote was empty
      if (userMedia.length === 0) {
        const cached = readList(`cineTrack_cache_${user.id}`);
        if (cached && cached.length > 0) {
          userMedia = cached;
        }
      }

      // If active guest had local items, sync them to the database
      if (activeProfile && activeProfile.data && activeProfile.data.length > 0) {
        const existingIds = new Set(userMedia.map(m => m.id));
        const unmergedItems = activeProfile.data.filter(m => !existingIds.has(m.id));

        if (unmergedItems.length > 0) {
          try {
            const syncRes = await syncLocalMedia(unmergedItems);
            if (syncRes && syncRes.data) {
              const newlySynced = syncRes.data.filter(m => !existingIds.has(m.id));
              userMedia = [...userMedia, ...newlySynced];
            }
          } catch (e) {
            console.error("Error syncing media after auth:", e);
            // Even if sync failed over network, retain in local state
            userMedia = [...userMedia, ...unmergedItems];
          }
        }
      }

      // Persist to user cache
      localStorage.setItem(`cineTrack_cache_${user.id}`, JSON.stringify(userMedia));

      const profileObj = {
        id: user.id,
        username: user.username,
        name: user.name || user.username,
        avatar: user.avatar || "🍿",
        avatarBg: user.avatarBg || "from-red-500 to-amber-500 text-white",
        bio: user.bio || "",
        data: userMedia,
      };

      setActiveProfile(profileObj);
      setProfiles([profileObj]);
      localStorage.removeItem("cineTrack_profiles");
      localStorage.removeItem("cineTrack");
    } catch (e) {
      console.error("Error setting up authenticated profile:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfileData = async (updatedData) => {
    if (!activeProfile) return;

    const updatedProfile = { ...activeProfile, data: updatedData };
    setActiveProfile(updatedProfile);

    if (authUser) {
      // Optimistically update per-user cache
      localStorage.setItem(`cineTrack_cache_${authUser.id}`, JSON.stringify(updatedData));

      const oldData = activeProfile.data || [];

      for (const item of updatedData) {
        const oldItem = oldData.find((i) => i.id === item.id);
        if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(item)) {
          try {
            await saveMediaItem(item);
          } catch (e) {
            console.error("Failed to save media to Supabase:", e);
          }
        }
      }

      for (const item of oldData) {
        if (!updatedData.some((i) => i.id === item.id)) {
          try {
            await deleteMediaItem(item);
          } catch (e) {
            console.error("Failed to delete media from Supabase:", e);
          }
        }
      }
    } else {
      const updatedProfiles = profiles.map((p) =>
        p.id === activeProfile.id ? updatedProfile : p
      );
      setProfiles(updatedProfiles);
      localStorage.setItem("cineTrack_profiles", JSON.stringify(updatedProfiles));
    }
  };

  const handleLogout = () => {
    logoutUser();
    setAuthUser(null);
    loadGuestProfiles();
  };

  const handleExitSharedView = () => {
    if (!activeProfile) {
      window.location.replace(window.location.pathname + "#discover");
      return;
    }
    setSharedProfile(null);
    window.location.hash = "discover";
  };

  function selectFilm(item) {
    setSearchOpen(false);
    const id = item.id || item.imdbID;
    const existing = activeProfile?.data.find(entry => entry.id === id);
    setSelected(existing || {id, title: item.title || item.Title, type: item.type || item.Type,
      year: item.year || item.Year, poster: item.poster || item.Poster,
      status: view === "watchlist" ? "watch-later" : "watched"});
  }

  if (isLoading) return <main className="min-h-screen grid place-items-center" role="status">Loading CineTrack…</main>;

  return <>
    <Navbar view={view} shared={Boolean(sharedProfile)} onExitShared={handleExitSharedView} profile={activeProfile}
      authUser={authUser} onAuth={() => setIsAuthOpen(true)} onLogout={handleLogout}
      onCommunity={() => setIsCommunityOpen(true)} onSearch={() => setSearchOpen(true)} />
    {!sharedProfile && view === "discover"
      ? <Discover
          data={activeProfile?.data || []}
          onUpdate={handleUpdateProfileData}
          onSearch={() => setSearchOpen(true)}
          signedIn={Boolean(authUser)}
        />
      : <Dashboard key={sharedProfile?.id || sharedProfile?.name || "mine"}
          activeProfile={activeProfile} sharedProfile={sharedProfile} view={view}
          onUpdateData={handleUpdateProfileData} onSelectFilm={selectFilm} />}
    {searchOpen && <SearchDialog onSelect={selectFilm} onClose={() => setSearchOpen(false)} />}
    {selected && <AddModal item={selected} isEdit={activeProfile?.data.some(item => item.id === selected.id)}
      onClose={() => setSelected(null)} onSave={item => {
        handleUpdateProfileData([...activeProfile.data.filter(entry => entry.id !== item.id), item]);
        setSelected(null);
        window.location.hash = item.status === "watch-later" ? "watchlist" : "diary";
      }} />}
    <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onSuccess={handleAuthSuccess} />
    <CommunityModal isOpen={isCommunityOpen} onClose={() => setIsCommunityOpen(false)} onSelectSharedUser={setSharedProfile} />
    <Analytics />
  </>;
}
