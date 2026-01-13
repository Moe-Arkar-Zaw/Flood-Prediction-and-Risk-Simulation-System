import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import SeverityBadge from '../common/SeverityBadge';

const StationMonitoring = () => {
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [stationData, setStationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);

  useEffect(() => {
    loadStations();
  }, []);

  const loadStations = async () => {
    try {
      const res = await adminAPI.getStations();
      setStations(res.data);
      if (res.data.length > 0) {
        setSelectedStation(res.data[0].station_id);
      }
    } catch (error) {
      console.error('Error loading stations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedStation) {
      loadStationData();
    }
  }, [selectedStation]);

  const loadStationData = async () => {
    try {
      const res = await adminAPI.getStationLatest(selectedStation);
      setStationData(res.data);
    } catch (error) {
      console.error('Error loading station data:', error);
    }
  };

  const handleManualScrape = async () => {
    setScraping(true);
    try {
      await adminAPI.triggerScrape();
      alert('Scraping completed successfully');
      loadStationData();
    } catch (error) {
      console.error('Scraping failed:', error);
      alert('Scraping failed');
    } finally {
      setScraping(false);
    }
  };

  const getTrustColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getTrendIcon = (trend) => {
    if (trend === 'rising') return <TrendingUp size={18} color="#ef4444" />;
    if (trend === 'falling') return <TrendingDown size={18} color="#10b981" />;
    return <Minus size={18} color="#64748b" />;
  };

  if (loading) return <div style={styles.loading}>Loading stations...</div>;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Station Data Monitoring</h2>
        <button 
          onClick={handleManualScrape}
          disabled={scraping}
          style={{...styles.btn, ...styles.btnPrimary}}
        >
          <RefreshCw size={16} />
          {scraping ? 'Scraping...' : 'Manual Scrape'}
        </button>
      </div>

      <div style={styles.grid}>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Select Station</h3>
          <select 
            value={selectedStation || ''}
            onChange={(e) => setSelectedStation(e.target.value)}
            style={styles.select}
          >
            {stations.map(station => (
              <option key={station.station_id} value={station.station_id}>
                {station.station_name}
              </option>
            ))}
          </select>

          <div style={styles.stationList}>
            {stations.map(station => (
              <div 
                key={station.station_id}
                style={{
                  ...styles.stationItem,
                  ...(selectedStation === station.station_id ? styles.stationItemActive : {})
                }}
                onClick={() => setSelectedStation(station.station_id)}
              >
                <div style={styles.stationInfo}>
                  <div style={styles.stationName}>{station.station_name}</div>
                  <div style={styles.stationMeta}>{station.river_name} • {station.district}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {stationData && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Latest Reading</h3>
            
            <div style={styles.dataGrid}>
              <div style={styles.dataCard}>
                <div style={styles.dataLabel}>Water Level</div>
                <div style={styles.dataValue}>{stationData.current_level} m</div>
              </div>

              <div style={styles.dataCard}>
                <div style={styles.dataLabel}>Severity</div>
                <div style={styles.dataValue}>
                  <SeverityBadge severity={stationData.severity} />
                </div>
              </div>

              <div style={styles.dataCard}>
                <div style={styles.dataLabel}>Trend</div>
                <div style={styles.dataValue}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                    {getTrendIcon(stationData.trend)}
                    <span style={{textTransform: 'capitalize'}}>{stationData.trend}</span>
                  </div>
                </div>
              </div>

              <div style={styles.dataCard}>
                <div style={styles.dataLabel}>Trust Score</div>
                <div style={styles.dataValue}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                    <div style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: getTrustColor(stationData.trust_score)
                    }} />
                    <span style={{color: getTrustColor(stationData.trust_score)}}>
                      {stationData.trust_score?.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              <div style={styles.dataCard}>
                <div style={styles.dataLabel}>Last Updated</div>
                <div style={styles.dataValue}>
                  {new Date(stationData.last_updated).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '2rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '600',
    color: '#1e293b',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  btnPrimary: {
    backgroundColor: '#2563eb',
    color: 'white',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 2fr',
    gap: '1.5rem',
  },
  card: {
    background: 'white',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    fontSize: '1.125rem',
    fontWeight: '600',
    marginBottom: '1rem',
    color: '#1e293b',
  },
  select: {
    width: '100%',
    padding: '0.5rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    marginBottom: '1rem',
  },
  stationList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  stationItem: {
    padding: '0.75rem',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background 0.2s',
    border: '1px solid #e2e8f0',
  },
  stationItemActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#2563eb',
  },
  stationInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  stationName: {
    fontWeight: '500',
    color: '#1e293b',
  },
  stationMeta: {
    fontSize: '0.875rem',
    color: '#64748b',
  },
  dataGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
  },
  dataCard: {
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
  },
  dataLabel: {
    fontSize: '0.875rem',
    color: '#64748b',
    marginBottom: '0.5rem',
  },
  dataValue: {
    fontSize: '1.125rem',
    fontWeight: '600',
    color: '#1e293b',
  },
  loading: {
    textAlign: 'center',
    padding: '2rem',
    color: '#64748b',
  },
};

export default StationMonitoring;