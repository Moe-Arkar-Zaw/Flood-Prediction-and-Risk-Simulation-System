import React from 'react';
import { AlertCircle, AlertTriangle, AlertOctagon, CheckCircle } from 'lucide-react';

const SeverityBadge = ({ severity, size = 'md' }) => {
  const severityConfig = {
    NORMAL: {
      color: '#10b981',
      bgColor: '#d1fae5',
      icon: CheckCircle,
      label: 'Normal',
      borderColor: '#6ee7b7',
    },
    ALERT: {
      color: '#eab308',
      bgColor: '#fef3c7',
      icon: AlertCircle,
      label: 'Alert',
      borderColor: '#fde047',
    },
    WARNING: {
      color: '#f59e0b',
      bgColor: '#fed7aa',
      icon: AlertTriangle,
      label: 'Warning',
      borderColor: '#fdba74',
    },
    DANGER: {
      color: '#ef4444',
      bgColor: '#fee2e2',
      icon: AlertOctagon,
      label: 'Danger',
      borderColor: '#fca5a5',
    },
  };

  const config = severityConfig[severity?.toUpperCase()] || severityConfig.NORMAL;
  const Icon = config.icon;

  const sizeConfig = {
    sm: { padding: '0.25rem 0.5rem', fontSize: '0.75rem', iconSize: 14 },
    md: { padding: '0.5rem 1rem', fontSize: '0.875rem', iconSize: 18 },
    lg: { padding: '0.75rem 1.5rem', fontSize: '1rem', iconSize: 22 },
  };

  const sizeStyle = sizeConfig[size];

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: sizeStyle.padding,
        backgroundColor: config.bgColor,
        color: config.color,
        border: `1px solid ${config.borderColor}`,
        borderRadius: '6px',
        fontSize: sizeStyle.fontSize,
        fontWeight: '600',
      }}
    >
      <Icon size={sizeStyle.iconSize} />
      <span>{config.label}</span>
    </div>
  );
};

export default SeverityBadge;
