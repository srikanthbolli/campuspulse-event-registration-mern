import { CalendarDays, MapPin, Users, CheckCircle } from 'lucide-react';

const CATEGORY_CLASS = {
  Technical: 'badge-technical',
  Cultural: 'badge-cultural',
  Sports: 'badge-sports',
  Other: 'badge-other',
};

export function EventCard({
  event,
  isRegistered = false,
  onRegister,
  registering = false,
  hasActiveStudent = false,
  isAdmin = false,
}) {
  const fillPercent = event.capacity
    ? Math.min(100, Math.round((event.activeCount / event.capacity) * 100))
    : 0;

  return (
    <article className="card event-card">
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.6rem',
          }}
        >
          <span className={`badge ${CATEGORY_CLASS[event.category] || 'badge-other'}`}>
            {event.category}
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', fontWeight: 600 }}>
            Event #{event.eventId}
          </span>
        </div>

        <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.08rem' }}>{event.title}</h3>
        {event.description && (
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {event.description}
          </p>
        )}

        <div className="event-meta">
          <div className="event-meta-item">
            <CalendarDays size={15} />
            <span>{event.date}</span>
          </div>
          <div className="event-meta-item">
            <MapPin size={15} />
            <span>{event.venue || 'Main Auditorium'}</span>
          </div>
          <div className="event-meta-item">
            <Users size={15} />
            <span>
              {event.activeCount} / {event.capacity} registered ({event.placesLeft} left)
            </span>
          </div>
        </div>

        <div className="progress-track" aria-label="Event seat utilization">
          <div
            className={`progress-fill ${event.isFull ? 'full' : ''}`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
        {isRegistered ? (
          <span className="badge badge-active">
            <CheckCircle size={14} /> Registered
          </span>
        ) : event.isFull ? (
          <span className="badge badge-full">Event Full</span>
        ) : (
          <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600 }}>
            Open for registration
          </span>
        )}

        {!isAdmin && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isRegistered || event.isFull || registering}
            onClick={() => onRegister(event.eventId)}
          >
            {registering
              ? 'Registering...'
              : isRegistered
              ? 'Already Registered'
              : event.isFull
              ? 'Full'
              : hasActiveStudent
              ? 'Register Now'
              : 'Sign In to Register'}
          </button>
        )}
      </div>
    </article>
  );
}
