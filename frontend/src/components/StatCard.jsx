export function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
      {Icon && (
        <div className="stat-icon" aria-hidden="true">
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
