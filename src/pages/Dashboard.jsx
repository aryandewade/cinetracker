import { useState } from "react";
import SearchBar from "../components/SearchBar";
import AddModal from "../components/AddModal";
import MediaCard from "../components/MediaCard";
import YearGroup from "../components/YearGroup";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import StatsPanel from "../components/StatsPanel";
import DetailsModal from "../components/DetailsModal";
import ShareCardModal from "../components/ShareCardModal";
import { groupByYearAndMonth } from "../utils/groupByDate";

const Dashboard = ({ activeProfile, sharedProfile, view, onUpdateData, onSelectFilm }) => {
  const [editItem, setEditItem] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const [showStats, setShowStats] = useState(false);
  const [sharedTab, setSharedTab] = useState("history");
  const activeTab = sharedProfile ? sharedTab : view === "watchlist" ? "watch-later" : "history";
  const [detailsItem, setDetailsItem] = useState(null);
  const [shareCardItem, setShareCardItem] = useState(null);

  const isSharedView = !!sharedProfile;
  const currentProfile = isSharedView ? sharedProfile : activeProfile;
  const dataset = currentProfile?.data || [];

  // Update local dataset and trigger state sync up
  const persist = (updated) => {
    if (isSharedView) return; // shared view is read-only
    onUpdateData(updated);
  };

  const addItem = (item) => {
    let updated;
    const exists = dataset.some(i => i.id === item.id);
    if (editItem || exists) {
      updated = dataset.map(i => i.id === item.id ? item : i);
      if (!updated.some(i => i.id === item.id)) updated.push(item);
    } else {
      updated = [...dataset, item];
    }

    persist(updated);
    setEditItem(null);
    setDetailsItem(null); // close details modal if it was open
  };

  const deleteItem = (item) => {
    const updated = dataset.filter((i) => i.id !== item.id);
    persist(updated);
    setConfirmItem(null);
    setDetailsItem(null); // close details modal if it was open
  };

  // Filter data based on tab (Watch Later or Watched History)
  const filteredData = dataset.filter(item => {
    if (activeTab === 'watch-later') return item.status === 'watch-later';
    return item.status !== 'watch-later';
  });

  const grouped = groupByYearAndMonth(filteredData);

  const watchedCount = dataset.filter(i => i.status !== 'watch-later').length;
  const watchLaterCount = dataset.filter(i => i.status === 'watch-later').length;

  return (
    <main className="library page-width">
      <div className="library-head">
        <div>
          <h1 className="library-heading">{isSharedView ? `${sharedProfile.name || sharedProfile.username || "Member"}’s ${activeTab === "history" ? "diary" : "watchlist"}` : activeTab === "history" ? "My film diary" : "My watchlist"}</h1>
          <p>{activeTab === "history" ? watchedCount : watchLaterCount} {(activeTab === "history" ? watchedCount : watchLaterCount) === 1 ? "entry" : "entries"}{isSharedView && sharedProfile.bio ? ` · ${sharedProfile.bio}` : ""}</p>
        </div>
        <div className="library-controls">
          {isSharedView && <><button aria-pressed={sharedTab === "history"} onClick={() => setSharedTab("history")}>Diary</button><button aria-pressed={sharedTab === "watch-later"} onClick={() => setSharedTab("watch-later")}>Watchlist</button></>}
          {activeTab === "history" && <button aria-pressed={showStats} onClick={() => setShowStats(!showStats)}>Watch stats</button>}
        </div>
      </div>
      <div>
        {showStats && activeTab === "history" && (
          <div className="mb-8">
            <StatsPanel data={dataset.filter(i => i.status !== 'watch-later')} />
          </div>
        )}

        {/* Search Bar - only shown in regular interactive mode */}
        {!isSharedView && (
          <div className="mb-12">
            <SearchBar onSelect={onSelectFilm} />
          </div>
        )}

        {/* Main List Grid */}
        {filteredData.length === 0 ? (
          <EmptyState
            message={
              isSharedView
                ? activeTab === 'watch-later'
                  ? `${sharedProfile.name || 'This user'} has no items in Watch Later.`
                  : `${sharedProfile.name || 'This user'} hasn't reviewed any movies or series yet.`
                : activeTab === 'watch-later'
                ? "Your watchlist is empty."
                : "Your diary is empty."
            }
            hint={
              isSharedView
                ? ""
                : undefined
            }
            actionLabel={!isSharedView && activeTab === 'history' ? "Add your first movie" : undefined}
            onAction={
              !isSharedView && activeTab === 'history'
                ? () => document.querySelector("[data-film-search]")?.focus()
                : undefined
            }
          />
        ) : (
          <div className="mt-8 animate-fade-in">
            {activeTab === 'watch-later' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {filteredData.map(item => (
                  <div key={item.id} className="relative">
                    <MediaCard
                      item={item}
                      onDelete={isSharedView ? null : setConfirmItem}
                      onEdit={isSharedView ? null : setEditItem}
                      onViewDetails={setDetailsItem}
                    />
                  </div>
                ))}
              </div>
            ) : (
              Object.keys(grouped)
                .sort((a, b) => b - a)
                .map((year) => (
                  <YearGroup
                    key={year}
                    year={year}
                    months={grouped[year]}
                    onDelete={isSharedView ? null : (item) => setConfirmItem(item)}
                    onEdit={isSharedView ? null : (item) => setEditItem(item)}
                    onViewDetails={setDetailsItem}
                  />
                ))
            )}
          </div>
        )}

        {/* Edit Review Modal */}
        {editItem && (
          <AddModal
            item={editItem}
            isEdit={true}
            onClose={() => setEditItem(null)}
            onSave={addItem}
          />
        )}

        {/* Details Showcase Modal */}
        {detailsItem && (
          <DetailsModal
            item={detailsItem}
            onClose={() => setDetailsItem(null)}
            onEdit={(item) => {
              setEditItem(item);
              setDetailsItem(null);
            }}
            onDelete={(item) => {
              setConfirmItem(item);
              setDetailsItem(null);
            }}
            isSharedView={isSharedView}
            sharedProfile={sharedProfile}
            activeProfile={activeProfile}
            onShareCard={item => {setDetailsItem(null); setShareCardItem(item);}}
          />
        )}

        {/* Share Review Card Canvas Generator */}
        {shareCardItem && (
          <ShareCardModal
            item={shareCardItem}
            onClose={() => setShareCardItem(null)}
            activeProfile={activeProfile}
          />
        )}

        {/* Confirm Delete Entry Modal */}
        {confirmItem && (
          <ConfirmModal
            title="Delete this entry?"
            message={`"${confirmItem.title}" will be permanently removed from your ${
              confirmItem.status === "watch-later" ? "Watch Later list" : "watch history"
            }. This cannot be undone.`}
            onConfirm={() => deleteItem(confirmItem)}
            onCancel={() => setConfirmItem(null)}
          />
        )}
      </div>
    </main>
  );
};

export default Dashboard;
