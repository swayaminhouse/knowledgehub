import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  PlusCircle,
  FolderGit2,
  CheckSquare,
} from 'lucide-react';
import { useFAQ } from '../../context/FAQContext';

export function FAQNav() {
  const { problems } = useFAQ();

  // Count pending reviews across all problems and solutions
  const pendingCount = problems.reduce((acc, p) => {
    let count = 0;
    if (p.status === 'Pending Review') count += 1;
    if (p.pendingUpdates) count += p.pendingUpdates.filter((u) => u.status === 'Update Pending Review').length;
    (p.solutions || []).forEach((s) => {
      if (s.status === 'Pending Review') count += 1;
      if (s.pendingUpdates) count += s.pendingUpdates.filter((u) => u.status === 'Update Pending Review').length;
    });
    return acc + count;
  }, 0);

  const navLinks = [
    { label: 'Overview', path: '/faq', icon: LayoutDashboard, end: true },
    { label: 'Explore Problems', path: '/faq/explore', icon: Compass },
    { label: 'Add Problem', path: '/faq/add', icon: PlusCircle },
    { label: 'My Contributions', path: '/faq/my-contributions', icon: FolderGit2 },
    {
      label: 'Pending Reviews',
      path: '/faq/pending-reviews',
      icon: CheckSquare,
      badge: pendingCount > 0 ? pendingCount : null,
    },
  ];

  return (
    <div className="faq-subnav-container">
      <div className="faq-subnav-header">
        <div className="faq-subnav-title-group">
          <span className="faq-badge-pill">Internal Knowledge Base</span>
          <h1 className="faq-main-heading">Developer FAQ</h1>
          <p className="faq-sub-heading">
            Enterprise Technical Problem &amp; Solution Management System
          </p>
        </div>
      </div>

      <nav className="faq-tabs-nav" aria-label="Developer FAQ Navigation">
        {navLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `faq-tab-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {item.badge !== null && item.badge !== undefined && (
                <span className="faq-tab-badge">{item.badge}</span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

