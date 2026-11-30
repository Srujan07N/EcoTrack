import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  Camera,
  ArrowRight,
  ShieldAlert,
  Phone
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import OSMInteractiveMap from '../../components/map/OSMInteractiveMap';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function WorkerDashboard({
  onSelectTask,
  onViewMap,
  onResolveTask,
  refreshVersion = 0
}) {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [wasteTasks, setWasteTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = () => {
    if (!currentUser?._id) return;
    setLoading(true);
    Promise.all([
      api.getReports({ workerId: currentUser._id }),
      api.getWasteRequests({ workerId: currentUser._id })
    ])
      .then(([repData, wasteData]) => {
        setTasks(repData);
        setWasteTasks(wasteData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTasks();
  }, [currentUser, refreshVersion]);

  const pendingCount = tasks.filter(t => t.status === 'Assigned').length;
  const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;
  const completedCount = tasks.filter(t => t.status === 'Resolved').length;

  const priorityTasks = [...tasks]
    .filter(t => t.status !== 'Resolved')
    .sort((a, b) => (b.severity === 'Critical' ? 1 : 0) - (a.severity === 'Critical' ? 1 : 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Officer Status Header */}
      <div className="card" style={{
        padding: '20px 24px',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid #2563EB'
      }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Field Operations Dispatch & Duty Roster
          </span>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
            Officer {currentUser?.name}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Assigned Location: <strong>{currentUser?.assignedZone || 'Unassigned'}</strong> • Readiness: <strong style={{ color: '#16A34A' }}>{currentUser?.workerStatus || 'On Duty'}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={onViewMap}>
            <MapPin size={14} /> My Sector Map
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <MetricCard
          title="Assigned Tasks"
          value={tasks.length}
          subtitle="Environmental incidents assigned"
          icon={ClipboardList}
        />
        <MetricCard
          title="Pending Initial Response"
          value={pendingCount}
          subtitle="Awaiting on-site inspection"
          icon={Clock}
          accentColor="#D97706"
        />
        <MetricCard
          title="In Progress on Site"
          value={inProgressCount}
          subtitle="Remediation work actively ongoing"
          icon={AlertTriangle}
          accentColor="#2563EB"
        />
        <MetricCard
          title="Resolved & Remediated"
          value={completedCount}
          subtitle="Completed with verified after photos"
          icon={CheckCircle2}
          accentColor="#16A34A"
        />
      </div>

      {/* Priority Action Tasks Queue */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="card-header">
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              Priority Field Tasks & Remediation Queue
            </h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Immediate inspection and barrier containment assignments ordered by severity
            </p>
          </div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {priorityTasks.length} active incidents
          </span>
        </div>

        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {priorityTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
              🎉 All assigned tasks in your sector have been remediated!
            </div>
          ) : (
            priorityTasks.map((task) => (
              <div
                key={task._id}
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius)',
                  backgroundColor: task.severity === 'Critical' ? 'rgba(220, 38, 38, 0.03)' : 'var(--bg-subtle)',
                  border: task.severity === 'Critical' ? '1px solid #DC2626' : '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: task.severity === 'Critical' ? '#DC2626' : 'var(--bg-surface)',
                      color: task.severity === 'Critical' ? '#FFFFFF' : 'var(--text-secondary)'
                    }}>
                      {task.severity}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {task.category}
                    </span>
                  </div>

                  <StatusBadge status={task.status} />
                </div>

                <div>
                  <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                    {task.title}
                  </h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {task.description}
                  </p>
                  {task.estimatedVolume && (
                    <div style={{ fontSize: '12px', color: 'var(--text-main)', marginTop: '6px' }}>
                      <strong>Estimated Impact:</strong> {task.estimatedVolume}
                    </div>
                  )}
                </div>

                {/* Location & Geometry */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-color)',
                  fontSize: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                    <MapPin size={13} color="var(--primary)" />
                    <span>{task.location?.address} ({task.location?.ward})</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onSelectTask(task)}
                    >
                      Inspect Details & Map
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => onSelectTask(task)}
                      style={{ backgroundColor: '#16A34A', borderColor: '#16A34A' }}
                    >
                      <CheckCircle2 size={13} /> Update Progress & Proof
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Task Location Map */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={16} /> Assigned Task Locations & Demarcations
          </h3>
        </div>

        <OSMInteractiveMap
          reports={tasks}
          height="400px"
          onSelectReport={onSelectTask}
          showCurrentLocationRoutes
        />
      </div>
    </div>
  );
}
