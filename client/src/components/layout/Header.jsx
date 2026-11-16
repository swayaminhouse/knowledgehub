import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Plus, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Header({ onToggleSidebar }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/library?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="header">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation"
        >
          <Menu size={22} />
        </button>

        <form onSubmit={handleSearchSubmit} className="header-search">
          <Search size={17} className="header-search-icon" />
          <input
            type="text"
            placeholder="Search resources, documents, links, or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>
      </div>

      <div className="header-right">
        <Link to="/add-resource" className="btn btn-primary btn-sm">
          <Plus size={16} />
          <span>Add Resource</span>
        </Link>

        <Link to="/settings" className="user-badge" title="Go to settings">
          <div className="user-avatar">{getInitials(user?.name)}</div>
          <span className="user-name">{user?.name || 'User'}</span>
        </Link>
      </div>
    </header>
  );
}
