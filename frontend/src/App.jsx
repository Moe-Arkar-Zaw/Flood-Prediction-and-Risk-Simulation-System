import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import StationMonitoring from './components/admin/StationMonitoring';
import { authAPI, publicAPI } from './services/api';

// Login Component
const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await authAPI.login(username, password);
      localStorage.setItem('token', res.data.access_token);
      const userRes = await authAPI.me();
      onLogin(userRes.data);
    } catch (err) {
      setError('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.loginContainer}>
      <div style={styles.loginCard}>
        <h2 style={styles.loginTitle}>Flood Intelligence System</h2>
        <p style={styles.loginSubtitle}>Sign in to continue</p>
        
        {error && <div style={styles.error}>{error}</div>}
        
        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
          />
          <button type="submit" style={styles.loginBtn} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div style={styles.demoCredentials}>
          <p style={styles.demoTitle}>Demo Credentials:</p>
          <p>Admin: admin@flood.gov / admin123</p>
          <p>Public: public@user.com / public123</p>
        </div>
      </div>
    </div>
  );
};

// Public Dashboard Component
const PublicDashboard = () => {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [alertsRes, summaryRes] = await Promise.all([
        publicAPI.getActiveAlerts(),
        publicAPI.getDashboardSummary()
      ]);
      setAlerts(alertsRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={styles.loading}>Loading dashboard...</div>;

  return (
    <div style={styles.container}>
      <h2 style={styles.pageTitle}>Flood Intelligence Dashboard</h2>
      
      {summary && (
        <div style={styles.summaryGrid}>
          <div style={{...styles.summaryCard, borderLeft: '4px solid #10b981'}}>
            <div style={styles.summaryLabel}>Normal</div>
            <div style={styles.summaryValue}>{summary.stations_normal}</div>
          </div>
          <div style={{...styles.summaryCard, borderLeft: '4px solid #eab308'}}>
            <div style={styles.summaryLabel}>Alert</div>
            <div style={styles.summaryValue}>{summary.stations_alert}</div>
          </div>
          <div style={{...styles.summaryCard, borderLeft: '4px solid #f59e0b'}}>
            <div style={styles.summaryLabel}>Warning</div>
            <div style={styles.summaryValue}>{summary.stations_warning}</div>
          </div>
          <div style={{...styles.summaryCard, borderLeft: '4px solid #ef4444'}}>
            <div style={styles.summaryLabel}>Danger</div>
            <div style={styles.summaryValue}>{summary.stations_danger}</div>
          </div>
        </div>
      )}

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Active Alerts</h3>
        {alerts.length === 0 ? (
          <p style={styles.noData}>No active alerts</p>
        ) : (
          <div style={styles.alertsList}>
            {alerts.map(alert => (
              <div key={alert.id} style={styles.alertItem}>
                <div style={styles.alertHeader}>
                  <span style={{
                    ...styles.alertSeverity,
                    backgroundColor: alert.severity === 'DANGER' ? '#fee2e2' : 
                                   alert.severity === 'WARNING' ? '#fed7aa' : '#fef3c7',
                    color: alert.severity === 'DANGER' ? '#991b1b' : 
                           alert.severity === 'WARNING' ? '#9a3412' : '#92400e'
                  }}>
                    {alert.severity}
                  </span>
                  <span style={styles.alertTime}>
                    {new Date(alert.published_at).toLocaleString()}
                  </span>
                </div>
                <p style={styles.alertMessage}>{alert.message}</p>
                <p style={styles.alertStation}>Station: {alert.station_id}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Admin Panel Component
const AdminPanel = () => {
  return (
    <div>
      <StationMonitoring />
    </div>
  );
};

// Main App
const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const res = await authAPI.me();
        setUser(res.data);
      } catch (error) {
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  };

  if (loading) return <div style={styles.loading}>Loading...</div>;

  return (
    <BrowserRouter>
      <div style={styles.app}>
        <Navbar user={user} onLogout={() => setUser(null)} />
        
        <Routes>
          <Route path="/login" element={
            user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : 
            <Login onLogin={setUser} />
          } />
          
          <Route path="/dashboard" element={
            user ? <PublicDashboard /> : <Navigate to="/login" />
          } />
          
          <Route path="/admin" element={
            user && user.role === 'admin' ? <AdminPanel /> : <Navigate to="/login" />
          } />
          
          <Route path="/" element={
            <Navigate to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'} />
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
};

const styles = {
  app: {
    minHeight: '100vh',
    backgroundColor: '#f8fafc',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    color: '#64748b',
  },
  loginContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 'calc(100vh - 64px)',
    padding: '2rem',
  },
  loginCard: {
    background: 'white',
    padding: '2rem',
    borderRadius: '8px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
    width: '100%',
    maxWidth: '400px',
  },
  loginTitle: {
    fontSize: '1.5rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    textAlign: 'center',
  },
  loginSubtitle: {
    color: '#64748b',
    textAlign: 'center',
    marginBottom: '2rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  input: {
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
  },
  loginBtn: {
    padding: '0.75rem',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: '500',
    cursor: 'pointer',
  },
  error: {
    padding: '0.75rem',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    borderRadius: '6px',
    marginBottom: '1rem',
  },
  demoCredentials: {
    marginTop: '2rem',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
    fontSize: '0.875rem',
    color: '#64748b',
  },
  demoTitle: {
    fontWeight: '600',
    marginBottom: '0.5rem',
  },
  pageTitle: {
    fontSize: '2rem',
    fontWeight: '600',
    marginBottom: '2rem',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
    marginBottom: '2rem',
  },
  summaryCard: {
    background: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  summaryLabel: {
    fontSize: '0.875rem',
    color: '#64748b',
    marginBottom: '0.5rem',
  },
  summaryValue: {
    fontSize: '2rem',
    fontWeight: '600',
  },
  card: {
    background: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '1rem',
  },
  noData: {
    color: '#64748b',
    textAlign: 'center',
    padding: '2rem',
  },
  alertsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  alertItem: {
    padding: '1rem',
    borderLeft: '4px solid #2563eb',
    backgroundColor: '#f8fafc',
    borderRadius: '4px',
  },
  alertHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  alertSeverity: {
    padding: '0.25rem 0.75rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  alertTime: {
    fontSize: '0.875rem',
    color: '#64748b',
  },
  alertMessage: {
    marginBottom: '0.5rem',
    color: '#1e293b',
  },
  alertStation: {
    fontSize: '0.875rem',
    color: '#64748b',
  },
};

export default App;