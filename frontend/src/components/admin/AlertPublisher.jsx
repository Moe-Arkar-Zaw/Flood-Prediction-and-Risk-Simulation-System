import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { Send, AlertCircle, Plus, X } from 'lucide-react';
import SeverityBadge from '../common/SeverityBadge';

const AlertPublisher = () => {
  const [alerts, setAlerts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    station_id: '',
    severity: 'ALERT',
    message: '',
  });
  const [publishing, setPublishing] = useState(false);
  const [stations, setStations] = useState([]);

  useEffect(() => {
    loadAlerts();
    loadStations();
  }, []);

  const loadAlerts = async () => {
    try {
      const res = await adminAPI.getAlerts();
      setAlerts(res.data);
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStations = async () => {
    try {
      const res = await adminAPI.getStations();
      setStations(res.data);
    } catch (error) {
      console.error('Error loading stations:', error);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!formData.station_id || !formData.message) {
      alert('Please fill in all fields');
      return;
    }

    setPublishing(true);
    try {
      await adminAPI.createAlert({
        station_id: formData.station_id,
        severity: formData.severity,
        message: formData.message,
      });
      setFormData({ station_id: '', severity: 'ALERT', message: '' });
      setShowForm(false);
      loadAlerts();
      alert('Alert published successfully');
    } catch (error) {
      console.error('Error publishing alert:', error);
      alert('Failed to publish alert');
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishExisting = async (alertId) => {
    try {
      await adminAPI.updateAlert(alertId, { published: true });
      loadAlerts();
      alert('Alert published successfully');
    } catch (error) {
      console.error('Error publishing alert:', error);
      alert('Failed to publish alert');
    }
  };

  if (loading) return <div style={styles.loading}>Loading alerts...</div>;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>
          <AlertCircle size={24} />
          Flood Alert Publisher
        </h2>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{ ...styles.btn, ...styles.btnPrimary }}
        >
          <Plus size={18} />
          New Alert
        </button>
      </div>

      {showForm && (
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            <h3 style={styles.formTitle}>Create New Alert</h3>
            <button
              onClick={() => setShowForm(false)}
              style={styles.closeBtn}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handlePublish} style={styles.form}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Select Station</label>
              <select
                value={formData.station_id}
                onChange={(e) => setFormData({ ...formData, station_id: e.target.value })}
                style={styles.select}
                required
              >
                <option value="">-- Select a station --</option>
                {stations.map((station) => (
                  <option key={station.station_id} value={station.station_id}>
                    {station.station_name}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Severity Level</label>
              <div style={styles.severityGrid}>
                {['NORMAL', 'ALERT', 'WARNING', 'DANGER'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFormData({ ...formData, severity: level })}
                    style={{
                      ...styles.severityBtn,
                      ...(formData.severity === level ? styles.severityBtnActive : {}),
                    }}
                  >
                    <SeverityBadge severity={level} size="sm" />
                  </button>
                ))}
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Alert Message</label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                style={styles.textarea}
                placeholder="Enter detailed alert message..."
                required
              />
            </div>

            <div style={styles.formActions}>
              <button
                type="submit"
                disabled={publishing}
                style={{ ...styles.btn, ...styles.btnPrimary }}
              >
                <Send size={18} />
                {publishing ? 'Publishing...' : 'Publish Alert'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                style={{ ...styles.btn, ...styles.btnSecondary }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={styles.alertsList}>
        <h3 style={styles.sectionTitle}>All Alerts</h3>
        {alerts.length === 0 ? (
          <p style={styles.noData}>No alerts created yet</p>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} style={styles.alertCard}>
              <div style={styles.alertHeader}>
                <SeverityBadge severity={alert.severity} />
                <span style={styles.stationName}>{alert.station_id}</span>
                {alert.published && (
                  <span style={styles.publishedBadge}>Published</span>
                )}
              </div>

              <p style={styles.alertMessage}>{alert.message}</p>

              <div style={styles.alertFooter}>
                <span style={styles.timestamp}>
                  {new Date(alert.created_at).toLocaleString()}
                </span>
                {!alert.published && (
                  <button
                    onClick={() => handlePublishExisting(alert.id)}
                    style={{ ...styles.btn, ...styles.btnSmall }}
                  >
                    <Send size={14} />
                    Publish
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.5rem',
    fontWeight: '600',
    margin: 0,
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  btnPrimary: {
    backgroundColor: '#2563eb',
    color: 'white',
  },
  btnSmall: {
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
  },
  btnSecondary: {
    backgroundColor: '#e2e8f0',
    color: '#334155',
  },
  formCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '2rem',
    marginBottom: '2rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  formHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  formTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    margin: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#64748b',
    padding: 0,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#334155',
  },
  select: {
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    backgroundColor: 'white',
  },
  textarea: {
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    fontFamily: 'inherit',
    minHeight: '120px',
    resize: 'vertical',
  },
  severityGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '0.75rem',
  },
  severityBtn: {
    padding: '0.5rem',
    border: '2px solid transparent',
    borderRadius: '6px',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  severityBtnActive: {
    borderColor: '#2563eb',
    backgroundColor: '#dbeafe',
  },
  formActions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'flex-end',
  },
  alertsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  sectionTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
  },
  noData: {
    color: '#64748b',
    textAlign: 'center',
    padding: '2rem',
  },
  alertCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  alertHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  stationName: {
    fontWeight: '600',
    color: '#334155',
  },
  publishedBadge: {
    marginLeft: 'auto',
    padding: '0.25rem 0.75rem',
    backgroundColor: '#d1fae5',
    color: '#065f46',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  alertMessage: {
    color: '#475569',
    margin: '0 0 1rem 0',
    lineHeight: '1.6',
  },
  alertFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.875rem',
    color: '#94a3b8',
  },
  timestamp: {
    fontSize: '0.875rem',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '4rem 2rem',
    color: '#64748b',
  },
};

export default AlertPublisher;
