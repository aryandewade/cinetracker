import { FiFilm } from "react-icons/fi";

const EmptyState = ({
  message = "No watch history yet",
  hint = "Search for a title above to add your first entry.",
  actionLabel,
  onAction,
}) => {
  return (
    <div className="text-center py-24 text-text-secondary animate-fade-in">
      <FiFilm className="mx-auto mb-4" size={32} aria-hidden="true" />
      <h2 className="text-2xl font-semibold mb-2 text-text-primary">{message}</h2>
      {hint && <p className="text-sm">{hint}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 bg-text-primary text-background px-6 py-2.5 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
