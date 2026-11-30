import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Navigation,
  Calendar,
  User,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Upload,
  Camera,
  Layers,
  ChevronRight
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ReportLocationMap from '../map/ReportLocationMap';

export default function ReportDetailModal({
  report,
  workers = [],
  onClose,
  onRefresh
}) {
  const { currentUser } = useAuth();
  const role = currentUser?.role || 'citizen';

  // Admin action state
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Worker resolution state
  const [workerNotes, setWorkerNotes] = useState('');
  const [actionsTaken, setActionsTaken] = useState('');
  const [afterImage, setAfterImage] = useState('');
  const [workflowStatus, setWorkflowStatus] = useState(report?.status || 'Pending Verification');
  const [actionError, setActionError] = useState('');
  const [reviewReason, setReviewReason] = useState('');
  const [citizenFeedbackState, setCitizenFeedbackState] = useState(report?.citizenFeedback?.satisfied === true ? 'satisfied' : '');
  const [currentLocation, setCurrentLocation] = useState(null);

  useEffect(() => {
    if (report) {
      setWorkflowStatus(report.status || 'Pending Verification');
      setCitizenFeedbackState(report.citizenFeedback?.satisfied === true ? 'satisfied' : (report.status === 'Review Requested' ? 'review' : ''));
    }
  }, [report]);

  useEffect(() => {
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition((position) => setCurrentLocation({ lat: position.coords.latitude, lng: position.coords.longitude }), () => {});
  }, []);

  if (!report) return null;

  const distanceToReport = currentLocation && report.location?.lat && report.location?.lng
    ? (() => { const toRad = (value) => value * Math.PI / 180; const dLat = toRad(report.location.lat - currentLocation.lat); const dLng = toRad(report.location.lng - currentLocation.lng); const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(currentLocation.lat)) * Math.cos(toRad(report.location.lat)) * Math.sin(dLng / 2) ** 2; return (6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1); })()
    : null;

  // Handle Photo upload for worker with validation
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Invalid file format. Please upload an image file (JPEG, PNG, WebP).');
        e.target.value = '';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert('File size exceeds the 10MB maximum limit. Please select a smaller photo.');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAfterImage(reader.result);
      };
      reader.onerror = () => {
        alert('Failed to read image file. Please try again.');
      };
      reader.readAsDataURL(file);
    }
  };

  // Admin assign worker
  const handleAssignWorker = async () => {
    if (!selectedWorkerId) return;
    const workerObj = workers.find(w => w._id === selectedWorkerId);
    if (!workerObj) return;

    try {
      setActionError('');
      setIsSubmitting(true);
      await api.assignWorker(report._id, {
        workerId: workerObj._id,
        workerName: workerObj.name,
        workerPhone: workerObj.phone,
        note: `Assigned to ${workerObj.name} for site remediation.`,
        actorName: currentUser?.name || 'Operations Admin'
      });
      onRefresh?.();
      onClose();
    } catch (err) {
      setActionError(err.message || 'Unable to assign worker.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Admin update status
  const handleStatusChange = async (newStatus) => {
    try {
      setActionError('');
      setIsSubmitting(true);
      await api.updateReportStatus(report._id, {
        status: newStatus,
        note: statusNote || `Status updated to ${newStatus}`,
        actorName: currentUser?.name || 'Operations Admin',
        actorRole: 'admin'
      });
      onRefresh?.();
      onClose();
    } catch (err) {
      setActionError(err.message || 'Unable to update report status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWorkerStart = async () => {
    try {
      setActionError('');
      setIsSubmitting(true);
      const updated = await api.updateReportStatus(report._id, {
        status: 'In Progress',
        note: 'Field worker started on-site investigation.',
        actorName: currentUser?.name
      });
      setWorkflowStatus(updated.status || 'In Progress');
      onRefresh?.();
    } catch (err) {
      setActionError(err.message || 'Unable to start field work. Restart the API server if this persists.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Worker resolve task
  const handleWorkerResolve = async (e) => {
    e.preventDefault();
    if (!workerNotes) {
      alert('Please provide remediation notes and actions taken.');
      return;
    }
    try {
      setActionError('');
      setIsSubmitting(true);
      await api.resolveReport(report._id, {
        workerNotes,
        actionsTaken,
        afterImage,
        workerName: currentUser?.name || 'Field Officer'
      });
      onRefresh?.();
      onClose();
    } catch (err) {
      setActionError(err.message || 'Unable to submit resolution proof.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewRequest = async (e) => {
    e.preventDefault();
    if (reviewReason.trim().length < 10) {
      setActionError('Please explain what remains unresolved in at least 10 characters.');
      return;
    }
    try {
      setActionError('');
      setIsSubmitting(true);
      const updated = await api.requestReportReview(report._id, { reason: reviewReason.trim() });
      setWorkflowStatus(updated.status || 'Review Requested');
      onRefresh?.();
    } catch (err) {
      setActionError(err.message || 'Unable to request a resolution review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCitizenFeedback = async (satisfied) => {
    if (!satisfied && reviewReason.trim().length < 10) {
      setActionError('Please explain what remains unresolved in at least 10 characters.');
      return;
    }
    try {
      setActionError('');
      setIsSubmitting(true);
      const updated = await api.submitReportFeedback(report._id, { satisfied, note: reviewReason.trim() });
      setCitizenFeedbackState(satisfied ? 'satisfied' : 'review');
      setWorkflowStatus(updated.status || (satisfied ? 'Resolved' : 'Review Requested'));
      onRefresh?.();
    } catch (err) {
      setActionError(err.message || 'Unable to save your resolution response.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content report-detail-modal" style={{ maxWidth: '1100px' }}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Report #{report._id?.substring(report._id.length - 6)}
            </span>
            <StatusBadge status={workflowStatus} />
            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 6px',
              borderRadius: '4px',
              backgroundColor: report.severity === 'Critical' ? 'rgba(220, 38, 38, 0.1)' : 'var(--bg-subtle)',
              color: report.severity === 'Critical' ? '#DC2626' : 'var(--text-secondary)'
            }}>
              {report.severity} Severity
            </span>
          </div>

          <button
            onClick={onClose}
            className="btn btn-sm btn-subtle"
            style={{ padding: '4px', borderRadius: '50%' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body report-detail-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {actionError && <div className="report-action-error" role="alert"><AlertTriangle size={16} /><span>{actionError}</span><button type="button" onClick={() => setActionError('')} aria-label="Dismiss error"><X size={14} /></button></div>}
          {/* Title & Category */}
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
              {report.title}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <span>Category: <strong>{report.category}</strong></span>
              <span>•</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={13} /> {new Date(report.createdAt).toLocaleDateString()} at {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          <div className="report-workflow-rail" aria-label="Incident workflow">
            {workflowStatus === 'Rejected' ? (
              <div className="report-workflow-step current" style={{ borderColor: '#DC2626', color: '#DC2626' }}>
                <span style={{ backgroundColor: '#DC2626', color: '#fff' }}>✕</span>
                <small style={{ color: '#DC2626', fontWeight: 700 }}>Report Rejected</small>
              </div>
            ) : (
              [...(workflowStatus === 'Review Requested' || workflowStatus === 'Reopened' ? ['Pending Verification', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Review Requested', 'Reopened'] : ['Pending Verification', 'Verified', 'Assigned', 'In Progress', 'Resolved'])].map((status, index, stages) => {
                const order = stages;
                const currentIndex = order.indexOf(workflowStatus);
                const state = index <= currentIndex && workflowStatus === 'Resolved' ? 'complete' : (index < currentIndex ? 'complete' : (index === currentIndex ? 'current' : 'upcoming'));
                return <div className={`report-workflow-step ${state}`} key={status}><span>{state === 'complete' ? '✓' : index + 1}</span><small>{status === 'Pending Verification' ? 'Review' : status === 'In Progress' ? 'Field work' : status}</small></div>;
              })
            )}
          </div>

          <div className="report-summary-grid">
            <div><span>Category</span><strong>{report.category || 'Environmental issue'}</strong></div>
            <div><span>Priority</span><strong>{report.priority || 'Standard'}</strong></div>
            <div><span>Reported by</span><strong>{report.reportedBy?.name || 'Citizen'}</strong></div>
            <div><span>Submitted</span><strong>{new Date(report.createdAt).toLocaleDateString('en-IN')}</strong></div>
            <div><span>Assigned officer</span><strong>{report.assignedWorker?.name || 'Not assigned'}</strong></div>
            <div><span>Impact estimate</span><strong>{report.estimatedVolume || 'Not specified'}</strong></div>
          </div>
          {report.reviewRequest?.reason && <div className="review-request-note"><strong>Citizen review request</strong><p>{report.reviewRequest.reason}</p><small>Requested by {report.reviewRequest.requestedByName || 'Citizen'} · {report.reviewRequest.requestedAt ? new Date(report.reviewRequest.requestedAt).toLocaleString('en-IN') : 'Recently'}</small></div>}

          {report.resolution && (report.resolution.workerNotes || report.resolution.actionsTaken || report.resolution.afterImage) && <div className="resolution-record-card">
            <div className="resolution-record-heading"><div><span>FIELD COMPLETION RECORD</span><h4>What the worker reported</h4></div><CheckCircle2 size={18} /></div>
            {report.resolution.workerNotes && <div className="resolution-record-row"><strong>Work notes</strong><p>{report.resolution.workerNotes}</p></div>}
            {report.resolution.actionsTaken && <div className="resolution-record-row"><strong>Actions taken</strong><p>{report.resolution.actionsTaken}</p></div>}
            {report.resolution.afterImage && <div className="resolution-proof"><strong>Completion proof</strong><img src={report.resolution.afterImage} alt="Field completion proof" /></div>}
          </div>}

          {/* Photos: Before & After comparison if available */}
          <div style={{ display: 'grid', gridTemplateColumns: report.resolution?.afterImage ? '1fr 1fr' : '1fr', gap: '12px' }}>
            {report.images && report.images.length > 0 && (
              <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border-color)', position: 'relative' }}>
                <img
                  src={report.images[0]}
                  alt="Citizen evidence"
                  style={{ width: '100%', height: '220px', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute',
                  top: '8px',
                  left: '8px',
                  backgroundColor: 'rgba(0,0,0,0.7)',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '4px'
                }}>
                  Initial Incident Photo
                </div>
              </div>
            )}

            {report.resolution?.afterImage && (
              <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid #16A34A', position: 'relative' }}>
                <img
                  src={report.resolution.afterImage}
                  alt="Post-remediation photo"
                  style={{ width: '100%', height: '220px', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute',
                  top: '8px',
                  left: '8px',
                  backgroundColor: '#16A34A',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '4px'
                }}>
                  Field Worker Resolution Photo
                </div>
              </div>
            )}
          </div>

          {/* Description & Impact Metrics */}
          <div className="card" style={{ padding: '16px', backgroundColor: 'var(--bg-subtle)' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Detailed Description & Observation
            </h4>
            <p style={{ fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5, marginBottom: '12px' }}>
              {report.description}
            </p>

            {report.estimatedVolume && (
              <div style={{ fontSize: '12px', color: 'var(--text-main)', marginBottom: '8px' }}>
                <strong>Estimated Waste Volume / Impact:</strong> {report.estimatedVolume}
              </div>
            )}

            {/* Immediate Hazard Flags */}
            {report.hazardFlags && report.hazardFlags.length > 0 && (
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Immediate Hazards Flagged:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {report.hazardFlags.map((flag, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '11px',
                        fontWeight: 500,
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        color: '#DC2626',
                        border: '1px solid rgba(220, 38, 38, 0.25)',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <AlertTriangle size={11} /> {flag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Location & Geometry Data */}
          <div className="grid-2">
            <div className="card" style={{ padding: '14px' }}>
              <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>
                Location & Ward
              </h4>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div><strong>Address:</strong> {report.location?.address}</div>
                {report.location?.landmark && <div><strong>Landmark:</strong> {report.location.landmark}</div>}
                <div><strong>Ward:</strong> {report.location?.ward}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '4px' }}>
                  Coordinates: {report.location?.lat?.toFixed(5)}, {report.location?.lng?.toFixed(5)}
                </div>
                {distanceToReport && <div className="report-distance-line"><Navigation size={12} /> {distanceToReport} km from current location</div>}
                {report.geoGeometry && (
                  <div style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                    Geometry Type: {report.geoGeometry.type} ({Array.isArray(report.geoGeometry.coordinates) ? `${report.geoGeometry.coordinates.length} vertices` : 'point'})
                  </div>
                )}
              </div>
            </div>

            <div className="card" style={{ padding: '14px' }}>
              <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>
                Assignment & Team
              </h4>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div><strong>Reported By:</strong> {report.reportedBy?.name || 'Citizen'}</div>
                <div>
                  <strong>Assigned Worker:</strong> {report.assignedWorker?.name ? (
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>
                      {report.assignedWorker.name} ({report.assignedWorker.phone || 'On Duty'})
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                  )}
                </div>
                {report.resolution?.workerNotes && (
                  <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
                    <strong>Remediation Notes:</strong>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {report.resolution.workerNotes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card report-map-card">
            <div className="report-map-heading">
              <div>
                <h4>Incident location</h4>
                <p>Map position captured with this report</p>
              </div>
              <MapPin size={16} color="var(--primary)" />
            </div>
            <ReportLocationMap report={report} />
          </div>

          {/* Audit Timeline */}
          {report.timeline && report.timeline.length > 0 && (
            <div className="card" style={{ padding: '16px' }}>
              <h4 style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Status Progression Timeline
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {report.timeline.map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 700,
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                          {step.status}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {new Date(step.timestamp).toLocaleDateString()} {new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {step.note}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>
                        Updated by: {step.actorName} ({step.actorRole})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Role Actions */}
          {/* Admin Action: Assign worker & update status */}
          {role === 'admin' && !['Resolved', 'Rejected'].includes(workflowStatus) && (
            <div className="card" style={{ padding: '16px', border: '1px solid var(--primary)', backgroundColor: 'rgba(23, 107, 77, 0.03)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', marginBottom: '10px' }}>
                Admin Operations Management
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                {['Pending Verification', 'Verified', 'Assigned', 'Reopened'].includes(workflowStatus) && <div>
                  <label className="form-label">Assign Field Officer</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <select
                      className="form-control"
                      value={selectedWorkerId}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      disabled={!['Pending Verification', 'Verified', 'Assigned', 'Reopened'].includes(workflowStatus) || isSubmitting}
                    >
                      <option value="">Select available worker...</option>
                      {workers.map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.name} ({w.assignedZone || 'Zone 1'})
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={handleAssignWorker}
                      disabled={!selectedWorkerId || isSubmitting}
                    >
                      {workflowStatus === 'Assigned' || workflowStatus === 'Reopened' ? 'Reassign' : 'Assign'}
                    </button>
                  </div>
                </div>}

                <div>
                  <label className="form-label">Quick Status Transition</label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {workflowStatus === 'Pending Verification' && (
                      <>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleStatusChange('Verified')}
                          disabled={isSubmitting}
                        >
                          Verify Report
                        </button>
                        <button
                          className="btn btn-sm btn-subtle"
                          style={{ color: '#DC2626' }}
                          onClick={() => handleStatusChange('Rejected')}
                          disabled={isSubmitting}
                        >
                          Reject Report
                        </button>
                      </>
                    )}
                    {workflowStatus === 'Verified' && (
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span className="workflow-hint">Assign a field officer to start work.</span>
                        <button
                          className="btn btn-sm btn-subtle"
                          style={{ color: '#DC2626' }}
                          onClick={() => handleStatusChange('Rejected')}
                          disabled={isSubmitting}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {workflowStatus === 'Assigned' && <span className="workflow-hint">Worker must start the field task.</span>}
                    {workflowStatus === 'In Progress' && <span className="workflow-hint">Worker must upload proof and resolve.</span>}
                    {workflowStatus === 'Reopened' && <span className="workflow-hint">Task reopened. Worker must start work or admin can reassign.</span>}
                    {workflowStatus === 'Review Requested' && (
                      <>
                        <button className="btn btn-sm btn-primary" onClick={() => handleStatusChange('Reopened')} disabled={isSubmitting}>
                          Reopen field task
                        </button>
                        <button className="btn btn-sm btn-secondary" onClick={() => handleStatusChange('Resolved')} disabled={isSubmitting}>
                          Confirm resolution
                        </button>
                        <button className="btn btn-sm btn-subtle" style={{ color: '#DC2626' }} onClick={() => handleStatusChange('Rejected')} disabled={isSubmitting}>
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Worker Action: Resolve & Upload Proof */}
          {role === 'worker' && ['Assigned', 'In Progress', 'Reopened'].includes(workflowStatus) && (
            <div className="card worker-resolution-card" style={{ padding: '20px', border: '1px solid #2563EB', backgroundColor: 'rgba(37, 99, 235, 0.03)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#2563EB', marginBottom: '10px' }}>
                Field Remediation & Resolution Form
              </h4>
              <form onSubmit={handleWorkerResolve}>
                {['Assigned', 'Reopened'].includes(workflowStatus) && (
                  <div className="worker-start-state">
                    <div><strong>Task assigned</strong><span>Confirm arrival to move this task into active field work.</span></div>
                    <button type="button" className="btn btn-primary" onClick={handleWorkerStart} disabled={isSubmitting}>
                      {isSubmitting ? 'Starting…' : 'Start field work'}
                    </button>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Remediation Work Notes *</label>
                  <textarea
                    className="form-control"
                    placeholder="Describe specific remediation work performed (e.g. Cleared 4 cartloads of hazardous debris, disinfected ditch)..."
                    value={workerNotes}
                    onChange={(e) => setWorkerNotes(e.target.value)}
                    required
                  />
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Actions Taken / Disposal Destination</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Transported to Mavallipura recycling plant"
                      value={actionsTaken}
                      onChange={(e) => setActionsTaken(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Post-Resolution Proof Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control"
                      onChange={handlePhotoUpload}
                    />
                  </div>
                </div>

                {afterImage && (
                  <div style={{ marginBottom: '12px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Preview Proof:</span>
                    <img
                      src={afterImage}
                      alt="Preview"
                      style={{ height: '80px', borderRadius: '4px', objectFit: 'cover', display: 'block', marginTop: '4px' }}
                    />
                  </div>
                )}

                {workflowStatus === 'In Progress' && <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  style={{ width: '100%', backgroundColor: '#16A34A', borderColor: '#16A34A' }}
                >
                  <CheckCircle2 size={15} /> Submit Field Resolution Proof
                </button>}
              </form>
            </div>
          )}

          {role === 'citizen' && workflowStatus === 'Resolved' && ['', 'draft-review'].includes(citizenFeedbackState) && (
            <div className="card citizen-review-card">
              <div className="citizen-review-heading"><div><h4>Was this issue resolved?</h4><p>Confirm the field work or send it back for an operational review.</p></div><CheckCircle2 size={18} /></div>
              <div className="citizen-feedback-options"><button className="btn btn-primary" type="button" onClick={() => handleCitizenFeedback(true)} disabled={isSubmitting}><CheckCircle2 size={15} /> {isSubmitting ? 'Saving…' : 'Satisfied — close report'}</button><button className="btn btn-secondary" type="button" onClick={() => { setCitizenFeedbackState('draft-review'); setActionError(''); }} disabled={isSubmitting}><AlertTriangle size={15} /> Not satisfied</button></div>
              {citizenFeedbackState === 'draft-review' && <form onSubmit={(e) => { e.preventDefault(); handleCitizenFeedback(false); }}><textarea className="form-control" value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} placeholder="What remains unresolved? Add exact details so operations can send the right response." rows="3" required /><button className="btn btn-secondary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending review…' : 'Request resolution review'}</button></form>}
            </div>
          )}

          {role === 'citizen' && (workflowStatus === 'Review Requested' || citizenFeedbackState === 'review') && (
            <div className="card citizen-review-card review-pending"><strong>Review sent to operations</strong><p>{report.reviewRequest?.reason || 'Your concern is queued for administrative review.'}</p></div>
          )}
          {role === 'citizen' && citizenFeedbackState === 'satisfied' && <div className="card citizen-review-card review-accepted"><strong>Resolution confirmed</strong><p>Thank you. This report is closed with your confirmation.</p></div>}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
