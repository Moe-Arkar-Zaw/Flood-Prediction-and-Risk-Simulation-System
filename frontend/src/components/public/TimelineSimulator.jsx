import React, { useState, useEffect } from 'react';
import { publicAPI } from '../../services/api';
import {
  Clock,
  ChevronRight,
  AlertCircle,
  Droplets,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import SeverityBadge from '../common/SeverityBadge';

const TimelineSimulator = ({ stationId }) => {
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (stationId) {
      loadTimeline();
    }
  }, [stationId]);

  const loadTimeline = async () => {
    try {
      setLoading(true);
      const res = await publicAPI.getFloodTimeline(stationId);
      setTimeline(res.data);
    } catch (error) {
      console.error('Error loading timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverity = (waterLevel, thresholds) => {
    if (!thresholds) return 'NORMAL';
    if (waterLevel >= thresholds.danger) return 'DANGER';
    if (waterLevel >= thresholds.warning) return 'WARNING';
    if (waterLevel >= thresholds.alert) return 'ALERT';
    return 'NORMAL';
  };

  const getTrendIcon = (trend) => {
    if (trend > 0) return <TrendingUp size={16} color="#ef4444" />;
    if (trend < 0) return <TrendingDown size={16} color="#10b981" />;
    return <Minus size={16} color="#64748b" />;
  };

  if (!stationId) {
    return (
      <div style={styles.placeholder}>
        <Clock size={48} color="#94a3b8" />
        <p>Select a station to view flood timeline simulation</p>
      </div>
    );
  }

  if (loading) {
    return <div style={styles.loading}>Loading timeline...</div>;
  }

  if (timeline.length === 0) {
    return (
      <div style={styles.error}>
        <AlertCircle size={24} />
        <p>No timeline data available</p>
      </div>
    );
  }

  const selectedEvent = timeline[selectedIndex];
  const maxLevel = Math.max(...timeline.map((t) => t.water_level));
  const minLevel = Math.min(...timeline.map((t) => t.water_level));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>
          <Clock size={22} />
          Flood Timeline Simulation
        </h3>
        <span style={styles.hoursLabel}>{selectedEvent.hours_from_now}h from now</span>
      </div>

      {/* Timeline Visualization */}
      <div style={styles.timelineVisualization}>
        <div style={styles.graphContainer}>
          <svg
            style={styles.graph}
            viewBox="0 0 100 50"
            preserveAspectRatio="none"
          >
            {/* Grid lines */}
            {[0, 25, 50, 75, 100].map((v) => (
              <line
                key={`h${v}`}
                x1="0"
                y1={v}
                x2="100"
                y2={v}
                stroke="#e2e8f0"
                strokeWidth="0.2"
              />
            ))}

            {/* Water level line */}
            <polyline
              points={timeline
                .map((t, i) => {
                  const x = (i / (timeline.length - 1)) * 100;
                  const y = 50 - ((t.water_level - minLevel) / (maxLevel - minLevel)) * 50;
                  return `${x},${y}`;
                })
                .join(' ')}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />

            {/* Danger threshold line */}
            {timeline[0]?.thresholds && (
              <line
                x1="0"
                y1={50 - ((timeline[0].thresholds.danger - minLevel) / (maxLevel - minLevel)) * 50}
                x2="100"
                y2={50 - ((timeline[0].thresholds.danger - minLevel) / (maxLevel - minLevel)) * 50}
                stroke="#ef4444"
                strokeWidth="0.3"
                strokeDasharray="2,2"
              />
            )}

            {/* Current selection marker */}
            <circle
              cx={(selectedIndex / (timeline.length - 1)) * 100}
              cy={
                50 - ((selectedEvent.water_level - minLevel) / (maxLevel - minLevel)) * 50
              }
              r="1"
              fill="#2563eb"
            />
          </svg>
        </div>

        {/* Timeline points */}
        <div style={styles.timelinePoints}>
          {timeline.map((event, index) => (
            <button
              key={index}
              onClick={() => setSelectedIndex(index)}
              style={{
                ...styles.timelinePoint,
                ...(index === selectedIndex ? styles.timelinePointActive : {}),
              }}
              title={`${event.hours_from_now}h: ${event.water_level.toFixed(2)}m`}
            />
          ))}
        </div>
      </div>

      {/* Details Panel */}
      <div style={styles.detailsPanel}>
        <div style={styles.detailsGrid}>
          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Water Level</span>
            <span style={styles.detailValue}>{selectedEvent.water_level.toFixed(2)} m</span>
          </div>

          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Severity</span>
            <SeverityBadge
              severity={getSeverity(selectedEvent.water_level, selectedEvent.thresholds)}
            />
          </div>

          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Trend</span>
            <div style={styles.trendBox}>
              {getTrendIcon(selectedEvent.trend_rate)}
              <span style={styles.trendLabel}>
                {selectedEvent.trend_rate > 0
                  ? `+${selectedEvent.trend_rate.toFixed(2)}m/h`
                  : `${selectedEvent.trend_rate.toFixed(2)}m/h`}
              </span>
            </div>
          </div>

          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Flood Risk</span>
            <div style={styles.riskIndicator}>
              <div
                style={{
                  ...styles.riskBar,
                  width: `${(selectedEvent.flood_risk_percent || 0)}%`,
                }}
              />
            </div>
            <span style={styles.riskPercent}>{(selectedEvent.flood_risk_percent || 0).toFixed(1)}%</span>
          </div>

          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Rainfall</span>
            <span style={styles.detailValue}>{selectedEvent.rainfall?.toFixed(1) || 'N/A'} mm</span>
          </div>

          <div style={styles.detailBox}>
            <span style={styles.detailLabel}>Temperature</span>
            <span style={styles.detailValue}>{selectedEvent.temperature?.toFixed(1) || 'N/A'}°C</span>
          </div>
        </div>
      </div>

      {/* Alert Thresholds */}
      {selectedEvent.thresholds && (
        <div style={styles.thresholdsContainer}>
          <h4 style={styles.thresholdsTitle}>
            <Droplets size={18} />
            Alert Thresholds
          </h4>
          <div style={styles.thresholdsGrid}>
            <div style={styles.threshold}>
              <span style={styles.thresholdLabel}>Normal</span>
              <span style={styles.thresholdValue}>
                {selectedEvent.thresholds.normal?.toFixed(2) || 'N/A'} m
              </span>
            </div>
            <div style={styles.threshold}>
              <span style={styles.thresholdLabel}>Alert</span>
              <span style={{ ...styles.thresholdValue, color: '#eab308' }}>
                {selectedEvent.thresholds.alert.toFixed(2)} m
              </span>
            </div>
            <div style={styles.threshold}>
              <span style={styles.thresholdLabel}>Warning</span>
              <span style={{ ...styles.thresholdValue, color: '#f59e0b' }}>
                {selectedEvent.thresholds.warning.toFixed(2)} m
              </span>
            </div>
            <div style={styles.threshold}>
              <span style={styles.thresholdLabel}>Danger</span>
              <span style={{ ...styles.thresholdValue, color: '#ef4444' }}>
                {selectedEvent.thresholds.danger.toFixed(2)} m
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div style={styles.navigation}>
        <button
          onClick={() => setSelectedIndex(Math.max(0, selectedIndex - 1))}
          disabled={selectedIndex === 0}
          style={{ ...styles.navBtn, ...(selectedIndex === 0 ? styles.navBtnDisabled : {}) }}
        >
          ← Previous
        </button>
        <span style={styles.navInfo}>
          {selectedIndex + 1} / {timeline.length}
        </span>
        <button
          onClick={() => setSelectedIndex(Math.min(timeline.length - 1, selectedIndex + 1))}
          disabled={selectedIndex === timeline.length - 1}
          style={{
            ...styles.navBtn,
            ...(selectedIndex === timeline.length - 1 ? styles.navBtnDisabled : {}),
          }}
        >
          Next <ChevronRight size={18} />
        </button>
      </div>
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
  placeholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4rem 2rem',
    color: '#94a3b8',
    textAlign: 'center',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '3rem 2rem',
    color: '#64748b',
  },
  error: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
    padding: '2rem',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    borderRadius: '6px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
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
  hoursLabel: {
    padding: '0.5rem 1rem',
    backgroundColor: '#dbeafe',
    color: '#0c4a6e',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '600',
  },
  timelineVisualization: {
    marginBottom: '2rem',
  },
  graphContainer: {
    height: '200px',
    marginBottom: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    padding: '1rem',
  },
  graph: {
    width: '100%',
    height: '100%',
  },
  timelinePoints: {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
  },
  timelinePoint: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#cbd5e1',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  timelinePointActive: {
    backgroundColor: '#2563eb',
    width: '12px',
    height: '12px',
  },
  detailsPanel: {
    marginBottom: '2rem',
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
  },
  detailBox: {
    display: 'flex',
    flexDirection: 'column',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
  },
  detailLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.5rem',
  },
  detailValue: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  trendBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  trendLabel: {
    fontSize: '1rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  riskIndicator: {
    height: '8px',
    backgroundColor: '#e2e8f0',
    borderRadius: '4px',
    overflow: 'hidden',
    marginBottom: '0.25rem',
  },
  riskBar: {
    height: '100%',
    backgroundColor: '#3b82f6',
    transition: 'width 0.3s ease',
  },
  riskPercent: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#1e293b',
  },
  thresholdsContainer: {
    marginBottom: '2rem',
    padding: '1.5rem',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '8px',
  },
  thresholdsTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
    color: '#065f46',
  },
  thresholdsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '1rem',
  },
  threshold: {
    display: 'flex',
    flexDirection: 'column',
    padding: '0.75rem',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: '6px',
  },
  thresholdLabel: {
    fontSize: '0.75rem',
    color: '#65a30d',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.25rem',
  },
  thresholdValue: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#15803d',
  },
  navigation: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
  },
  navBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  navBtnDisabled: {
    backgroundColor: '#cbd5e1',
    cursor: 'not-allowed',
  },
  navInfo: {
    fontSize: '0.875rem',
    color: '#64748b',
    fontWeight: '600',
  },
};

export default TimelineSimulator;
