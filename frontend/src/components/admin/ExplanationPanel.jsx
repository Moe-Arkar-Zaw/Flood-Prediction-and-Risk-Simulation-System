import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { Brain, BarChart3, Zap, TrendingUp } from 'lucide-react';

const ExplanationPanel = ({ predictionId }) => {
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedFeature, setExpandedFeature] = useState(null);

  useEffect(() => {
    if (predictionId) {
      loadExplanation();
    }
  }, [predictionId]);

  const loadExplanation = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.explainPrediction(predictionId);
      setExplanation(res.data);
    } catch (error) {
      console.error('Error loading explanation:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!predictionId) {
    return (
      <div style={styles.placeholder}>
        <Brain size={48} color="#94a3b8" />
        <p>Select a prediction to view ML explanation</p>
      </div>
    );
  }

  if (loading) {
    return <div style={styles.loading}>Loading explanation...</div>;
  }

  if (!explanation) {
    return (
      <div style={styles.error}>
        <p>Failed to load explanation</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>
          <Brain size={22} />
          AI Model Explanation
        </h3>
        <span style={styles.confidence}>
          Confidence: {(explanation.confidence * 100).toFixed(1)}%
        </span>
      </div>

      {/* Prediction Summary */}
      <div style={styles.summaryCard}>
        <div style={styles.summaryItem}>
          <TrendingUp size={20} color="#2563eb" />
          <div>
            <div style={styles.summaryLabel}>Predicted Water Level</div>
            <div style={styles.summaryValue}>{explanation.predicted_value?.toFixed(2)} m</div>
          </div>
        </div>
        <div style={styles.summaryItem}>
          <Zap size={20} color="#f59e0b" />
          <div>
            <div style={styles.summaryLabel}>Risk Level</div>
            <div style={styles.summaryValue}>{explanation.risk_level}</div>
          </div>
        </div>
      </div>

      {/* Feature Importance */}
      <div style={styles.section}>
        <h4 style={styles.sectionTitle}>
          <BarChart3 size={18} />
          Feature Importance
        </h4>
        <div style={styles.featuresContainer}>
          {explanation.feature_importance && Object.entries(explanation.feature_importance).map(
            ([feature, importance]) => {
              const isExpanded = expandedFeature === feature;
              const importancePercent = (importance * 100).toFixed(1);
              return (
                <div
                  key={feature}
                  style={{
                    ...styles.featureCard,
                    ...(isExpanded ? styles.featureCardExpanded : {}),
                  }}
                  onClick={() => setExpandedFeature(isExpanded ? null : feature)}
                >
                  <div style={styles.featureHeader}>
                    <span style={styles.featureName}>{feature}</span>
                    <div
                      style={{
                        ...styles.importanceBar,
                        width: `${importancePercent}%`,
                      }}
                    />
                  </div>
                  <span style={styles.importanceValue}>{importancePercent}%</span>

                  {isExpanded && explanation.feature_details?.[feature] && (
                    <div style={styles.featureDetails}>
                      <p style={styles.featureDescription}>
                        {explanation.feature_details[feature].description}
                      </p>
                      <p style={styles.featureImpact}>
                        Impact: {explanation.feature_details[feature].impact}
                      </p>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Model Insights */}
      {explanation.insights && (
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Model Insights</h4>
          <div style={styles.insightsContainer}>
            {explanation.insights.map((insight, index) => (
              <div key={index} style={styles.insightItem}>
                <div style={styles.insightBullet}>•</div>
                <p style={styles.insightText}>{insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Features Used */}
      {explanation.input_features && (
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Input Features</h4>
          <div style={styles.inputGrid}>
            {Object.entries(explanation.input_features).map(([key, value]) => (
              <div key={key} style={styles.inputItem}>
                <span style={styles.inputLabel}>{key}</span>
                <span style={styles.inputValue}>
                  {typeof value === 'number' ? value.toFixed(2) : value}
                </span>
              </div>
            ))}
          </div>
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
    padding: '1.5rem',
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
    padding: '2rem',
    color: '#64748b',
  },
  error: {
    padding: '1rem',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    borderRadius: '6px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid #e2e8f0',
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.125rem',
    fontWeight: '600',
    margin: 0,
  },
  confidence: {
    padding: '0.5rem 1rem',
    backgroundColor: '#dbeafe',
    color: '#0c4a6e',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '600',
  },
  summaryCard: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
    marginBottom: '2rem',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
  },
  summaryItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '1rem',
  },
  summaryLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  summaryValue: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  section: {
    marginBottom: '2rem',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
    color: '#334155',
  },
  featuresContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  featureCard: {
    padding: '1rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  featureCardExpanded: {
    backgroundColor: '#dbeafe',
    borderColor: '#bfdbfe',
  },
  featureHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '0.5rem',
    position: 'relative',
  },
  featureName: {
    fontWeight: '600',
    color: '#334155',
    minWidth: '120px',
  },
  importanceBar: {
    height: '6px',
    backgroundColor: '#3b82f6',
    borderRadius: '3px',
    opacity: 0.6,
  },
  importanceValue: {
    marginLeft: 'auto',
    fontWeight: '600',
    color: '#2563eb',
    fontSize: '0.875rem',
  },
  featureDetails: {
    marginTop: '1rem',
    paddingTop: '1rem',
    borderTop: '1px solid #cbd5e1',
  },
  featureDescription: {
    fontSize: '0.875rem',
    color: '#475569',
    margin: '0 0 0.5rem 0',
  },
  featureImpact: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#0c4a6e',
    margin: 0,
  },
  insightsContainer: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '6px',
    padding: '1rem',
  },
  insightItem: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  insightItem: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  insightBullet: {
    color: '#10b981',
    fontWeight: 'bold',
    minWidth: '1rem',
  },
  insightText: {
    color: '#065f46',
    margin: 0,
    fontSize: '0.875rem',
    lineHeight: '1.5',
  },
  inputGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
  },
  inputItem: {
    display: 'flex',
    flexDirection: 'column',
    padding: '0.75rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
  },
  inputLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.25rem',
  },
  inputValue: {
    fontSize: '1rem',
    fontWeight: '700',
    color: '#1e293b',
  },
};

export default ExplanationPanel;
