import React, { useState, useEffect } from 'react';
import { Award, Trophy, Gift, Check, Sparkles, Star, Tag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function CitizenEcoPoints({ initialTab = 'rewards' }) {
  const { currentUser, refreshUserData } = useAuth();
  const [rewards, setRewards] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [redeemingId, setRedeemingId] = useState(null);
  const isCitizen = currentUser?.role === 'citizen';
  const [activeTab, setActiveTab] = useState(isCitizen ? 'leaderboard' : initialTab);

  useEffect(() => {
    setActiveTab(isCitizen ? 'leaderboard' : initialTab);
  }, [initialTab, isCitizen]);

  const fetchData = () => {
    Promise.all([
      api.getRewards(),
      api.getLeaderboard(),
      currentUser?._id ? api.getUserRedemptions(currentUser._id) : Promise.resolve([])
    ])
      .then(([rewData, leadData, redData]) => {
        setRewards(rewData);
        setLeaderboard(leadData);
        setRedemptions(redData);
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  const visibleTab = isCitizen ? 'leaderboard' : activeTab;

  const handleRedeem = async (reward) => {
    if ((currentUser?.ecoPoints || 0) < reward.pointsCost) {
      alert(`Insufficient Eco-Points. You need ${reward.pointsCost} points for this reward.`);
      return;
    }

    if (!window.confirm(`Redeem "${reward.title}" for ${reward.pointsCost} Eco-Points?`)) return;

    try {
      setRedeemingId(reward._id);
      await api.redeemReward({
        userId: currentUser._id,
        rewardId: reward._id
      });
      await refreshUserData();
      fetchData();
      alert(`Successfully redeemed! Check your voucher under 'My Redemptions'.`);
    } catch (err) {
      alert(err.message);
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Points Hero Header */}
      <div className="card" style={{
        padding: '24px',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px',
        borderLeft: '4px solid #D97706'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#D97706', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>
            <Sparkles size={14} /> City Leaderboard & Citizen Stewardship
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
            {currentUser?.ecoPoints || 0} <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Eco-Points Earned</span>
          </h1>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Current Honor Rank: <strong>{currentUser?.badge || 'Eco Champion'}</strong> • Ward: <strong>{currentUser?.ward || 'Karnataka'}</strong>
          </p>
        </div>

        {!isCitizen ? (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className={`btn ${activeTab === 'rewards' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('rewards')}
            >
              <Gift size={14} /> Rewards Catalog
            </button>
            <button
              className={`btn ${activeTab === 'leaderboard' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('leaderboard')}
            >
              <Trophy size={14} /> City Leaderboard
            </button>
            <button
              className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('history')}
            >
              <Tag size={14} /> My Vouchers ({redemptions.length})
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '999px',
                backgroundColor: 'rgba(234, 179, 8, 0.12)',
                color: '#A16207',
                fontWeight: 700,
                fontSize: '13px'
              }}
            >
              <Trophy size={16} /> Official City Leaderboard
            </span>
          </div>
        )}
      </div>

      {/* Rewards Catalog (Admin only) */}
      {!isCitizen && visibleTab === 'rewards' && (
        <div className="grid-2">
          {rewards.map((reward) => {
            const canAfford = (currentUser?.ecoPoints || 0) >= reward.pointsCost;

            return (
              <div key={reward._id} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)', backgroundColor: 'var(--primary-light)', padding: '2px 8px', borderRadius: '4px' }}>
                      {reward.category}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#D97706' }}>
                      {reward.pointsCost} Points
                    </span>
                  </div>

                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                    {reward.title}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {reward.description}
                  </p>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                    Partner: <strong>{reward.partner}</strong>
                  </div>
                </div>

                <button
                  className={`btn ${canAfford ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={!canAfford || redeemingId === reward._id}
                  onClick={() => handleRedeem(reward)}
                  style={{ width: '100%', fontWeight: 600 }}
                >
                  {redeemingId === reward._id ? 'Redeeming...' : (canAfford ? `Redeem for ${reward.pointsCost} Pts` : `Need ${reward.pointsCost - (currentUser?.ecoPoints || 0)} More Points`)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* City Leaderboard */}
      {visibleTab === 'leaderboard' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header">
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Trophy size={16} color="#D97706" /> Community Eco-Points Leaderboard
            </h3>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Top environmental champions in the metropolitan region</span>
          </div>

          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Rank</th>
                  <th>Citizen Champion</th>
                  <th>Ward Location</th>
                  <th>Badge Tier</th>
                  <th style={{ textAlign: 'right' }}>Total Points</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((user, idx) => (
                  <tr key={user._id} style={{ backgroundColor: user._id === currentUser?._id ? 'var(--bg-subtle)' : 'transparent' }}>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        fontSize: '12px',
                        fontWeight: 700,
                        backgroundColor: idx === 0 ? '#FEF3C7' : (idx === 1 ? '#F1F5F9' : (idx === 2 ? '#FFEDD5' : 'transparent')),
                        color: idx === 0 ? '#B45309' : (idx === 1 ? '#475569' : (idx === 2 ? '#C2410C' : 'var(--text-secondary)'))
                      }}>
                        {idx + 1}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {user.name} {user._id === currentUser?._id && <span style={{ fontSize: '11px', color: 'var(--primary)' }}>(You)</span>}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{user.ward || 'Not set'}</span>
                    </td>
                    <td>
                      <span style={{ fontSize: '12px', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Star size={12} color="#D97706" /> {user.badge}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary)' }}>
                        {user.ecoPoints} pts
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Redemption Vouchers (Admin only) */}
      {!isCitizen && visibleTab === 'history' && (
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px' }}>
            My Active Redemption Vouchers
          </h3>

          {redemptions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
              No redeemed vouchers yet. Pick a reward from the catalog to redeem your Eco-Points!
            </div>
          ) : (
            <div className="grid-2">
              {redemptions.map((red) => (
                <div key={red._id} style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px dashed var(--primary)',
                  backgroundColor: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)' }}>{red.rewardTitle}</span>
                    <span style={{ fontSize: '11px', backgroundColor: '#ECFDF5', color: '#047857', padding: '2px 6px', borderRadius: '4px' }}>{red.status}</span>
                  </div>
                  <div style={{ fontSize: '16px', fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-main)' }}>
                    {red.code}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Redeemed on {new Date(red.redeemedAt).toLocaleDateString()} for {red.pointsSpent} pts. Show this code at partner center.
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
