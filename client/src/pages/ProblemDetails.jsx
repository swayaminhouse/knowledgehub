import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  FolderGit2,
  Code,
  ShieldCheck,
  History,
  Edit3,
  PlusCircle,
  AlertCircle,
  Copy,
  Check,
  FileQuestion,
} from 'lucide-react';
import { useFAQ } from '../context/FAQContext';
import { FAQNav } from '../components/faq/FAQNav';
import { SolutionCard } from '../components/faq/SolutionCard';
import { CommentSection } from '../components/faq/CommentSection';
import { VersionHistoryModal } from '../components/faq/VersionHistoryModal';
import '../styles/ProblemDetails.css';
import faqService from '../services/faqService';

export function ProblemDetails() {
  const { id } = useParams();
  const {
    problems,
    suggestProblemUpdate,
    suggestSolutionUpdate,
    addAlternativeSolution,
  } = useFAQ();

  const [problemData, setProblemData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;
    async function loadDetails() {
      try {
        setLoading(true);
        const res = await faqService.getProblemDetails(id);
        if (isActive && res?.data?.problem) {
          const p = res.data.problem;
          setProblemData({
            ...p,
            projectName: p.project_name || '',
            moduleName: p.module_name || '',
            errorMessage: p.error_message || '',
            description: p.problem_description || '',
            stepsToReproduce: p.steps_to_reproduce || '',
            rootCause: p.root_cause || '',
            currentVersion: p.current_version || '1.1',
            createdAt: p.created_at,
            contributor: {
              name: p.contributor_name || 'Employee',
            },
            solutions: (res.data.solutions || []).map((s) => ({
              ...s,
              problemId: s.problem_id || p.id,
              codeSnippet: s.code_snippet || '',
              codeLanguage: s.code_language || 'javascript',
              currentVersion: s.current_version || '1.1',
              verificationStatus: s.verification_status || 'Verified Solution',
              status: s.verification_status || s.status || 'Verified Solution',
              helpfulCount: s.helpful_count || 0,
              notHelpfulCount: s.not_helpful_count || 0,
              createdAt: s.created_at,
              contributor: {
                name: s.contributor_name || 'Employee',
              },
            })),
            comments: [],
          });
        }
      } catch (err) {
        console.error('Failed to load problem details:', err);
      } finally {
        if (isActive) setLoading(false);
      }
    }
    loadDetails();
    return () => {
      isActive = false;
    };
  }, [id]);

  const contextProblem = problems.find((p) => p.id === id);
  const problem = useMemo(() => {
    if (!problemData) return contextProblem;
    const contextSolutionsMap = new Map((contextProblem?.solutions || []).map((s) => [s.id, s]));
    const mergedSolutions = (problemData.solutions || []).map((dbSol) => {
      const ctxSol = contextSolutionsMap.get(dbSol.id);
      if (ctxSol) {
        return {
          ...dbSol,
          helpfulCount: ctxSol.helpfulCount ?? dbSol.helpfulCount,
          notHelpfulCount: ctxSol.notHelpfulCount ?? dbSol.notHelpfulCount,
          userVotes: ctxSol.userVotes || dbSol.userVotes,
        };
      }
      return dbSol;
    });

    const dbSolutionIds = new Set((problemData.solutions || []).map((s) => s.id));
    const extraSolutions = (contextProblem?.solutions || []).filter((s) => !dbSolutionIds.has(s.id));

    return {
      ...problemData,
      solutions: [...mergedSolutions, ...extraSolutions],
      comments:
        contextProblem?.comments && contextProblem.comments.length > 0
          ? contextProblem.comments
          : problemData.comments || [],
    };
  }, [problemData, contextProblem]);

  // Modals state
  const [showProblemHistory, setShowProblemHistory] = useState(false);
  const [selectedSolutionForHistory, setSelectedSolutionForHistory] = useState(null);

  const [showSuggestProblemUpdate, setShowSuggestProblemUpdate] = useState(false);
  const [updateProblemForm, setUpdateProblemForm] = useState({
    title: '',
    description: '',
    errorMessage: '',
    stepsToReproduce: '',
    rootCause: '',
    changeDescription: '',
  });

  const [showAddAlternativeModal, setShowAddAlternativeModal] = useState(false);
  const [newSolutionForm, setNewSolutionForm] = useState({
    title: '',
    instructions: '',
    codeSnippet: '',
  });

  const [solutionToUpdate, setSolutionToUpdate] = useState(null);
  const [updateSolutionForm, setUpdateSolutionForm] = useState({
    title: '',
    instructions: '',
    codeSnippet: '',
    changeDescription: '',
  });

  const [copiedError, setCopiedError] = useState(false);
  const [notification, setNotification] = useState('');

  if (loading && !problem) {
    return (
      <div className="faq-details-container">
        <FAQNav />
        <div className="faq-empty-state-box" style={{ marginTop: 40 }}>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
            Loading problem details and verified solutions...
          </p>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="faq-details-container">
        <FAQNav />
        <div className="faq-empty-state-box" style={{ marginTop: 40 }}>
          <AlertCircle size={32} className="text-danger" style={{ marginBottom: 12 }} />
          <h3>Technical Problem Not Found</h3>
          <p>
            The requested problem record may have been removed or does not exist in the active session.
          </p>
          <Link to="/faq/explore" className="btn btn-primary btn-sm">
            Back to Problem Library
          </Link>
        </div>
      </div>
    );
  }

  const handleCopyError = () => {
    if (!problem.errorMessage) return;
    navigator.clipboard.writeText(problem.errorMessage);
    setCopiedError(true);
    setTimeout(() => setCopiedError(false), 2000);
  };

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

  // Open Suggest Problem Update Modal
  const openSuggestProblemUpdate = () => {
    setUpdateProblemForm({
      title: problem.title,
      description: problem.description,
      errorMessage: problem.errorMessage || '',
      stepsToReproduce: problem.stepsToReproduce || '',
      rootCause: problem.rootCause || '',
      changeDescription: '',
    });
    setShowSuggestProblemUpdate(true);
  };

  const submitProblemUpdate = (e) => {
    e.preventDefault();
    if (!updateProblemForm.changeDescription.trim()) {
      alert('Please describe what you improved or updated in this problem.');
      return;
    }
    suggestProblemUpdate(
      problem.id,
      {
        title: updateProblemForm.title,
        description: updateProblemForm.description,
        errorMessage: updateProblemForm.errorMessage,
        stepsToReproduce: updateProblemForm.stepsToReproduce,
        rootCause: updateProblemForm.rootCause,
      },
      updateProblemForm.changeDescription
    );
    setShowSuggestProblemUpdate(false);
    setNotification('Your problem update proposal was submitted for peer review!');
    setTimeout(() => setNotification(''), 4000);
  };

  // Open Suggest Solution Update Modal
  const openSuggestSolutionUpdate = (sol) => {
    setSolutionToUpdate(sol);
    setUpdateSolutionForm({
      title: sol.title,
      instructions: sol.instructions,
      codeSnippet: sol.codeSnippet || '',
      changeDescription: '',
    });
  };

  const submitSolutionUpdate = (e) => {
    e.preventDefault();
    if (!updateSolutionForm.changeDescription.trim()) {
      alert('Please provide a brief reason or summary of changes.');
      return;
    }
    suggestSolutionUpdate(
      problem.id,
      solutionToUpdate.id,
      {
        title: updateSolutionForm.title,
        instructions: updateSolutionForm.instructions,
        codeSnippet: updateSolutionForm.codeSnippet,
      },
      updateSolutionForm.changeDescription
    );
    setSolutionToUpdate(null);
    setNotification('Solution update proposal submitted for peer review!');
    setTimeout(() => setNotification(''), 4000);
  };

  // Submit Alternative Solution
  const submitAlternativeSolution = (e) => {
    e.preventDefault();
    if (!newSolutionForm.instructions.trim()) {
      alert('Please provide detailed solution instructions.');
      return;
    }
    addAlternativeSolution(problem.id, {
      title: newSolutionForm.title || 'Alternative Solution',
      instructions: newSolutionForm.instructions,
      codeSnippet: newSolutionForm.codeSnippet,
    });
    setShowAddAlternativeModal(false);
    setNewSolutionForm({ title: '', instructions: '', codeSnippet: '' });
    setNotification('Alternative solution added successfully to this problem!');
    setTimeout(() => setNotification(''), 4000);
  };

  return (
    <div className="faq-details-container">
      <FAQNav />

      {/* Top Back and Navigation Bar */}
      <div className="faq-details-back-bar">
        <Link to="/faq/explore" className="faq-back-link">
          <ArrowLeft size={16} />
          <span>Back to Problem Library</span>
        </Link>
        <span className="faq-version-chip">Published Version {problem.currentVersion || '1.1'}</span>
      </div>

      {/* Temporary Toast Notification */}
      {notification && (
        <div className="faq-submission-success-banner" style={{ padding: '12px 16px' }}>
          <Check size={18} className="faq-success-icon" />
          <div className="faq-success-content" style={{ margin: 0 }}>
            <p style={{ margin: 0, fontWeight: 600 }}>{notification}</p>
          </div>
        </div>
      )}

      {/* Problem Information Card */}
      <div className="faq-problem-detail-card">
        <div className="faq-detail-header-meta">
          <div className="faq-tags-group">
            <span className="faq-tech-badge">
              <Code size={13} />
              <span>{problem.technology}</span>
            </span>
            <span className="faq-project-badge">
              <FolderGit2 size={13} />
              <span>{problem.projectName}</span>
            </span>
            {problem.moduleName && (
              <span className="faq-module-badge">{problem.moduleName}</span>
            )}
          </div>

          <div className="faq-status-group">
            <span className="faq-badge-status status-published">
              <ShieldCheck size={13} />
              <span>{problem.status || 'Published'}</span>
            </span>
          </div>
        </div>

        <h2 className="faq-problem-detail-title">{problem.title}</h2>

        <div className="faq-contributor-detail-bar">
          <span className="faq-meta-item">
            <User size={14} />
            <span>Originally Contributed by <strong>{problem.contributor?.name || 'Employee'}</strong></span>
          </span>
          <span className="faq-meta-dot">•</span>
          <span className="faq-meta-item">
            <Calendar size={14} />
            <span>Documented on {formatDate(problem.createdAt)}</span>
          </span>
          <span className="faq-meta-dot">•</span>
          <span className="faq-meta-item">
            <History size={14} />
            <span>Version {problem.currentVersion || '1.1'}</span>
          </span>
        </div>

        {/* Error Message / Stack Trace if provided */}
        {problem.errorMessage && (
          <div className="faq-error-callout-block">
            <div className="faq-error-callout-header">
              <span>Error Message / Diagnostic Stack Trace</span>
              <button
                type="button"
                onClick={handleCopyError}
                className="faq-copy-btn"
                title="Copy error trace"
              >
                {copiedError ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedError ? 'Copied' : 'Copy Error'}</span>
              </button>
            </div>
            <pre className="faq-error-pre">
              <code>{problem.errorMessage}</code>
            </pre>
          </div>
        )}

        {/* Problem Description & Diagnosis Sections */}
        <div className="faq-problem-sections-grid">
          <div className="faq-detail-section full-width">
            <h4>Problem Description &amp; Symptoms</h4>
            <p>{problem.description}</p>
          </div>

          {/* {problem.stepsToReproduce && (
            <div className="faq-detail-section">
              <h4>Steps to Reproduce</h4>
              <p style={{ whiteSpace: 'pre-line' }}>{problem.stepsToReproduce}</p>
            </div>
          )} */}

          
        </div>

        {/* Problem Action Toolbar */}
        <div className="faq-problem-actions-toolbar">
          <div className="faq-action-btns-group">
            <button
              type="button"
              onClick={openSuggestProblemUpdate}
              className="btn btn-outline btn-sm"
            >
              <Edit3 size={14} />
              <span>Suggest Problem Update</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProblemHistory(true)}
              className="btn btn-outline btn-sm"
            >
              <History size={14} />
              <span>View Problem Version History</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddAlternativeModal(true)}
            className="btn btn-primary btn-sm"
          >
            <PlusCircle size={14} />
            <span>Add Alternative Solution</span>
          </button>
        </div>
      </div>

      {/* Solutions Section */}
      <div className="faq-solutions-container">
        <div className="faq-solutions-header">
          <div className="faq-solutions-title-group">
            <h3>
              <ShieldCheck size={22} className="text-success" />
              <span>Documented Solutions ({problem.solutions?.length || 0})</span>
            </h3>
            <p>
              Peer-contributed, verified technical resolutions for this specific problem and error signature.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddAlternativeModal(true)}
            className="btn btn-outline btn-sm"
          >
            <PlusCircle size={14} />
            <span>Contribute Another Solution</span>
          </button>
        </div>

        {/* Render Each Solution */}
        {!problem.solutions || problem.solutions.length === 0 ? (
          <div className="faq-empty-state-box">
            <FileQuestion size={30} className="text-muted" style={{ marginBottom: 12 }} />
            <h3>No Solutions Provided Yet</h3>
            <p>
              This problem was submitted without an attached solution. Have you solved this issue before?
              Contribute a verified solution to assist the team.
            </p>
            <button
              type="button"
              onClick={() => setShowAddAlternativeModal(true)}
              className="btn btn-primary btn-sm"
            >
              <PlusCircle size={15} />
              <span>Submit the First Solution</span>
            </button>
          </div>
                ) : (
          problem.solutions.map((sol, index) => (
            <SolutionCard
              key={sol.id}
              problemId={problem.id}
              solution={sol}
              solutionIndex={index + 1}
              onSuggestSolutionUpdate={openSuggestSolutionUpdate}
              onViewSolutionHistory={(s) => setSelectedSolutionForHistory(s)}
            />
          ))
        )}

        {/* Identified Root Cause - shown after all solutions */}
        {problem.rootCause && (
          <div className="faq-detail-section faq-root-cause-section">
            <h4>Identified Root Cause</h4>
            <p style={{ whiteSpace: 'pre-line' }}>
              {problem.rootCause}
            </p>
          </div>
        )}
      </div>
      {/* Discussion & Comments */}
      <CommentSection problemId={problem.id} comments={problem.comments || []} />

      {/* Problem Version History Modal */}
      <VersionHistoryModal
        isOpen={showProblemHistory}
        onClose={() => setShowProblemHistory(false)}
        title={`Version History: ${problem.title}`}
        itemType="problem"
        currentVersion={problem.currentVersion || '1.1'}
        versionHistory={problem.versionHistory || []}
      />

      {/* Solution Version History Modal */}
      {selectedSolutionForHistory && (
        <VersionHistoryModal
          isOpen={!!selectedSolutionForHistory}
          onClose={() => setSelectedSolutionForHistory(null)}
          title={`Solution Version History: ${selectedSolutionForHistory.title || 'Solution'}`}
          itemType="solution"
          currentVersion={selectedSolutionForHistory.currentVersion || '1.1'}
          versionHistory={selectedSolutionForHistory.versionHistory || []}
        />
      )}

      {/* Modal: Suggest Problem Update */}
      {showSuggestProblemUpdate && (
        <div className="faq-modal-overlay" onClick={() => setShowSuggestProblemUpdate(false)}>
          <div className="faq-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="faq-modal-header">
              <div className="faq-modal-title-wrap">
                <Edit3 size={18} className="text-primary" />
                <h4>Suggest Problem Update (v{problem.currentVersion} &rarr; next)</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowSuggestProblemUpdate(false)}
                className="faq-modal-close-btn"
              >
                &times;
              </button>
            </div>
            <form onSubmit={submitProblemUpdate}>
              <div className="faq-modal-body">
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 14 }}>
                  Approved updates never overwrite the historical record. They will be archived in the version timeline and assigned a new version number.
                </p>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">
                    What did you change or improve? <span className="faq-required-star">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Added Vite 5 reproduction steps and refined root cause"
                    value={updateProblemForm.changeDescription}
                    onChange={(e) =>
                      setUpdateProblemForm({ ...updateProblemForm, changeDescription: e.target.value })
                    }
                    className="faq-form-input"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Problem Title</label>
                  <input
                    type="text"
                    value={updateProblemForm.title}
                    onChange={(e) =>
                      setUpdateProblemForm({ ...updateProblemForm, title: e.target.value })
                    }
                    className="faq-form-input"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Problem Description</label>
                  <textarea
                    rows={3}
                    value={updateProblemForm.description}
                    onChange={(e) =>
                      setUpdateProblemForm({ ...updateProblemForm, description: e.target.value })
                    }
                    className="faq-form-textarea"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Underlying Root Cause</label>
                  <textarea
                    rows={2}
                    value={updateProblemForm.rootCause}
                    onChange={(e) =>
                      setUpdateProblemForm({ ...updateProblemForm, rootCause: e.target.value })
                    }
                    className="faq-form-textarea"
                  />
                </div>
              </div>
              <div className="faq-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowSuggestProblemUpdate(false)}
                  className="btn btn-outline btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Submit Update for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Alternative Solution */}
      {showAddAlternativeModal && (
        <div className="faq-modal-overlay" onClick={() => setShowAddAlternativeModal(false)}>
          <div className="faq-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="faq-modal-header">
              <div className="faq-modal-title-wrap">
                <PlusCircle size={18} className="text-primary" />
                <h4>Contribute Alternative Solution</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAlternativeModal(false)}
                className="faq-modal-close-btn"
              >
                &times;
              </button>
            </div>
            <form onSubmit={submitAlternativeSolution}>
              <div className="faq-modal-body">
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 14 }}>
                  Multiple approaches may solve the same problem (e.g. alternate libraries, configuration vs code changes). Each solution maintains independent feedback and version history.
                </p>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Solution Title / Summary</label>
                  <input
                    type="text"
                    placeholder="e.g., Alternative approach using custom hook caching"
                    value={newSolutionForm.title}
                    onChange={(e) =>
                      setNewSolutionForm({ ...newSolutionForm, title: e.target.value })
                    }
                    className="faq-form-input"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">
                    Step-by-step Instructions <span className="faq-required-star">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe how to implement this alternative solution..."
                    value={newSolutionForm.instructions}
                    onChange={(e) =>
                      setNewSolutionForm({ ...newSolutionForm, instructions: e.target.value })
                    }
                    className="faq-form-textarea"
                  />
                </div>

                <div className="faq-form-group">
                  <label className="faq-form-label">Code Snippet (Optional)</label>
                  <textarea
                    rows={4}
                    placeholder="// Implementation code snippet..."
                    value={newSolutionForm.codeSnippet}
                    onChange={(e) =>
                      setNewSolutionForm({ ...newSolutionForm, codeSnippet: e.target.value })
                    }
                    className="faq-form-textarea faq-code-input"
                  />
                </div>
              </div>
              <div className="faq-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAddAlternativeModal(false)}
                  className="btn btn-outline btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Add Alternative Solution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Suggest Solution Update */}
      {solutionToUpdate && (
        <div className="faq-modal-overlay" onClick={() => setSolutionToUpdate(null)}>
          <div className="faq-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="faq-modal-header">
              <div className="faq-modal-title-wrap">
                <Edit3 size={18} className="text-primary" />
                <h4>Suggest Solution Update (v{solutionToUpdate.currentVersion} &rarr; next)</h4>
              </div>
              <button
                type="button"
                onClick={() => setSolutionToUpdate(null)}
                className="faq-modal-close-btn"
              >
                &times;
              </button>
            </div>
            <form onSubmit={submitSolutionUpdate}>
              <div className="faq-modal-body">
                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">
                    What did you improve in this solution? <span className="faq-required-star">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Updated code snippet to fix edge case with null values"
                    value={updateSolutionForm.changeDescription}
                    onChange={(e) =>
                      setUpdateSolutionForm({ ...updateSolutionForm, changeDescription: e.target.value })
                    }
                    className="faq-form-input"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Solution Title</label>
                  <input
                    type="text"
                    value={updateSolutionForm.title}
                    onChange={(e) =>
                      setUpdateSolutionForm({ ...updateSolutionForm, title: e.target.value })
                    }
                    className="faq-form-input"
                  />
                </div>

                <div className="faq-form-group" style={{ marginBottom: 12 }}>
                  <label className="faq-form-label">Instructions</label>
                  <textarea
                    rows={4}
                    value={updateSolutionForm.instructions}
                    onChange={(e) =>
                      setUpdateSolutionForm({ ...updateSolutionForm, instructions: e.target.value })
                    }
                    className="faq-form-textarea"
                  />
                </div>

                <div className="faq-form-group">
                  <label className="faq-form-label">Code Snippet</label>
                  <textarea
                    rows={4}
                    value={updateSolutionForm.codeSnippet}
                    onChange={(e) =>
                      setUpdateSolutionForm({ ...updateSolutionForm, codeSnippet: e.target.value })
                    }
                    className="faq-form-textarea faq-code-input"
                  />
                </div>
              </div>
              <div className="faq-modal-footer">
                <button
                  type="button"
                  onClick={() => setSolutionToUpdate(null)}
                  className="btn btn-outline btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Submit Update for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
