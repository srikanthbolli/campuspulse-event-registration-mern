import { useEffect, useState, useCallback } from 'react';
import {
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  Building2,
  Download,
  RefreshCw,
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { api } from '../api/client';

export function ReportsPage({ onNotifyError }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReport();
      setReport(data);
    } catch (err) {
      onNotifyError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onNotifyError]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownload = async () => {
    try {
      await api.downloadReportText();
    } catch (err) {
      onNotifyError(err.message);
    }
  };

  if (loading && !report) {
    return <div className="card empty-state">Generating live MongoDB report...</div>;
  }

  if (!report) {
    return (
      <div className="card empty-state">
        Could not load report data.{' '}
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadReport}>
          Retry
        </button>
      </div>
    );
  }

  const { summary, categoryCounts, eventBreakdown, textReport } = report;
  const maxCategoryCount = Math.max(1, ...Object.values(categoryCounts));

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">
            Live MongoDB aggregation of event categories, active registrations, department participation, and cancellations.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={loadReport} disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={15} />
            Download report.txt
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Events" value={summary.totalEvents} icon={Calendar} />
        <StatCard label="Total Students" value={summary.totalStudents} icon={Users} />
        <StatCard
          label="Active Registrations"
          value={summary.activeRegistrations}
          icon={CheckCircle2}
        />
        <StatCard
          label="Cancelled Registrations"
          value={summary.cancelledRegistrations}
          icon={XCircle}
        />
        <StatCard
          label="Participating Depts"
          value={summary.distinctParticipatingDepartments}
          icon={Building2}
        />
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h2 style={{ margin: '0 0 0.9rem', fontSize: '1.05rem' }}>Events by Category</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {Object.entries(categoryCounts).map(([category, count]) => (
              <div key={category}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                  }}
                >
                  <span>{category}</span>
                  <span>{count}</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {summary.departments.length > 0 && (
            <div style={{ marginTop: '1.15rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <strong>Active Participating Departments:</strong> {summary.departments.join(', ')}
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ margin: '0 0 0.9rem', fontSize: '1.05rem' }}>
            Formatted Report Preview (<code>report.txt</code>)
          </h2>
          <pre className="report-pre">{textReport}</pre>
        </div>
      </div>

      <div className="card">
        <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem' }}>
          Active Registrations per Event
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Active / Capacity</th>
                <th>Utilization</th>
              </tr>
            </thead>
            <tbody>
              {eventBreakdown.map((item) => (
                <tr key={item.eventId}>
                  <td>#{item.eventId}</td>
                  <td><strong>{item.title}</strong></td>
                  <td>{item.category}</td>
                  <td>{item.date}</td>
                  <td>
                    {item.activeCount} / {item.capacity} ({item.placesLeft} left)
                  </td>
                  <td>{item.utilizationPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
