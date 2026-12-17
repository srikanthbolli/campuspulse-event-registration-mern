import { useState, useMemo } from 'react';
import { Plus, Users, Pencil, Trash2, Search, X } from 'lucide-react';
import { EventFormModal } from '../components/EventFormModal';
import { api } from '../api/client';

export function AdminPortalPage({
  events,
  students,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onNotifyError,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  const [participantsModal, setParticipantsModal] = useState({
    open: false,
    loading: false,
    event: null,
    participants: [],
  });

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        String(s.studentId) === q
    );
  }, [students, studentSearch]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (event) => {
    setEditingEvent(event);
    setModalOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSavingEvent(true);
    try {
      if (editingEvent) {
        await onUpdateEvent(editingEvent.eventId, payload);
      } else {
        await onCreateEvent(payload);
      }
      setModalOpen(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleViewParticipants = async (event) => {
    setParticipantsModal({ open: true, loading: true, event, participants: [] });
    try {
      const data = await api.getEventParticipants(event.eventId);
      setParticipantsModal({
        open: true,
        loading: false,
        event: data.event,
        participants: data.participants,
      });
    } catch (err) {
      setParticipantsModal({ open: false, loading: false, event: null, participants: [] });
      onNotifyError(err.message);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Portal</h1>
          <p className="page-subtitle">
            Create and manage college events, inspect active event participants, and browse student records.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} />
          Add Event
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.08rem' }}>Manage Events ({events.length})</h2>
        {events.length === 0 ? (
          <div className="empty-state">No events created yet. Click "Add Event" to create one.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Capacity</th>
                  <th>Active / Left</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.eventId}>
                    <td>#{event.eventId}</td>
                    <td>
                      <strong>{event.title}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                        {event.venue || 'Main Auditorium'}
                      </div>
                    </td>
                    <td>{event.date}</td>
                    <td>{event.category}</td>
                    <td>{event.capacity}</td>
                    <td>
                      <strong>{event.activeCount}</strong> active / {event.placesLeft} left
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewParticipants(event)}
                        >
                          <Users size={14} />
                          Participants
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenEdit(event)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteEvent(event.eventId)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '0.85rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
            Registered Students ({filteredStudents.length})
          </h2>
          <div className="search-box" style={{ maxWidth: '280px' }}>
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Filter by name, ID, or dept..."
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              aria-label="Filter students"
            />
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="empty-state">No matching students found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((stu) => (
                  <tr key={stu.studentId}>
                    <td><strong>{stu.userId || `#${stu.studentId}`}</strong></td>
                    <td><strong>{stu.firstName || stu.name}</strong></td>
                    <td>{stu.department}</td>
                    <td>{stu.email || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EventFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveEvent}
        initialEvent={editingEvent}
        saving={savingEvent}
      />

      {participantsModal.open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="participants-title">
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="participants-title" style={{ margin: 0, fontSize: '1.1rem' }}>
                Participants — {participantsModal.event?.title}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setParticipantsModal({ open: false, loading: false, event: null, participants: [] })
                }
                aria-label="Close participants modal"
              >
                <X size={16} />
              </button>
            </div>

            {participantsModal.loading ? (
              <div className="empty-state">Loading participants...</div>
            ) : participantsModal.participants.length === 0 ? (
              <div className="empty-state">No active participants registered for this event yet.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reg ID</th>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Department</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participantsModal.participants.map((p) => (
                      <tr key={p.registrationId}>
                        <td>#{p.registrationId}</td>
                        <td>{p.student?.userId || `#${p.student?.studentId}`}</td>
                        <td><strong>{p.student?.firstName || p.student?.name}</strong></td>
                        <td>{p.student?.department}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
