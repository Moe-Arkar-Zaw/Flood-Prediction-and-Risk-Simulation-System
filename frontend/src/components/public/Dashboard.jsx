import React, { useState, useEffect } from 'react';
import { publicAPI } from '../../services/api';
import {
  Activity,
  AlertTriangle,
  TrendingUp,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import CriticalStations from './CriticalStations';
import BasinComparison from './BasinComparison';
import TimelineSimulator from './TimelineSimulator';
import SeverityBadge from '../common/SeverityBadge';

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [stationsStatus, setStationsStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 300000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [summaryRes, alertsRes, statusRes] = await Promise.all([
        publicAPI.getDashboardSummary(),
        publicAPI.getActiveAlerts(),
        publicAPI.getStationsStatus(),
      ]);
      setSummary(summaryRes.data);
      setAlerts(alertsRes.data);
      setStationsStatus(statusRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={styles.loading}>Loading dashboard...</div>;
  }

  const statsSeverityColor = (normalCount, alertCount, warningCount, dangerCount) => {
    if (dangerCount > 0) return '#ef4444';
    if (warningCount > 0) return '#f59e0b';
    if (alertCount > 0) return '#eab308';
    return '#10b981';
  };

  return (
    <div style={styles.container}>
      {/* Header with refresh button */}
      <div style={styles.dashboardHeader}>
        <div>
          <h1 style={styles.dashboardTitle}>Flood Intelligence Dashboard</h1>
          <p style={styles.lastUpdated}>
            Last updated: {new Date().toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={loadDashboardData}
          style={styles.refreshBtn}
          title="Refresh data"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div style={styles.summaryGrid}>
          <div style={{ ...styles.summaryCard, borderLeftColor: '#10b981' }}>
            <div style={styles.summaryTop}>
              <span style={styles.summaryLabel}>Normal</span>
              <Activity size={20} color="#10b981" />
            </div>
            <div style={styles.summaryValue}>{summary.stations_normal}</div>
            <div style={styles.summarySubtext}>Stations</div>
          </div>

          <div style={{ ...styles.summaryCard, borderLeftColor: '#eab308' }}>
            <div style={styles.summaryTop}>
              <span style={styles.summaryLabel}>Alert</span>
              <AlertTriangle size={20} color="#eab308" />
            </div>
            <div style={styles.summaryValue}>{summary.stations_alert}</div>
            <div style={styles.summarySubtext}>Stations</div>
          </div>

          <div style={{ ...styles.summaryCard, borderLeftColor: '#f59e0b' }}>
            <div style={styles.summaryTop}>
              <span style={styles.summaryLabel}>Warning</span>
              <TrendingUp size={20} color="#f59e0b" />
            </div>
            <div style={styles.summaryValue}>{summary.stations_warning}</div>
            <div style={styles.summarySubtext}>Stations</div>
          </div>

          <div style={{ ...styles.summaryCard, borderLeftColor: '#ef4444' }}>
            <div style={styles.summaryTop}>
              <span style={styles.summaryLabel}>Danger</span>
              <AlertTriangle size={20} color="#ef4444" />
            </div>
            <div style={styles.summaryValue}>{summary.stations_danger}</div>
            <div style={styles.summarySubtext}>Stations</div>
          </div>
        </div>
      )}

      {/* Active Alerts Section */}
      {alerts.length > 0 && (
        <div style={styles.alertsContainer}>
          <h3 style={styles.sectionTitle}>
            <AlertTriangle size={22} />
            Active Alerts ({alerts.length})
          </h3>
          <div style={styles.alertsList}>
            {alerts.slice(0, 3).map((alert) => (
              <div key={alert.id} style={styles.alertCard}>
                <div style={styles.alertTop}>
                  <SeverityBadge severity={alert.severity} />
                  <span style={styles.alertTime}>
                    {new Date(alert.published_at).toLocaleString()}
                  </span>
                </div>
                <p style={styles.alertMessage}>{alert.message}</p>
                <span style={styles.alertStation}>📍 {alert.station_id}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs Section */}
      <div style={styles.tabsContainer}>
        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('overview')}
            style={{
              ...styles.tab,
              ...(activeTab === 'overview' ? styles.tabActive : {}),
            }}
          >
            <MapPin size={18} />
            Critical Stations
          </button>
          <button
            onClick={() => setActiveTab('basins')}
            style={{
              ...styles.tab,
              ...(activeTab === 'basins' ? styles.tabActive : {}),
            }}
          >
            <TrendingUp size={18} />
            Basin Comparison
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            style={{
              ...styles.tab,
              ...(activeTab === 'timeline' ? styles.tabActive : {}),
            }}
          >
            <Activity size={18} />
            Timeline Simulator
          </button>
        </div>

        <div style={styles.tabContent}>
          {activeTab === 'overview' && <CriticalStations />}
          {activeTab === 'basins' && <BasinComparison />}
          {activeTab === 'timeline' && <TimelineSimulator stationId={selectedStation} />}
        </div>
      </div>

      {/* System Health */}
      {stationsStatus && (
        <div style={styles.healthCard}>
          <h4 style={styles.healthTitle}>System Health</h4>
          <div style={styles.healthMetrics}>
            <div style={styles.healthMetric}>
              <span style={styles.healthLabel}>Active Stations</span>
              <span style={styles.healthValue}>{stationsStatus.active_count}</span>
            </div>
            <div style={styles.healthMetric}>
              <span style={styles.healthLabel}>Data Points</span>
              <span style={styles.healthValue}>{stationsStatus.total_data_points}</span>
            </div>
            <div style={styles.healthMetric}>
              <span style={styles.healthLabel}>Last Sync</span>
              <span style={styles.healthValue}>
                {new Date(stationsStatus.last_sync).toLocaleTimeString()}
              </span>
            </div>
            <div style={styles.healthMetric}>
              <span style={styles.healthLabel}>System Status</span>
              <span
                style={{
                  ...styles.healthValue,
                  color: stationsStatus.system_health === 'healthy' ? '#10b981' : '#f59e0b',
                }}
              >
                {stationsStatus.system_health?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  dashboardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '2rem',
  },
  dashboardTitle: {
    fontSize: '2rem',
    fontWeight: '700',
    margin: '0 0 0.5rem 0',
    color: '#1e293b',
  },
  lastUpdated: {
    fontSize: '0.875rem',
    color: '#64748b',
    margin: 0,
  },
  refreshBtn: {
    padding: '0.75rem',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  summaryCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderLeft: '4px solid',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  summaryTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  summaryLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: '2.5rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '0.5rem',
  },
  summarySubtext: {
    fontSize: '0.875rem',
    color: '#94a3b8',
  },
  alertsContainer: {
    marginBottom: '2rem',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.25rem',
    fontWeight: '700',
    margin: '0 0 1.5rem 0',
    color: '#1e293b',
  },
  alertsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '1rem',
  },
  alertCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  alertTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  alertTime: {
    fontSize: '0.75rem',
    color: '#94a3b8',
  },
  alertMessage: {
    color: '#475569',
    margin: '0 0 0.75rem 0',
    lineHeight: '1.5',
  },
  alertStation: {
    fontSize: '0.875rem',
    color: '#64748b',
    fontWeight: '600',
  },
  tabsContainer: {
    marginBottom: '2rem',
  },
  tabs: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1.5rem',
    borderBottom: '1px solid #e2e8f0',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '1rem 1.5rem',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    color: '#64748b',
    fontWeight: '600',
    fontSize: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  tabActive: {
    color: '#2563eb',
    borderBottomColor: '#2563eb',
  },
  tabContent: {
    minHeight: '400px',
  },
  healthCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '2rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  healthTitle: {
    fontSize: '1.125rem',
    fontWeight: '600',
    margin: '0 0 1.5rem 0',
    color: '#1e293b',
  },
  healthMetrics: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
  },
  healthMetric: {
    display: 'flex',
    flexDirection: 'column',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
  },
  healthLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: '0.5rem',
  },
  healthValue: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    color: '#64748b',
  },
};

export default Dashboard;
