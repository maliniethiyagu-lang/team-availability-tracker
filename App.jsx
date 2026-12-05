import React, { useEffect, useMemo, useState } from 'react';

const API_BASE = 'http://localhost:5000/api';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #ec4899, #f43f5e)',
  'linear-gradient(135deg, #0ea5e9, #2563eb)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #f59e0b, #ea580c)',
];

function getInitials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncingIds, setSyncingIds] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    role: '',
    department: 'Engineering',
    status_note: 'Ready to collaborate',
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/users`);
      if (!res.ok) throw new Error('Failed to fetch team data');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      showToast('Backend offline: start server on port 5000');
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle(user, nextState) {
    const snapshot = [...users];

    setUsers((prev) =>
      prev.map((item) =>
        item.id === user.id
          ? {
              ...item,
              is_available: nextState,
              status_note: nextState ? 'Available for tasks' : 'Currently away',
            }
          : item
      )
    );
    setSyncingIds((prev) => [...prev, user.id]);

    try {
      const res = await fetch(`${API_BASE}/users/${user.id}/availability`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: nextState }),
      });
      if (!res.ok) throw new Error('Database update failed');

      const updatedUser = await res.json();
      setUsers((prev) =>
        prev.map((item) => (item.id === user.id ? updatedUser : item))
      );
      showToast(
        `${user.name} marked ${nextState ? 'Available' : 'Unavailable'}`
      );
    } catch (err) {
      setUsers(snapshot);
      showToast('Sync failed — reverted state');
    } finally {
      setSyncingIds((prev) => prev.filter((id) => id !== user.id));
    }
  }

  async function handleBulkUpdate(nextState) {
    const snapshot = [...users];
    setUsers((prev) =>
      prev.map((u) => ({
        ...u,
        is_available: nextState,
        status_note: nextState ? 'Available for tasks' : 'Team offline / away',
      }))
    );

    try {
      const res = await fetch(`${API_BASE}/users/bulk-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: nextState }),
      });
      if (!res.ok) throw new Error('Bulk update failed');
      const updatedList = await res.json();
      setUsers(updatedList);
      showToast(
        nextState ? 'All members set to Available' : 'All members set to Away'
      );
    } catch (err) {
      setUsers(snapshot);
      showToast('Bulk sync failed');
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.role.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newMember, is_available: true }),
      });
      if (!res.ok) throw new Error('Could not add member');
      const created = await res.json();
      setUsers((prev) => [...prev, created]);
      setNewMember({
        name: '',
        role: '',
        department: 'Engineering',
        status_note: 'Ready to collaborate',
      });
      setShowModal(false);
      showToast(`${created.name} added to the team`);
    } catch (err) {
      showToast('Error adding team member');
    }
  }

  const stats = useMemo(() => {
    const total = users.length;
    const online = users.filter((u) => u.is_available).length;
    const away = total - online;
    const rate = total === 0 ? 0 : Math.round((online / total) * 100);
    return { total, online, away, rate };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesStatus =
        filter === 'all' ||
        (filter === 'available' && u.is_available) ||
        (filter === 'unavailable' && !u.is_available);

      const q = search.toLowerCase();
      const matchesSearch =
        u.name.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [users, filter, search]);

  return (
    <div className="app-shell">
      <header className="hero-header">
        <div>
          <div className="hero-badge">
            <span className="pulse-dot" /> LIVE DATABASE SYNC
          </div>
          <h1 className="hero-title">Team Availability Pulse</h1>
          <p className="hero-subtitle">
            Real-time status board with instant database synchronization
          </p>
        </div>

        <div className="header-actions">
          <button
            className="btn btn-green"
            onClick={() => handleBulkUpdate(true)}
            disabled={users.length === 0}
          >
            Set All Online
          </button>
          <button
            className="btn btn-red"
            onClick={() => handleBulkUpdate(false)}
            disabled={users.length === 0}
          >
            Set All Away
          </button>
          <button
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
          >
            + Add Member
          </button>
        </div>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Members</div>
          <div className="kpi-value">{stats.total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Available Now</div>
          <div className="kpi-value" style={{ color: '#10b981' }}>
            {stats.online}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Unavailable / Away</div>
          <div className="kpi-value" style={{ color: '#f43f5e' }}>
            {stats.away}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Team Capacity</div>
          <div className="kpi-value">{stats.rate}%</div>
          <div className="kpi-bar-bg">
            <div
              className="kpi-bar-fill"
              style={{ width: `${stats.rate}%` }}
            />
          </div>
        </div>
      </section>

      <section className="toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name, role, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="filter-pills">
          {[
            { id: 'all', label: `All (${stats.total})` },
            { id: 'available', label: `Online (${stats.online})` },
            { id: 'unavailable', label: `Away (${stats.away})` },
          ].map((tab) => (
            <button
              key={tab.id}
              className={`pill ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <p style={{ color: '#94a3b8' }}>Syncing team records from database...</p>
      ) : filteredUsers.length === 0 ? (
        <p style={{ color: '#94a3b8' }}>No matching team members found.</p>
      ) : (
        <main className="team-grid">
          {filteredUsers.map((user, idx) => {
            const isSyncing = syncingIds.includes(user.id);
            const gradient = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];

            return (
              <article
                key={user.id}
                className={`member-card ${user.is_available ? 'online' : 'away'}`}
              >
                <div className="card-top">
                  <div
                    className="avatar-wrap"
                    style={{ background: gradient }}
                  >
                    {getInitials(user.name)}
                    <span
                      className={`status-indicator ${
                        user.is_available ? 'online' : 'away'
                      }`}
                    />
                  </div>

                  <div className="member-info">
                    <h3>{user.name}</h3>
                    <p className="member-role">{user.role}</p>
                    <span className="dept-tag">{user.department}</span>
                  </div>
                </div>

                <div className="status-note-box">
                  {user.is_available ? '🟢' : '🔴'} {user.status_note}
                </div>

                <div className="card-footer">
                  <span
                    className={`status-pill ${
                      user.is_available ? 'online' : 'away'
                    }`}
                  >
                    {isSyncing
                      ? 'Saving...'
                      : user.is_available
                      ? 'Available'
                      : 'Unavailable'}
                  </span>

                  <label
                    className="toggle-switch"
                    title="Toggle database availability"
                  >
                    <input
                      type="checkbox"
                      checked={user.is_available}
                      disabled={isSyncing}
                      onChange={(e) => handleToggle(user, e.target.checked)}
                    />
                    <span className="slider" />
                  </label>
                </div>
              </article>
            );
          })}
        </main>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>Add Team Member</h2>
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Priya Nair"
                  value={newMember.name}
                  onChange={(e) =>
                    setNewMember({ ...newMember, name: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Full Stack Developer"
                  value={newMember.role}
                  onChange={(e) =>
                    setNewMember({ ...newMember, role: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select
                  value={newMember.department}
                  onChange={(e) =>
                    setNewMember({ ...newMember, department: e.target.value })
                  }
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Design">Design</option>
                  <option value="Product">Product</option>
                  <option value="Quality">Quality</option>
                  <option value="Infrastructure">Infrastructure</option>
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save to Database
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
