import React, { useState, useEffect } from 'react';
import { publicAPI } from '../../services/api';
import { Waves, BarChart3, TrendingUp } from 'lucide-react';

const BasinComparison = () => {
  const [basins, setBasins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBasinRisk();
  }, []);

  const loadBasinRisk = async () => {
    try {
      const res = await publicAPI.getBasinRisk();
      setBasins(res.data);
    } catch (error) {
      console.error('Error loading basin risk:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    const level = riskLevel.toLowerCase();
    if (level === 'critical' || level === 'danger') return '#ef4444';
    if (level === 'high' || level === 'warning') return '#f59e0b';
    if (level === 'medium' || level === 'alert') return '#eab308';
    return '#10b981';
  };

  const getBarColor = (riskScore) => {
    if (riskScore >= 75) return '#ef4444';
    if (riskScore >= 50) return '#f59e0b';
    if (riskScore >= 25) return '#eab308';
    return '#10b981';
  };

  if (loading) {
    return <div style={styles.loading}>Loading basin data...</div>;
  }

  const maxRisk = Math.max(...basins.map((b) => b.risk_score || 0));
  const sortedBasins = [...basins].sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>
          <Waves size={22} />
          Basin Risk Comparison
        </h3>
      </div>

      {basins.length === 0 ? (
        <p style={styles.noData}>No basin data available</p>
      ) : (
        <div style={styles.content}>
          {/* Table View */}
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={{ ...styles.th, textAlign: 'left' }}>Basin Name</th>
                  <th style={styles.th}>Risk Score</th>
                  <th style={styles.th}>Stations</th>
                  <th style={styles.th}>Flood Potential</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedBasins.map((basin) => (
                  <tr key={basin.basin_id} style={styles.tableRow}>
                    <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>
                      {basin.basin_name}
                    </td>
                    <td style={styles.td}>
                      <span style={styles.riskScore}>{basin.risk_score?.toFixed(1) || 0}</span>
                    </td>
                    <td style={styles.td}>{basin.station_count || 0}</td>
                    <td style={styles.td}>
                      <div style={styles.miniBar}>
                        <div
                          style={{
                            ...styles.miniBarFill,
                            width: `${(basin.flood_potential || 0)}%`,
                            backgroundColor: getBarColor(basin.flood_potential || 0),
                          }}
                        />
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.statusBadge,
                          borderColor: getRiskColor(basin.risk_level || 'LOW'),
                          color: getRiskColor(basin.risk_level || 'LOW'),
                        }}
                      >
                        {basin.risk_level || 'NORMAL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Chart View */}
          <div style={styles.chartContainer}>
            <h4 style={styles.chartTitle}>
              <BarChart3 size={18} />
              Risk Score Comparison
            </h4>
            <div style={styles.barsContainer}>
              {sortedBasins.map((basin) => (
                <div key={basin.basin_id} style={styles.barItem}>
                  <div style={styles.barLabel}>{basin.basin_name}</div>
                  <div style={styles.barWrapper}>
                    <div
                      style={{
                        ...styles.bar,
                        width: `${(basin.risk_score / maxRisk) * 100}%`,
                        backgroundColor: getBarColor(basin.risk_score || 0),
                      }}
                    />
                  </div>
                  <div style={styles.barValue}>{basin.risk_score?.toFixed(1) || 0}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Insights */}
          <div style={styles.insightsContainer}>
            <h4 style={styles.insightsTitle}>
              <TrendingUp size={18} />
              Key Insights
            </h4>
            <div style={styles.insightsList}>
              <div style={styles.insight}>
                <span style={styles.insightLabel}>Highest Risk Basin:</span>
                <span style={styles.insightValue}>{sortedBasins[0]?.basin_name}</span>
              </div>
              <div style={styles.insight}>
                <span style={styles.insightLabel}>Average Risk Score:</span>
                <span style={styles.insightValue}>
                  {(
                    basins.reduce((sum, b) => sum + (b.risk_score || 0), 0) / basins.length
                  ).toFixed(1)}
                </span>
              </div>
              <div style={styles.insight}>
                <span style={styles.insightLabel}>Total Monitored Stations:</span>
                <span style={styles.insightValue}>
                  {basins.reduce((sum, b) => sum + (b.station_count || 0), 0)}
                </span>
              </div>
              <div style={styles.insight}>
                <span style={styles.insightLabel}>Critical Basins:</span>
                <span style={styles.insightValue}>
                  {basins.filter((b) => b.risk_level === 'CRITICAL' || b.risk_level === 'DANGER')
                    .length}
                </span>
              </div>
            </div>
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
    padding: '2rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  header: {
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
  noData: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '2rem',
    margin: 0,
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  tableHeader: {
    backgroundColor: '#f1f5f9',
    borderBottom: '2px solid #e2e8f0',
  },
  th: {
    padding: '1rem',
    textAlign: 'center',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  tableRow: {
    borderBottom: '1px solid #e2e8f0',
    transition: 'background-color 0.2s',
  },
  td: {
    padding: '1rem',
    textAlign: 'center',
    color: '#475569',
  },
  riskScore: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  miniBar: {
    height: '6px',
    backgroundColor: '#e2e8f0',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.25rem 0.75rem',
    border: '1px solid',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  chartContainer: {
    backgroundColor: '#f8fafc',
    padding: '1.5rem',
    borderRadius: '8px',
  },
  chartTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 1.5rem 0',
    color: '#334155',
  },
  barsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  barItem: {
    display: 'grid',
    gridTemplateColumns: '150px 1fr 50px',
    gap: '1rem',
    alignItems: 'center',
  },
  barLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#334155',
  },
  barWrapper: {
    height: '20px',
    backgroundColor: '#e2e8f0',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  barValue: {
    textAlign: 'right',
    fontSize: '0.875rem',
    fontWeight: '700',
    color: '#1e293b',
  },
  insightsContainer: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    padding: '1.5rem',
    borderRadius: '8px',
  },
  insightsTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 1rem 0',
    color: '#065f46',
  },
  insightsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
  },
  insight: {
    display: 'flex',
    flexDirection: 'column',
    padding: '0.75rem',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: '6px',
  },
  insightLabel: {
    fontSize: '0.75rem',
    color: '#65a30d',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.25rem',
  },
  insightValue: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#15803d',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '3rem 2rem',
    color: '#64748b',
  },
};

export default BasinComparison;
