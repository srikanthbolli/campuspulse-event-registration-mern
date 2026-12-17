import { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Toast } from './components/Toast';
import { EventsPage } from './pages/EventsPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ReportsPage } from './pages/ReportsPage';
import { api, getAuthToken, setAuthToken } from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [students, setStudents] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  const notifyError = useCallback((message) => showToast('error', message), [showToast]);
  const notifySuccess = useCallback((message) => showToast('success', message), [showToast]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadStudentHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await api.getMyRegistrations();
      setHistory(data.registrations || []);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [notifyError]);

  const loadAdminStudents = useCallback(async () => {
    try {
      const studentsData = await api.listStudents();
      setStudents(studentsData);
    } catch (err) {
      notifyError(err.message);
    }
  }, [notifyError]);

  const refreshEvents = useCallback(async () => {
    try {
      const eventsData = await api.listEvents();
      setEvents(eventsData);
    } catch (err) {
      notifyError(`Unable to load events: ${err.message}`);
    }
  }, [notifyError]);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setLoading(true);
      try {
        const eventsData = await api.listEvents();
        if (!cancelled) {
          setEvents(eventsData);
        }

        if (getAuthToken()) {
          try {
            const user = await api.getMe();
            if (cancelled) return;
            setCurrentUser(user);
            if (user.role === 'student') {
              const regData = await api.getMyRegistrations();
              if (!cancelled) {
                setHistory(regData.registrations || []);
              }
            } else if (user.role === 'admin') {
              const studentsData = await api.listStudents();
              if (!cancelled) {
                setStudents(studentsData);
              }
            }
          } catch {
            setAuthToken(null);
            if (!cancelled) {
              setCurrentUser(null);
              setHistory([]);
              setStudents([]);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          notifyError(`Unable to connect to API: ${err.message}`);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [notifyError]);

  const activeStudent = currentUser?.role === 'student' ? currentUser : null;
  const isAdmin = currentUser?.role === 'admin';

  const activeRegistrationEventIds = useMemo(() => {
    const ids = new Set();
    for (const reg of history) {
      if (reg.status === 'ACTIVE') {
        ids.add(reg.eventId);
      }
    }
    return ids;
  }, [history]);

  const handleRegisterStudent = async (payload) => {
    const result = await api.registerStudent(payload);
    setAuthToken(result.token);
    setCurrentUser(result.user);
    setStudents([]);
    await loadStudentHistory();
    notifySuccess(`Welcome ${result.user.firstName}! Your Unique User ID is ${result.user.userId}.`);
    return result.user;
  };

  const handleLoginStudent = async (payload) => {
    const result = await api.loginStudent(payload);
    setAuthToken(result.token);
    setCurrentUser(result.user);
    setStudents([]);
    await loadStudentHistory();
    notifySuccess(`Signed in as ${result.user.firstName} (${result.user.userId}).`);
    return result.user;
  };

  const handleLoginAdmin = async (payload) => {
    const result = await api.loginAdmin(payload);
    setAuthToken(result.token);
    setCurrentUser(result.user);
    setHistory([]);
    await loadAdminStudents();
    setActiveTab('admin');
    notifySuccess(`Signed in as Administrator (${result.user.userId}).`);
    return result.user;
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setHistory([]);
    setStudents([]);
    if (activeTab === 'admin' || activeTab === 'reports') {
      setActiveTab('events');
    }
    notifySuccess('Signed out successfully.');
  };

  const handleRegisterForEvent = async (eventId) => {
    if (!activeStudent) {
      setActiveTab('student');
      return;
    }
    try {
      const result = await api.registerForEvent(eventId);
      await Promise.all([refreshEvents(), loadStudentHistory()]);
      notifySuccess(
        `Registration #${result.registration.registrationId} confirmed (${result.placesLeft} seats left).`
      );
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleCancelRegistration = async (registrationId) => {
    if (!activeStudent) return;
    try {
      const result = await api.cancelRegistration(registrationId);
      await Promise.all([refreshEvents(), loadStudentHistory()]);
      notifySuccess(
        `Registration #${registrationId} cancelled (${result.placesLeft ?? 0} seats left).`
      );
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleCreateEvent = async (payload) => {
    const created = await api.createEvent(payload);
    setEvents((prev) => [...prev, created]);
    notifySuccess(`Event "${created.title}" created (Event #${created.eventId}).`);
  };

  const handleUpdateEvent = async (eventId, payload) => {
    const updated = await api.updateEvent(eventId, payload);
    setEvents((prev) => prev.map((e) => (e.eventId === eventId ? updated : e)));
    notifySuccess(`Event #${eventId} updated.`);
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await api.deleteEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.eventId !== eventId));
      notifySuccess(`Event #${eventId} deleted.`);
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleTabChange = (tab) => {
    if (currentUser?.role === 'student' && (tab === 'admin' || tab === 'reports')) {
      notifyError('Access denied. Only administrators can access the Admin Portal and Reports.');
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {activeTab === 'events' && (
          <EventsPage
            events={events}
            loading={loading}
            activeStudent={activeStudent}
            isAdmin={isAdmin}
            activeRegistrationEventIds={activeRegistrationEventIds}
            onRegister={handleRegisterForEvent}
            onGoToStudentPortal={() => setActiveTab('student')}
            onRefresh={refreshEvents}
          />
        )}

        {activeTab === 'student' &&
          (isAdmin ? (
            <div className="card empty-state">
              <p>You are currently signed in as Administrator ({currentUser.userId}).</p>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Sign Out to Switch Account
              </button>
            </div>
          ) : (
            <StudentPortalPage
              activeStudent={activeStudent}
              history={history}
              historyLoading={historyLoading}
              onRegisterStudent={handleRegisterStudent}
              onLoginStudent={handleLoginStudent}
              onLogout={handleLogout}
              onCancelRegistration={handleCancelRegistration}
              onBrowseEvents={() => setActiveTab('events')}
              onNotifySuccess={notifySuccess}
              onNotifyError={notifyError}
            />
          ))}

        {activeTab === 'admin' &&
          (isAdmin ? (
            <AdminPortalPage
              events={events}
              students={students}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onNotifyError={notifyError}
            />
          ) : currentUser?.role === 'student' ? (
            <div className="card empty-state">
              <ShieldAlert size={28} style={{ color: 'var(--danger)', marginBottom: '0.5rem' }} />
              <h2 style={{ margin: '0 0 0.4rem' }}>Access Denied</h2>
              <p style={{ margin: 0 }}>
                Only administrators can access the Admin Portal.
              </p>
            </div>
          ) : (
            <AdminLoginPage onLoginAdmin={handleLoginAdmin} />
          ))}

        {activeTab === 'reports' &&
          (isAdmin ? (
            <ReportsPage onNotifyError={notifyError} />
          ) : (
            <div className="card empty-state">
              <ShieldAlert size={28} style={{ color: 'var(--danger)', marginBottom: '0.5rem' }} />
              <h2 style={{ margin: '0 0 0.4rem' }}>Access Denied</h2>
              <p style={{ margin: 0 }}>
                Only administrators can access Reports & Analytics.
              </p>
            </div>
          ))}
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
