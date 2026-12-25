import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  PlusCircle,
  FileText,
  Clock,
  Settings,
  LogOut,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Exactly the 6 permitted navigation items + Logout
  const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'My Library', path: '/library', icon: Library },
    { label: 'Developer FAQ', path: '/faq', icon: HelpCircle },
    { label: 'Add Resource', path: '/add-resource', icon: PlusCircle },
    { label: 'My Notes', path: '/notes', icon: FileText },
    { label: 'Recently Accessed', path: '/recent', icon: Clock },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'active' : ''}`}
        onClick={onClose}
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand">
            <img
              src="/swayam-solutions-logo.png"
              alt="Swayam Solutions"
              width={42}
              height={42}
              decoding="async"
              className="sidebar-brand-logo"
            />

            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">Swayam Solutions</span>
              <span className="sidebar-brand-sub">Digital Library</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={onClose}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="btn-logout">
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
