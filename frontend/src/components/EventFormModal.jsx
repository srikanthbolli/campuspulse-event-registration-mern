import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

const CATEGORIES = ['Technical', 'Cultural', 'Sports', 'Other'];

export function EventFormModal({ isOpen, onClose, onSubmit, initialEvent = null, saving = false }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('Technical');
  const [capacity, setCapacity] = useState(50);
  const [venue, setVenue] = useState('Main Auditorium');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialEvent) {
      setTitle(initialEvent.title || '');
      setDate(initialEvent.date || '');
      setCategory(initialEvent.category || 'Technical');
      setCapacity(initialEvent.capacity || 50);
      setVenue(initialEvent.venue || 'Main Auditorium');
      setDescription(initialEvent.description || '');
    } else {
      setTitle('');
      setDate('');
      setCategory('Technical');
      setCapacity(50);
      setVenue('Main Auditorium');
      setDescription('');
    }
    setFormError('');
  }, [initialEvent, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const trimmedTitle = title.trim();
    if (!trimmedTitle || trimmedTitle.includes('|')) {
      setFormError('Title cannot be blank or contain "|".');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError('Please select a valid event date (yyyy-MM-dd).');
      return;
    }
    const cap = Number(capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 1000) {
      setFormError('Capacity must be a whole number between 1 and 1000.');
      return;
    }

    try {
      await onSubmit({
        title: trimmedTitle,
        date,
        category,
        capacity: cap,
        venue: venue.trim() || 'Main Auditorium',
        description: description.trim(),
      });
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="event-modal-title" style={{ margin: 0, fontSize: '1.15rem' }}>
            {initialEvent ? `Edit Event #${initialEvent.eventId}` : 'Create New College Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn btn-secondary btn-sm"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {formError && (
            <div className="badge badge-cancelled" style={{ marginBottom: '0.85rem', padding: '0.5rem 0.75rem', display: 'block', borderRadius: '8px' }}>
              {formError}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="event-title">Event Title *</label>
            <input
              id="event-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., AI & Cloud Hackathon"
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="event-date">Event Date *</label>
              <input
                id="event-date"
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="event-category">Category *</label>
              <select
                id="event-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="event-capacity">Capacity (1 - 1000) *</label>
              <input
                id="event-capacity"
                type="number"
                min={1}
                max={1000}
                className="input"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="event-venue">Venue</label>
              <input
                id="event-venue"
                className="input"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Main Auditorium"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="event-description">Description</label>
            <textarea
              id="event-description"
              rows={3}
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview, rules, or coordinator details..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
