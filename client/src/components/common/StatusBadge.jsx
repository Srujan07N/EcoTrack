import React from 'react';
import { Clock, CheckCircle2, AlertCircle, ArrowUpRight, XCircle } from 'lucide-react';

export default function StatusBadge({ status }) {
  let badgeClass = 'badge-subtle';
  let icon = <Clock size={12} />;

  switch (status) {
    case 'Pending Verification':
    case 'Requested':
      badgeClass = 'badge-pending';
      icon = <Clock size={12} />;
      break;
    case 'Verified':
    case 'Scheduled':
      badgeClass = 'badge-assigned';
      icon = <AlertCircle size={12} />;
      break;
    case 'Assigned':
      badgeClass = 'badge-assigned';
      icon = <ArrowUpRight size={12} />;
      break;
    case 'In Progress':
      badgeClass = 'badge-progress';
      icon = <Clock size={12} />;
      break;
    case 'Resolved':
    case 'Collected':
      badgeClass = 'badge-resolved';
      icon = <CheckCircle2 size={12} />;
      break;
    case 'Review Requested':
      badgeClass = 'badge-pending';
      icon = <AlertCircle size={12} />;
      break;
    case 'Reopened':
      badgeClass = 'badge-assigned';
      icon = <ArrowUpRight size={12} />;
      break;
    case 'Critical':
    case 'Urgent':
    case 'Rejected':
    case 'Cancelled':
      badgeClass = 'badge-critical';
      icon = <XCircle size={12} />;
      break;
    default:
      badgeClass = 'badge-subtle';
      icon = null;
  }

  return (
    <span className={`badge ${badgeClass}`}>
      {icon}
      <span>{status}</span>
    </span>
  );
}
