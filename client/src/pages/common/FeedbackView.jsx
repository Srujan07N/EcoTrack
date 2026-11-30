import React, { useState, useEffect } from 'react';
import { MessageSquare, Star, Send, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function FeedbackView() {
  const { currentUser } = useAuth();
  const [feedbackList, setFeedbackList] = useState([]);
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('Platform Usability');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const fetchFeedback = () => {
    api.getFeedback().then(setFeedbackList).catch(console.error);
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message) return;

    await api.submitFeedback({
      userName: currentUser?.name || 'Citizen User',
      userEmail: currentUser?.email || '',
      category,
      rating,
      message
    });

    setMessage('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    fetchFeedback();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
          Community Feedback & Service Rating
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Share your feedback on municipal response times, field worker service quality, and platform features.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' }}>
        {/* Submit Feedback */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '14px' }}>
            Submit Citizen Feedback
          </h3>

          {submitted && (
            <div style={{ padding: '10px 14px', backgroundColor: '#ECFDF5', color: '#047857', borderRadius: '4px', fontSize: '12px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} /> Thank you! Your feedback has been logged for municipal operations review.
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Platform Usability">Platform Usability</option>
                <option value="Response Quality">Response Quality & Speed</option>
                <option value="Field Worker Performance">Field Worker Performance</option>
                <option value="Feature Request">Feature Request</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Rating</label>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    <Star
                      size={20}
                      fill={star <= rating ? '#D97706' : 'none'}
                      color={star <= rating ? '#D97706' : 'var(--border-color)'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Message / Experience *</label>
              <textarea
                className="form-control"
                rows="4"
                placeholder="Describe your experience with the environmental response team..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ fontWeight: 600 }}>
              <Send size={14} /> Send Feedback
            </button>
          </form>
        </div>

        {/* Community Feedback Reviews */}
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px' }}>
            Recent Community Submissions
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto' }}>
            {feedbackList.map((fb) => (
              <div
                key={fb._id}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-main)' }}>
                    {fb.userName}
                  </span>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[...Array(fb.rating || 5)].map((_, i) => (
                      <Star key={i} size={11} fill="#D97706" color="#D97706" />
                    ))}
                  </div>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  "{fb.message}"
                </p>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                  Category: {fb.category} • {new Date(fb.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
