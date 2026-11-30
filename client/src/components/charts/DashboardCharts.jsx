import React from 'react';

// 1. Complaint Trend Line / Area Chart
export function ComplaintTrendChart({ trends = [] }) {
  if (!trends || trends.length === 0) {
    return <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No trend data</div>;
  }

  const height = 180;
  const width = 500;
  const padding = 30;

  const maxVal = Math.max(...trends.map(t => Math.max(t.reported, t.resolved, 5)), 6);

  const getX = (idx) => padding + (idx / (trends.length - 1)) * (width - padding * 2);
  const getY = (val) => height - padding - (val / maxVal) * (height - padding * 2);

  // Generate path data
  const reportedPoints = trends.map((t, i) => `${getX(i)},${getY(t.reported)}`).join(' ');
  const resolvedPoints = trends.map((t, i) => `${getX(i)},${getY(t.resolved)}`).join(' ');

  const reportedArea = `${getX(0)},${height - padding} ${reportedPoints} ${getX(trends.length - 1)},${height - padding}`;
  const resolvedArea = `${getX(0)},${height - padding} ${resolvedPoints} ${getX(trends.length - 1)},${height - padding}`;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px', marginBottom: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '10px', height: '3px', backgroundColor: '#DC2626' }}></span> New Complaints
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '10px', height: '3px', backgroundColor: 'var(--primary)' }}></span> Resolved Issues
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = height - padding - ratio * (height - padding * 2);
          const label = Math.round(ratio * maxVal);
          return (
            <g key={idx}>
              <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--border-color)" strokeDasharray="3,3" />
              <text x={padding - 6} y={y + 3} fontSize="9" fill="var(--text-muted)" textAnchor="end">{label}</text>
            </g>
          );
        })}

        {/* Areas */}
        <polygon points={reportedArea} fill="rgba(220, 38, 38, 0.08)" />
        <polygon points={resolvedArea} fill="rgba(23, 107, 77, 0.12)" />

        {/* Lines */}
        <polyline points={reportedPoints} fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={resolvedPoints} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Dots & Labels */}
        {trends.map((t, idx) => (
          <g key={idx}>
            <circle cx={getX(idx)} cy={getY(t.reported)} r="4" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2" />
            <circle cx={getX(idx)} cy={getY(t.resolved)} r="4" fill="#FFFFFF" stroke="var(--primary)" strokeWidth="2" />
            <text x={getX(idx)} y={height - 10} fontSize="10" fill="var(--text-secondary)" textAnchor="middle">
              {t.day}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// 2. Category Distribution Bar Chart
export function CategoryBarChart({ categories = [] }) {
  if (!categories || categories.length === 0) {
    return <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No category data</div>;
  }

  const total = categories.reduce((sum, c) => sum + c.count, 0) || 1;

  const COLORS = ['var(--primary)', '#2563EB', '#D97706', '#EA580C', '#16A34A', '#DC2626', '#7C3AED'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {categories.map((cat, idx) => {
        const pct = Math.round((cat.count / total) * 100);
        const color = COLORS[idx % COLORS.length];

        return (
          <div key={cat._id} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span style={{ fontWeight: 500, color: 'var(--text-main)', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {cat._id}
              </span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                {cat.count} ({pct}%)
              </span>
            </div>

            <div style={{
              width: '100%',
              height: '7px',
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '999px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${pct}%`,
                height: '100%',
                backgroundColor: color,
                borderRadius: '999px',
                transition: 'width 0.4s ease'
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
