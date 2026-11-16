import React from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Clock,
  ShieldCheck,
  PlusCircle,
  Compass,
  ArrowRight,
  TrendingUp,
  Activity,
  ThumbsUp,
  Inbox,
  Sparkles,
} from 'lucide-react';
import { useFAQ } from '../context/FAQContext';
import { FAQNav } from '../components/faq/FAQNav';
import { ProblemCard } from '../components/faq/ProblemCard';
import '../styles/FAQDashboard.css';

export function FAQDashboard() {
  const { problems } = useFAQ();

  // Metrics computation from real state (0 when empty)
  const totalProblems = problems.length;
  const publishedProblems = problems.filter((p) => p.status === 'Published').length;

  const pendingReviews = problems.reduce((acc, p) => {
    let count = 0;
    if (p.status === 'Pending Review') count += 1;
    if (p.pendingUpdates) {
      count += p.pendingUpdates.filter((u) => u.status === 'Update Pending Review').length;
    }
    (p.solutions || []).forEach((s) => {
      if (s.status === 'Pending Review') count += 1;
      if (s.pendingUpdates) {
        count += s.pendingUpdates.filter((u) => u.status === 'Update Pending Review').length;
      }
    });
    return acc + count;
  }, 0);

  const verifiedSolutions = problems.reduce((acc, p) => {
    const verified = (p.solutions || []).filter((s) => s.status === 'Verified Solution').length;
    return acc + verified;
  }, 0);

  // Recently added problems (latest 3)
  const recentProblems = [...problems]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3);

  // Most helpful solutions
  const allSolutionsWithParent = [];
  problems.forEach((p) => {
    (p.solutions || []).forEach((s) => {
      allSolutionsWithParent.push({
        ...s,
        problemId: p.id,
        problemTitle: p.title,
        technology: p.technology,
      });
    });
  });

  const helpfulSolutions = allSolutionsWithParent
    .filter((s) => s.helpfulCount > 0)
    .sort((a, b) => b.helpfulCount - a.helpfulCount)
    .slice(0, 4);

  return (
    <div className="faq-dashboard-container">
      <FAQNav />

      {/* Hero Welcome / Quick Action Banner */}
      <div className="faq-hero-card">
        <div className="faq-hero-content">
          <span className="faq-hero-pill">
            <Sparkles size={12} style={{ display: 'inline', marginRight: 4 }} />
            Internal Engineering Hub
          </span>
          <h2 className="faq-hero-title">Technical Problem &amp; Solution Library</h2>
          <p className="faq-hero-subtitle">
            Search documented technical challenges, discover verified engineering solutions,
            and collaborate with peers to prevent duplicate debugging across Swayam projects.
          </p>
          <div className="faq-hero-actions">
            <Link to="/faq/explore" className="faq-btn-hero-primary">
              <Compass size={16} />
              <span>Explore Knowledge Library</span>
            </Link>
            <Link to="/faq/add" className="faq-btn-hero-secondary">
              <PlusCircle size={16} />
              <span>Contribute Problem</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="faq-stats-grid">
        <div className="faq-stat-card">
          <div className="faq-stat-icon-wrap faq-icon-primary">
            <FileText size={22} />
          </div>
          <div className="faq-stat-info">
            <span className="faq-stat-value">{totalProblems}</span>
            <span className="faq-stat-label">Total Problems</span>
          </div>
        </div>

        <div className="faq-stat-card">
          <div className="faq-stat-icon-wrap faq-icon-success">
            <CheckCircle2 size={22} />
          </div>
          <div className="faq-stat-info">
            <span className="faq-stat-value">{publishedProblems}</span>
            <span className="faq-stat-label">Published Problems</span>
          </div>
        </div>

        <div className="faq-stat-card">
          <div className="faq-stat-icon-wrap faq-icon-warning">
            <Clock size={22} />
          </div>
          <div className="faq-stat-info">
            <span className="faq-stat-value">{pendingReviews}</span>
            <span className="faq-stat-label">Pending Reviews</span>
          </div>
        </div>

        <div className="faq-stat-card">
          <div className="faq-stat-icon-wrap faq-icon-accent">
            <ShieldCheck size={22} />
          </div>
          <div className="faq-stat-info">
            <span className="faq-stat-value">{verifiedSolutions}</span>
            <span className="faq-stat-label">Verified Solutions</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Recently Added & Sidebar */}
      <div className="faq-dashboard-main-grid">
        {/* Left Column: Recently Added Problems */}
        <div className="faq-dashboard-primary-col">
          <div className="faq-section-card">
            <div className="faq-section-header">
              <div className="faq-section-title">
                <FileText size={18} />
                <h3>Recently Added Problems</h3>
              </div>
              {recentProblems.length > 0 && (
                <Link to="/faq/explore" className="faq-view-all-link">
                  <span>View All in Library</span>
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>

            {recentProblems.length === 0 ? (
              <div className="faq-empty-state-box">
                <div className="faq-empty-icon-wrap">
                  <Inbox size={26} />
                </div>
                <h3>No Technical Problems Contributed Yet</h3>
                <p>
                  The knowledge library is ready for engineering contributions. Document a bug,
                  integration roadblock, or build issue you resolved to help your fellow developers.
                </p>
                <Link to="/faq/add" className="btn btn-primary btn-sm">
                  <PlusCircle size={15} />
                  <span>Submit the First Problem</span>
                </Link>
              </div>
            ) : (
              <div className="faq-recent-problems-list">
                {recentProblems.map((prob) => (
                  <ProblemCard key={prob.id} problem={prob} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Most Helpful Solutions & Activity */}
        <div className="faq-dashboard-sidebar-col">
          {/* Most Helpful Solutions */}
          <div className="faq-section-card">
            <div className="faq-section-header">
              <div className="faq-section-title">
                <TrendingUp size={18} />
                <h3>Most Helpful Solutions</h3>
              </div>
            </div>

            {helpfulSolutions.length === 0 ? (
              <div className="faq-empty-state-box" style={{ padding: '28px 16px' }}>
                <ThumbsUp size={22} className="text-muted" style={{ marginBottom: 10 }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
                  No Solution Feedback Yet
                </h4>
                <p style={{ fontSize: '0.82rem', margin: '4px 0 0 0' }}>
                  Solutions will be ranked here as team members upvote helpful solutions.
                </p>
              </div>
            ) : (
              <div className="faq-helpful-solutions-list">
                {helpfulSolutions.map((sol) => (
                  <div key={sol.id} className="faq-helpful-item">
                    <div className="faq-helpful-top">
                      <Link
                        to={`/faq/${sol.problemId}`}
                        className="faq-helpful-title"
                      >
                        {sol.title}
                      </Link>
                      <span className="faq-helpful-score">
                        +{sol.helpfulCount}
                      </span>
                    </div>
                    <div className="faq-helpful-meta">
                      <span>Problem: {sol.problemTitle}</span>
                      <span> • {sol.technology}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity Section */}
          <div className="faq-section-card">
            <div className="faq-section-header">
              <div className="faq-section-title">
                <Activity size={18} />
                <h3>Recent Activity</h3>
              </div>
            </div>

            {totalProblems === 0 ? (
              <div className="faq-empty-state-box" style={{ padding: '28px 16px' }}>
                <Clock size={22} className="text-muted" style={{ marginBottom: 10 }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
                  No Activity Recorded
                </h4>
                <p style={{ fontSize: '0.82rem', margin: '4px 0 0 0' }}>
                  Submissions, solution updates, and peer reviews will appear in this timeline.
                </p>
              </div>
            ) : (
              <div className="faq-activity-feed">
                {problems.slice(0, 4).map((p) => (
                  <div key={p.id} className="faq-activity-item">
                    <div className="faq-activity-dot" />
                    <div>
                      <div className="faq-activity-text">
                        <strong>{p.contributor?.name}</strong> published a new problem:{' '}
                        <em>{p.title}</em>
                      </div>
                      <span className="faq-activity-time">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

