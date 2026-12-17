import { useState, useMemo } from 'react';
import { Search, UserPlus, RefreshCw } from 'lucide-react';
import { EventCard } from '../components/EventCard';

const FILTER_CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Other'];

export function EventsPage({
  events,
  loading,
  activeStudent,
  isAdmin = false,
  activeRegistrationEventIds,
  onRegister,
  onGoToStudentPortal,
  onRefresh,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [registeringEventId, setRegisteringEventId] = useState(null);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCategory = category === 'All' || event.category === category;
      const matchesSearch =
        !query ||
        event.title.toLowerCase().includes(query) ||
        (event.venue || '').toLowerCase().includes(query) ||
        (event.description || '').toLowerCase().includes(query) ||
        String(event.eventId) === query;
      return matchesCategory && matchesSearch;
    });
  }, [events, search, category]);

  const handleRegister = async (eventId) => {
    if (!activeStudent) {
      onGoToStudentPortal();
      return;
    }
    setRegisteringEventId(eventId);
    try {
      await onRegister(eventId);
    } finally {
      setRegisteringEventId(null);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">College Events</h1>
          <p className="page-subtitle">
            Browse upcoming campus events, check real-time seat availability, and register instantly.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {!activeStudent && !isAdmin && (
        <div className="banner">
          <div>
            <strong>Student sign in required to register:</strong> Register or sign in with your
            User ID / Email in the Student Portal to enroll in events.
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onGoToStudentPortal}>
            <UserPlus size={15} />
            Open Student Portal
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            className="input"
            placeholder="Search events by title, venue, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search events"
          />
        </div>
        <div className="filter-pills" role="group" aria-label="Filter by category">
          {FILTER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">Loading events...</div>
      ) : filteredEvents.length === 0 ? (
        <div className="card empty-state">
          No events match your current search or category filter.
        </div>
      ) : (
        <div className="grid-3">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.eventId}
              event={event}
              hasActiveStudent={Boolean(activeStudent)}
              isAdmin={isAdmin}
              isRegistered={activeRegistrationEventIds.has(event.eventId)}
              registering={registeringEventId === event.eventId}
              onRegister={handleRegister}
            />
          ))}
        </div>
      )}
    </section>
  );
}
