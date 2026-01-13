import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { Zap, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import ExplanationPanel from './ExplanationPanel';
import SeverityBadge from '../common/SeverityBadge';

const PredictionPanel = () => {
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);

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
      loadPredictions();
    }
  }, [selectedStation]);

  const loadPredictions = async () => {
    try {
      const res = await adminAPI.getPredictionTimeline(selectedStation);
      setPredictions(res.data);
      if (res.data.length > 0) {
        setSelectedPrediction(res.data[0]);
      }
    } catch (error) {
      console.error('Error loading predictions:', error);
    }
  };

  const handleRunPrediction = async () => {
    if (!selectedStation) {
      alert('Please select a station');
      return;
    }
    setPredicting(true);
    try {
      await adminAPI.runPrediction(selectedStation);
      loadPredictions();
      alert('Prediction completed successfully');
    } catch (error) {
      console.error('Error running prediction:', error);
      alert('Failed to run prediction');
    } finally {
      setPredicting(false);
    }
  };

  const getSeverityLevel = (waterLevel, thresholds) => {
    if (!thresholds) return 'NORMAL';
    if (waterLevel >= thresholds.danger) return 'DANGER';
    if (waterLevel >= thresholds.warning) return 'WARNING';
    if (waterLevel >= thresholds.alert) return 'ALERT';
    return 'NORMAL';
  };

  const getTrendIndicator = (trend) => {
    if (trend > 0) {
      return { icon: TrendingUp, color: '#ef4444', label: 'Rising' };
    } else if (trend < 0) {
      return { icon: TrendingDown, color: '#10b981', label: 'Falling' };
    }
    return { icon: TrendingUp, color: '#64748b', label: 'Stable' };
  };

  if (loading) {
    return <div style={styles.loading}>Loading stations...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.grid}>
        {/* Left Panel - Predictions List */}
        <div style={styles.leftPanel}>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>
              <Zap size={20} />
              Run Predictions
            </h3>

            <div style={styles.formGroup}>
              <label style={styles.label}>Select Station</label>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                style={styles.select}
              >
                {stations.map((station) => (
                  <option key={station.station_id} value={station.station_id}>
                    {station.station_name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleRunPrediction}
              disabled={predicting}
              style={{ ...styles.btn, ...styles.btnPrimary, width: '100%' }}
            >
              <Zap size={18} />
              {predicting ? 'Running Prediction...' : 'Run Prediction'}
            </button>

            <div style={styles.divider} />

            <h4 style={styles.sectionTitle}>
              <Calendar size={18} />
              Prediction History
            </h4>

            {predictions.length === 0 ? (
              <p style={styles.noData}>No predictions available</p>
            ) : (
              <div style={styles.predictionsList}>
                {predictions.map((pred) => {
                  const isSelected = selectedPrediction?.id === pred.id;
                  const severity = getSeverityLevel(
                    pred.predicted_value,
                    pred.thresholds
                  );
                  const TrendIcon = getTrendIndicator(pred.trend_direction).icon;

                  return (
                    <button
                      key={pred.id}
                      onClick={() => setSelectedPrediction(pred)}
                      style={{
                        ...styles.predictionItem,
                        ...(isSelected ? styles.predictionItemActive : {}),
                      }}
                    >
                      <div style={styles.predictionHeader}>
                        <div style={styles.predictionTime}>
                          {new Date(pred.timestamp).toLocaleString()}
                        </div>
                        <TrendIcon
                          size={16}
                          color={getTrendIndicator(pred.trend_direction).color}
                        />
                      </div>
                      <div style={styles.predictionValue}>
                        {pred.predicted_value.toFixed(2)} m
                      </div>
                      <SeverityBadge severity={severity} size="sm" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Details */}
        <div style={styles.rightPanel}>
          {selectedPrediction ? (
            <>
              <div style={styles.card}>
                <h3 style={styles.cardTitle}>Prediction Details</h3>

                <div style={styles.detailsGrid}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Predicted Water Level</span>
                    <span style={styles.detailValue}>
                      {selectedPrediction.predicted_value.toFixed(2)} m
                    </span>
                  </div>

                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Current Level</span>
                    <span style={styles.detailValue}>
                      {selectedPrediction.current_value?.toFixed(2) || 'N/A'} m
                    </span>
                  </div>

                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Change</span>
                    <span
                      style={{
                        ...styles.detailValue,
                        color:
                          selectedPrediction.trend_direction > 0
                            ? '#ef4444'
                            : '#10b981',
                      }}
                    >
                      {selectedPrediction.trend_direction > 0 ? '+' : ''}
                      {selectedPrediction.trend_direction.toFixed(2)} m
                    </span>
                  </div>

                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Severity</span>
                    <SeverityBadge
                      severity={getSeverityLevel(
                        selectedPrediction.predicted_value,
                        selectedPrediction.thresholds
                      )}
                    />
                  </div>

                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Confidence</span>
                    <span style={styles.detailValue}>
                      {(selectedPrediction.confidence * 100).toFixed(1)}%
                    </span>
                  </div>

                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Time Horizon</span>
                    <span style={styles.detailValue}>
                      {selectedPrediction.hours_ahead} hours
                    </span>
                  </div>
                </div>
              </div>

              <ExplanationPanel predictionId={selectedPrediction.id} />
            </>
          ) : (
            <div style={styles.card}>
              <p style={styles.noData}>
                Select a prediction to view details and explanations
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '350px 1fr',
    gap: '2rem',
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  card: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.125rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
  },
  formGroup: {
    marginBottom: '1rem',
  },
  label: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: '#334155',
  },
  select: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    backgroundColor: 'white',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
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
  divider: {
    height: '1px',
    backgroundColor: '#e2e8f0',
    margin: '1.5rem 0',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.95rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
    color: '#334155',
  },
  noData: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '2rem 1rem',
    margin: 0,
  },
  predictionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    maxHeight: '400px',
    overflowY: 'auto',
  },
  predictionItem: {
    padding: '1rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left',
  },
  predictionItemActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#3b82f6',
  },
  predictionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  predictionTime: {
    fontSize: '0.75rem',
    color: '#64748b',
  },
  predictionValue: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '0.5rem',
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1rem',
  },
  detailItem: {
    display: 'flex',
    flexDirection: 'column',
    padding: '1rem',
    backgroundColor: '#f8fafc',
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
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '4rem 2rem',
    color: '#64748b',
  },
};

export default PredictionPanel;
