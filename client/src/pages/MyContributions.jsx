import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Edit3,
  XCircle,
  Inbox,
  PlusCircle,
  ExternalLink,
} from 'lucide-react';
import { useFAQ } from '../context/FAQContext';
import { FAQNav } from '../components/faq/FAQNav';
import '../styles/MyContributions.css';

export function MyContributions() {
  const { problems, currentEmployee } = useFAQ();
  const [activeTab, setActiveTab] = useState('problems');

  // Filter contributions by currentEmployee
  const currentEmpId = currentEmployee.id;

  // 1. Problems Contributed
  const contributedProblems = problems.filter(
    (p) => p.contributor?.id === currentEmpId || p.contributor?.name === currentEmployee.name
  );

  // 2. Solutions Contributed
  const contributedSolutions = [];
  problems.forEach((p) => {
    (p.solutions || []).forEach((s) => {
      if (s.contributor?.id === currentEmpId || s.contributor?.name === currentEmployee.name) {
        contributedSolutions.push({
          ...s,
          problemId: p.id,
          problemTitle: p.title,
          problemTech: p.technology,
        });
      }
    });
  });

  // 3. Pending Submissions (problems or solutions awaiting review)
  const pendingSubmissions = [
    ...contributedProblems.filter((p) => p.status === 'Pending Review'),
    ...contributedSolutions.filter((s) => s.status === 'Pending Review'),
  ];

  // 4. Published Problems
  const publishedProblems = contributedProblems.filter((p) => p.status === 'Published');

  // 5. Suggested Updates (pending review)
  const suggestedUpdates = [];
  problems.forEach((p) => {
    (p.pendingUpdates || []).forEach((u) => {
      if (u.contributor?.id === currentEmpId || u.contributor?.name === currentEmployee.name) {
        suggestedUpdates.push({ ...u, problemTitle: p.title, problemId: p.id });
      }
    });
    (p.solutions || []).forEach((s) => {
      (s.pendingUpdates || []).forEach((u) => {
        if (u.contributor?.id === currentEmpId || u.contributor?.name === currentEmployee.name) {
          suggestedUpdates.push({ ...u, problemTitle: p.title, problemId: p.id, solutionTitle: s.title });
        }
      });
    });
  });

  // 6. Approved Updates
  const approvedUpdates = [];
  problems.forEach((p) => {
    (p.versionHistory || []).forEach((v) => {
      if (
        v.version !== '1.1' &&
        (v.contributor === currentEmployee.name || v.contributor === currentEmployee.id)
      ) {
        approvedUpdates.push({ ...v, problemTitle: p.title, problemId: p.id });
      }
    });
    (p.solutions || []).forEach((s) => {
      (s.versionHistory || []).forEach((v) => {
        if (
          v.version !== '1.1' &&
          (v.contributor === currentEmployee.name || v.contributor === currentEmployee.id)
        ) {
          approvedUpdates.push({ ...v, problemTitle: p.title, problemId: p.id, solutionTitle: s.title });
        }
      });
    });
  });

  // 7. Rejected Submissions / Updates
  const rejectedItems = [
    ...contributedProblems.filter((p) => p.status === 'Rejected'),
    ...contributedSolutions.filter((s) => s.status === 'Rejected'),
  ];

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const tabs = [
    { id: 'problems', label: 'Problems Contributed', count: contributedProblems.length, icon: FileText },
    { id: 'solutions', label: 'Solutions Contributed', count: contributedSolutions.length, icon: ShieldCheck },
    { id: 'pending', label: 'Pending Submissions', count: pendingSubmissions.length, icon: Clock },
    { id: 'published', label: 'Published Problems', count: publishedProblems.length, icon: CheckCircle2 },
    { id: 'suggested', label: 'Suggested Updates', count: suggestedUpdates.length, icon: Edit3 },
    { id: 'approved', label: 'Approved Updates', count: approvedUpdates.length, icon: CheckCircle2 },
    { id: 'rejected', label: 'Rejected', count: rejectedItems.length, icon: XCircle },
  ];

  return (
    <div className="faq-contributions-container">
      <FAQNav />

      {/* Tabs Bar */}
      <div className="faq-contrib-tabs-bar" role="tablist" aria-label="Contributions filter tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`faq-contrib-tab ${isSelected ? 'active' : ''}`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              <span className="faq-contrib-count">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Content Rendering for Selected Tab */}
      <div className="faq-contrib-content-area">
        {/* Problems Contributed */}
        {activeTab === 'problems' && (
          <div className="faq-contrib-list">
            {contributedProblems.length === 0 ? (
              <div className="faq-empty-state-box">
                <Inbox size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Problems Contributed Yet</h3>
                <p>
                  You haven't authored any technical problem records yet. Start sharing reproducible technical roadblocks you have overcome.
                </p>
                <Link to="/faq/add" className="btn btn-primary btn-sm">
                  <PlusCircle size={15} />
                  <span>Contribute a Problem</span>
                </Link>
              </div>
            ) : (
              contributedProblems.map((p) => (
                <div key={p.id} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-tech-pill-sm">{p.technology}</span>
                      <Link to={`/faq/${p.id}`} className="faq-contrib-title">
                        {p.title}
                      </Link>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Project: <strong>{p.projectName}</strong></span>
                      <span>•</span>
                      <span>Created: {formatDate(p.createdAt)}</span>
                      <span>•</span>
                      <span>Version: <strong>v{p.currentVersion || '1.1'}</strong></span>
                      <span>•</span>
                      <span>Solutions: <strong>{p.solutions?.length || 0}</strong></span>
                    </div>
                  </div>
                  <Link to={`/faq/${p.id}`} className="btn btn-outline btn-sm">
                    <ExternalLink size={13} />
                    <span>View Record</span>
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* Solutions Contributed */}
        {activeTab === 'solutions' && (
          <div className="faq-contrib-list">
            {contributedSolutions.length === 0 ? (
              <div className="faq-empty-state-box">
                <ShieldCheck size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Solutions Contributed Yet</h3>
                <p>
                  You haven't contributed any technical solutions yet. Explore open unsolved problems and share your solutions.
                </p>
                <Link to="/faq/explore" className="btn btn-primary btn-sm">
                  Explore Problem Library
                </Link>
              </div>
            ) : (
              contributedSolutions.map((s) => (
                <div key={s.id} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-tech-pill-sm">{s.problemTech}</span>
                      <Link to={`/faq/${s.problemId}`} className="faq-contrib-title">
                        {s.title}
                      </Link>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Problem: {s.problemTitle}</span>
                      <span>•</span>
                      <span>Status: <strong className="text-success">{s.status}</strong></span>
                      <span>•</span>
                      <span>Helpful Upvotes: <strong>+{s.helpfulCount || 0}</strong></span>
                    </div>
                  </div>
                  <Link to={`/faq/${s.problemId}`} className="btn btn-outline btn-sm">
                    <span>View in Problem</span>
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* Pending Submissions */}
        {activeTab === 'pending' && (
          <div className="faq-contrib-list">
            {pendingSubmissions.length === 0 ? (
              <div className="faq-empty-state-box">
                <Clock size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Submissions Awaiting Review</h3>
                <p>All your technical submissions have been processed by peer reviewers.</p>
              </div>
            ) : (
              pendingSubmissions.map((item, idx) => (
                <div key={item.id || idx} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-badge-status status-pending">Under Review</span>
                      <span className="faq-contrib-title">{item.title}</span>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Submitted on {formatDate(item.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Published Problems */}
        {activeTab === 'published' && (
          <div className="faq-contrib-list">
            {publishedProblems.length === 0 ? (
              <div className="faq-empty-state-box">
                <CheckCircle2 size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Published Problems</h3>
                <p>No published problems found under your account profile.</p>
              </div>
            ) : (
              publishedProblems.map((p) => (
                <div key={p.id} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-tech-pill-sm">{p.technology}</span>
                      <Link to={`/faq/${p.id}`} className="faq-contrib-title">
                        {p.title}
                      </Link>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Current Version: <strong>v{p.currentVersion}</strong></span>
                      <span>•</span>
                      <span>{p.solutions?.length || 0} Solution(s)</span>
                    </div>
                  </div>
                  <Link to={`/faq/${p.id}`} className="btn btn-outline btn-sm">
                    View
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* Suggested Updates */}
        {activeTab === 'suggested' && (
          <div className="faq-contrib-list">
            {suggestedUpdates.length === 0 ? (
              <div className="faq-empty-state-box">
                <Edit3 size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Suggested Updates Pending</h3>
                <p>You haven't submitted any update proposals that are awaiting review.</p>
              </div>
            ) : (
              suggestedUpdates.map((u) => (
                <div key={u.id} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-badge-status status-pending">Update Pending</span>
                      <span className="faq-contrib-title">
                        {u.problemTitle} {u.solutionTitle && `(Solution: ${u.solutionTitle})`}
                      </span>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Change: <em>{u.changeDescription}</em></span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Approved Updates */}
        {activeTab === 'approved' && (
          <div className="faq-contrib-list">
            {approvedUpdates.length === 0 ? (
              <div className="faq-empty-state-box">
                <CheckCircle2 size={28} className="text-muted" style={{ marginBottom: 12 }} />
                <h3>No Approved Update History</h3>
                <p>You haven't had any versioned updates merged into existing records yet.</p>
              </div>
            ) : (
              approvedUpdates.map((v, i) => (
                <div key={i} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-version-chip">v{v.version}</span>
                      <span className="faq-contrib-title">{v.problemTitle}</span>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Summary: {v.changeDescription}</span>
                      <span>•</span>
                      <span>Approved on: {formatDate(v.updatedAt)}</span>
                    </div>
                  </div>
                  <Link to={`/faq/${v.problemId}`} className="btn btn-outline btn-sm">
                    View Problem
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* Rejected */}
        {activeTab === 'rejected' && (
          <div className="faq-contrib-list">
            {rejectedItems.length === 0 ? (
              <div className="faq-empty-state-box">
                <CheckCircle2 size={28} className="text-success" style={{ marginBottom: 12 }} />
                <h3>No Rejected Submissions</h3>
                <p>Great work! None of your technical submissions or updates have been rejected.</p>
              </div>
            ) : (
              rejectedItems.map((r, i) => (
                <div key={i} className="faq-contrib-item-card">
                  <div className="faq-contrib-info">
                    <div className="faq-contrib-title-row">
                      <span className="faq-badge-status status-rejected">Rejected</span>
                      <span className="faq-contrib-title">{r.title}</span>
                    </div>
                    <div className="faq-contrib-meta-row">
                      <span>Feedback: {r.rejectionReason || 'Does not meet contribution guidelines.'}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
