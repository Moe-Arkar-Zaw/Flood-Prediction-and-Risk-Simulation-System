import React, { useState, useEffect } from 'react';
import { publicAPI } from '../../services/api';
import { AlertCircle, TrendingUp, TrendingDown, Droplets } from 'lucide-react';
import SeverityBadge from '../common/SeverityBadge';

const CriticalStations = () => {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCriticalStations();
  }, []);

  const loadCriticalStations = async () => {
    try {
      const res = await publicAPI.getCriticalStations(5);
      setStations(res.data);
    } catch (error) {
      console.error('Error loading critical stations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityFromWaterLevel = (waterLevel, thresholds) => {
    if (!thresholds) return 'NORMAL';
    if (waterLevel >= thresholds.danger) return 'DANGER';
    if (waterLevel >= thresholds.warning) return 'WARNING';
    if (waterLevel >= thresholds.alert) return 'ALERT';
    return 'NORMAL';
  };

  const getTrendIndicator = (currentLevel, normalLevel) => {
    const change = currentLevel - normalLevel;
    if (change > 0.5) {
      return { icon: TrendingUp, color: '#ef4444', label: 'Rising' };
    } else if (change < -0.5) {
      return { icon: TrendingDown, color: '#10b981', label: 'Falling' };
    }
    return { icon: Droplets, color: '#64748b', label: 'Stable' };
  };

  if (loading) {
    return <div style={styles.loading}>Loading critical stations...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>
          <AlertCircle size={22} />
          Critical Stations
        </h3>
        <span style={styles.subtitle}>Top {stations.length} at-risk locations</span>
      </div>

      {stations.length === 0 ? (
        <p style={styles.noData}>No critical stations at this time</p>
      ) : (
        <div style={styles.stationsList}>
          {stations.map((station, index) => {
            const severity = getSeverityFromWaterLevel(
              station.current_level,
              station.thresholds
            );
            const trend = getTrendIndicator(station.current_level, station.normal_level);
            const TrendIcon = trend.icon;
            const riskPercentage = station.risk_percentage || 0;

            return (
              <div key={station.station_id} style={styles.stationCard}>
                <div style={styles.stationRank}>#{index + 1}</div>

                <div style={styles.stationContent}>
                  <div style={styles.stationHeader}>
                    <h4 style={styles.stationName}>{station.station_name}</h4>
                    <SeverityBadge severity={severity} />
                  </div>

                  <p style={styles.stationLocation}>{station.basin_name}</p>

                  <div style={styles.metricsGrid}>
                    <div style={styles.metric}>
                      <span style={styles.metricLabel}>Current Level</span>
                      <div style={styles.metricValue}>
                        {station.current_level.toFixed(2)} m
                      </div>
                    </div>

                    <div style={styles.metric}>
                      <span style={styles.metricLabel}>Normal Level</span>
                      <span style={styles.metricSecondary}>
                        {station.normal_level.toFixed(2)} m
                      </span>
                    </div>

                    <div style={styles.metric}>
                      <span style={styles.metricLabel}>Risk Level</span>
                      <div style={styles.riskBar}>
                        <div
                          style={{
                            ...styles.riskBarFill,
                            width: `${riskPercentage}%`,
                            backgroundColor:
                              riskPercentage >= 75
                                ? '#ef4444'
                                : riskPercentage >= 50
                                ? '#f59e0b'
                                : '#eab308',
                          }}
                        />
                      </div>
                      <span style={styles.riskPercent}>{riskPercentage.toFixed(0)}%</span>
                    </div>
                  </div>

                  <div style={styles.stationFooter}>
                    <div style={styles.trendIndicator}>
                      <TrendIcon size={16} color={trend.color} />
                      <span style={{ color: trend.color }}>{trend.label}</span>
                    </div>
                    <span style={styles.lastUpdate}>
                      Updated {new Date(station.last_updated).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    backgroundColor: 'white',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    padding: '2rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
    paddingBottom: '1rem',
    borderBottom: '2px solid #e2e8f0',
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.25rem',
    fontWeight: '700',
    margin: 0,
    color: '#1e293b',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748b',
  },
  noData: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '2rem',
    margin: 0,
  },
  stationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  stationCard: {
    display: 'flex',
    gap: '1rem',
    padding: '1.5rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    transition: 'all 0.2s',
  },
  stationRank: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '50px',
    height: '50px',
    backgroundColor: '#dbeafe',
    color: '#0c4a6e',
    fontSize: '1.25rem',
    fontWeight: '700',
    borderRadius: '50%',
    flexShrink: 0,
  },
  stationContent: {
    flex: 1,
  },
  stationHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '0.5rem',
    gap: '1rem',
  },
  stationName: {
    fontSize: '1.125rem',
    fontWeight: '700',
    margin: 0,
    color: '#1e293b',
  },
  stationLocation: {
    fontSize: '0.875rem',
    color: '#64748b',
    margin: '0 0 1rem 0',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
    marginBottom: '1rem',
  },
  metric: {
    display: 'flex',
    flexDirection: 'column',
  },
  metricLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.25rem',
  },
  metricValue: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  metricSecondary: {
    fontSize: '0.95rem',
    color: '#475569',
    fontWeight: '600',
  },
  riskBar: {
    width: '100%',
    height: '6px',
    backgroundColor: '#e2e8f0',
    borderRadius: '3px',
    overflow: 'hidden',
    marginBottom: '0.25rem',
  },
  riskBarFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  riskPercent: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#334155',
  },
  stationFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.875rem',
    color: '#64748b',
    paddingTop: '1rem',
    borderTop: '1px solid #cbd5e1',
  },
  trendIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontWeight: '600',
  },
  lastUpdate: {
    fontSize: '0.75rem',
    color: '#94a3b8',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '3rem 2rem',
    color: '#64748b',
  },
};

export default CriticalStations;
