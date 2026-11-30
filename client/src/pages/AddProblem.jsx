import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  X,
  CheckCircle2,
  Paperclip,
  Send,
  Eye,
  Check,
  ArrowRight,
  ArrowLeft,
  FileQuestion,
  Edit3,
} from 'lucide-react';
import { useFAQ } from '../context/FAQContext';
import { FAQNav } from '../components/faq/FAQNav';
import { ContributionGuidelines } from '../components/faq/ContributionGuidelines';
import { DuplicateResults } from '../components/faq/DuplicateResults';
import '../styles/AddProblem.css';
import faqService from '../services/faqService';

export function AddProblem() {
  const navigate = useNavigate();
  const { addAlternativeSolution, refreshProblems } = useFAQ();
  // Wizard Step State (Step 1: Problem Details, Step 2: Add Solution)
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Problem Fields State
  const [title, setTitle] = useState('');
  const [technology, setTechnology] = useState('');
  const [projectName, setProjectName] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [description, setDescription] = useState('');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [rootCause, setRootCause] = useState('');

  // Step 2: Solution Fields State
  const [solutionTitle, setSolutionTitle] = useState('');
  const [solutionDescription, setSolutionDescription] = useState('');
  const [solutionInstructions, setSolutionInstructions] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [attachments, setAttachments] = useState([]);

  // UI / Validation State
  const [errors, setErrors] = useState({});
  const [submittedProblem, setSubmittedProblem] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live duplicate detection using the backend API
  const [duplicateStatus, setDuplicateStatus] = useState({
    exactMatch: null,
    similarMatches: [],
    canSubmit: true,
  });
  const [duplicateLoading, setDuplicateLoading] = useState(false);

  useEffect(() => {
    if (!title.trim() && !errorMessage.trim() && !description.trim()) {
      setDuplicateStatus({
        exactMatch: null,
        similarMatches: [],
        canSubmit: true,
      });
      setDuplicateLoading(false);
      return undefined;
    }

    let isActive = true;

    const timer = setTimeout(async () => {
      try {
        setDuplicateLoading(true);

        const result = await faqService.checkSimilarProblems({
          title,
          errorMessage,
          description,
          technology,
          projectName,
        });

        if (isActive) {
          setDuplicateStatus(result);
        }
      } catch (error) {
        console.error('Duplicate check failed:', error);

        if (isActive) {
          setDuplicateStatus({
            exactMatch: null,
            similarMatches: [],
            canSubmit: true,
          });
        }
      } finally {
        if (isActive) {
          setDuplicateLoading(false);
        }
      }
    }, 500);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [title, errorMessage, description, technology, projectName]);

  const titleOrErrorProvided =
    title.trim().length > 3 || errorMessage.trim().length > 5;

  // Validate Step 1 Fields
  const validateStep1 = () => {
    const errs = {};
    if (!title.trim()) errs.title = 'Problem title is required.';
    if (!technology.trim()) errs.technology = 'Technology is required.';
    if (!projectName.trim()) errs.projectName = 'Project name is required.';
    if (!description.trim()) errs.description = 'Problem description is required.';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Validate Step 2 Fields
  const validateStep2 = () => {
    const errs = {};
    if (!solutionInstructions.trim()) {
      errs.solutionInstructions = 'Please provide detailed step-by-step solution instructions.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Step 1 -> Step 2 Navigation (Directly opens Step 2 whether Step 1 is filled or not)
  const handleNextToSolution = () => {
    setCurrentStep(2);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Step 2 -> Step 1 Navigation (Preserves all entered data)
  const handleBackToProblem = () => {
    setCurrentStep(1);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Direct Submission from Step 1 (Problem without Solution)
  const handleSubmitWithoutSolution = async () => {
    if (!validateStep1()) return;

    setIsSubmitting(true);
    try {
      const response = await faqService.createProblem({
        title,
        technology,
        projectName,
        moduleName,
        errorMessage,
        description,
        stepsToReproduce,
        rootCause,
        hasSolution: false,
      });

      const problem = response?.data?.problem;
      if (!problem) {
        throw new Error(response?.message || 'The server did not return the created problem.');
      }

      setSubmittedProblem({
        ...problem,
        currentVersion: problem.current_version || problem.currentVersion || '1.1',
        solutions: [],
      });
      if (typeof refreshProblems === 'function') {
        refreshProblems();
      }
      window.scrollTo({ top: 80, behavior: 'smooth' });
    } catch (error) {
      console.error('Problem submission failed:', error);
      alert(
        error.response?.data?.message ||
        error.message ||
        'Unable to submit the problem. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Final Submission from Step 2 (Problem with Solution)
  const handleSubmitWithSolution = async (e) => {
    if (e) e.preventDefault();

    const isStep1Valid = validateStep1();
    if (!isStep1Valid) {
      setCurrentStep(1);
      return;
    }

    const isStep2Valid = validateStep2();
    if (!isStep2Valid) return;

    setIsSubmitting(true);
    try {
      const response = await faqService.createProblem({
        title,
        technology,
        projectName,
        moduleName,
        errorMessage,
        description,
        stepsToReproduce,
        rootCause,
        solutionTitle: solutionTitle || 'Primary Recommended Solution',
        solutionDescription,
        solutionInstructions,
        codeSnippet,
        hasSolution: true,
      });

      const { problem, solution } = response?.data || {};
      if (!problem) {
        throw new Error(response?.message || 'The server did not return the created problem.');
      }

      setSubmittedProblem({
        ...problem,
        currentVersion: problem.current_version || problem.currentVersion || '1.1',
        solutions: solution ? [solution] : [],
      });
      if (typeof refreshProblems === 'function') {
        refreshProblems();
      }
      window.scrollTo({ top: 80, behavior: 'smooth' });
    } catch (error) {
      console.error('Problem and solution submission failed:', error);
      alert(
        error.response?.data?.message ||
        error.message ||
        'Unable to submit the problem and solution. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setTechnology('');
    setProjectName('');
    setModuleName('');
    setErrorMessage('');
    setDescription('');
    setStepsToReproduce('');
    setRootCause('');
    setSolutionTitle('');
    setSolutionDescription('');
    setSolutionInstructions('');
    setCodeSnippet('');
    setAttachments([]);
    setErrors({});
    setSubmittedProblem(null);
    setCurrentStep(1);
  };

  const handleAddAlternativeToExisting = (existingProblem) => {
    if (!solutionInstructions.trim()) {
      alert('Please fill out the solution instructions section first, then click this button.');
      return;
    }
    addAlternativeSolution(existingProblem.id, {
      title: solutionTitle || 'Alternative Solution',
      instructions: solutionInstructions,
      codeSnippet,
      attachments,
    });
    alert(`Success! Solution was attached as an alternative solution to "${existingProblem.title}".`);
    navigate(`/faq/${existingProblem.id}`);
  };

  return (
    <div className="faq-add-problem-container">
      <FAQNav />

      {/* Guidelines Section */}
      <ContributionGuidelines />

      {/* Submission Success Confirmation */}
      {submittedProblem && (
        <div className="faq-submission-success-banner">
          <CheckCircle2 size={24} className="faq-success-icon" />
          <div className="faq-success-content">
            <h4>Problem Published Successfully!</h4>
            <p>
              Your problem <strong>"{submittedProblem.title}"</strong> has been published to KnowledgeHub
              and is now live in Explore Problems (v{submittedProblem.currentVersion}).
              {submittedProblem.solutions?.length > 0
                ? ' Includes 1 verified solution ready for peers.'
                : ' Marked as an unsolved problem so colleagues can contribute solutions.'}
            </p>
            <div className="faq-success-actions">
              <Link to={`/faq/${submittedProblem.id}`} className="btn btn-primary btn-sm">
                <Eye size={15} />
                <span>View Problem Record</span>
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="btn btn-outline btn-sm"
              >
                <PlusCircle size={15} />
                <span>Submit Another Problem</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Two-Step Wizard Form Card */}
      <div className="faq-form-card">
        {/* Two-Step Progress Indicator */}
        <div
          className="faq-stepper-container"
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin="1"
          aria-valuemax="2"
        >
          {/* Step 1 Indicator */}
          <div
            className={`faq-stepper-step ${currentStep === 1 ? 'active' : ''} ${(title.trim() && description.trim()) ? 'completed' : ''
              }`}
            onClick={() => setCurrentStep(1)}
            role="button"
            tabIndex={0}
            title="Step 1: Problem Details"
            style={{ cursor: 'pointer' }}
          >
            <div className="faq-step-indicator">
              {(title.trim() && description.trim() && currentStep !== 1) ? <Check size={16} /> : <span>1</span>}
            </div>
            <div className="faq-step-label-wrap">
              <span className="faq-step-number">Step 1</span>
              <span className="faq-step-title">Problem Details</span>
            </div>
          </div>

          {/* Stepper Connecting Line */}
          <div className={`faq-stepper-line ${(title.trim() && description.trim()) || currentStep > 1 ? 'completed' : ''}`} />

          {/* Step 2 Indicator */}
          <div
            className={`faq-stepper-step ${currentStep === 2 ? 'active' : ''}`}
            onClick={() => setCurrentStep(2)}
            role="button"
            tabIndex={0}
            title="Step 2: Add Solution"
            style={{ cursor: 'pointer' }}
          >
            <div className="faq-step-indicator">
              <span>2</span>
            </div>
            <div className="faq-step-label-wrap">
              <span className="faq-step-number">Step 2</span>
              <span className="faq-step-title">Add Solution</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            STEP 1: ADD PROBLEM DETAILS
           ========================================================================= */}
        {currentStep === 1 && (
          <div className="faq-step-pane">
            <h3 className="faq-form-section-title">Step 1: Problem Details</h3>
            <p className="faq-form-section-desc">
              Document reproducible issues, exact error traces, environment nuances, and root causes.
            </p>

            {/* Live Duplicate Detection Warning UI */}
            {duplicateLoading && (
              <p className="faq-form-section-desc" aria-live="polite">
                Checking for similar problems...
              </p>
            )}
            <DuplicateResults
              exactMatch={duplicateStatus.exactMatch}
              similarMatches={duplicateStatus.similarMatches}
              onAddAlternativeToExisting={handleAddAlternativeToExisting}
              titleOrErrorProvided={titleOrErrorProvided}
            />

            <div className="faq-form-grid">
              {/* 1. Problem Title */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">
                  Problem Title <span className="faq-required-star">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., PostgreSQL connection pool exhaustion under high concurrency"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`faq-form-input ${errors.title ? 'has-error' : ''}`}
                />
                {errors.title && <span className="faq-field-error-msg">{errors.title}</span>}
              </div>

              {/* 2. Technology */}
              <div className="faq-form-group">
                <label className="faq-form-label">
                  Technology / Framework <span className="faq-required-star">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., React 19, PostgreSQL, Docker, Vite, Node.js"
                  value={technology}
                  onChange={(e) => setTechnology(e.target.value)}
                  className={`faq-form-input ${errors.technology ? 'has-error' : ''}`}
                />
                {errors.technology && <span className="faq-field-error-msg">{errors.technology}</span>}
              </div>

              {/* 3. Project Name */}
              <div className="faq-form-group">
                <label className="faq-form-label">
                  Project Name <span className="faq-required-star">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., KnowledgeHub, Customer Portal, ERP Engine"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className={`faq-form-input ${errors.projectName ? 'has-error' : ''}`}
                />
                {errors.projectName && <span className="faq-field-error-msg">{errors.projectName}</span>}
              </div>

              {/* 4. Module Name */}
              <div className="faq-form-group">
                <label className="faq-form-label">Module / Service Name</label>
                <input
                  type="text"
                  placeholder="e.g., AuthModule, SyncWorker, DatabaseGateway"
                  value={moduleName}
                  onChange={(e) => setModuleName(e.target.value)}
                  className="faq-form-input"
                />
              </div>

              {/* 5. Error Message */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">Error Message / Stack Trace</label>
                <textarea
                  rows={2}
                  placeholder="Paste the exact compiler, terminal, or runtime error string..."
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  className="faq-form-textarea faq-code-input"
                />
              </div>

              {/* 6. Problem Description */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">
                  Problem Description <span className="faq-required-star">*</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe the technical symptom, environment, and conditions when the problem manifests..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`faq-form-textarea ${errors.description ? 'has-error' : ''}`}
                />
                {errors.description && <span className="faq-field-error-msg">{errors.description}</span>}
              </div>

              {/* 7. Steps to Reproduce
              <div className="faq-form-group">
                <label className="faq-form-label">Steps to Reproduce</label>
                <textarea
                  rows={2}
                  placeholder="1. Launch service with --cluster flag&#10;2. Dispatch 50 concurrent requests"
                  value={stepsToReproduce}
                  onChange={(e) => setStepsToReproduce(e.target.value)}
                  className="faq-form-textarea"
                />
              </div> */}

              {/* 8. Root Cause */}

            </div>

            {/* Step 1 Actions Bar */}
            <div className="faq-form-actions-bar">
              <div className="faq-form-left-actions">
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn btn-outline btn-sm"
                >
                  <X size={14} />
                  <span>Clear Form</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/faq/explore')}
                  className="btn btn-outline btn-sm"
                >
                  Cancel
                </button>
              </div>

              <div className="faq-form-right-actions">
                {/* Submit Without Solution Option */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmitWithoutSolution}
                  className="btn btn-outline btn-sm"
                  title="Submit as an open/unsolved problem requesting colleague assistance"
                >
                  <FileQuestion size={15} />
                  <span>Submit Problem Without Solution</span>
                </button>

                {/* Prominent Next Step Button */}
                <button
                  type="button"
                  onClick={handleNextToSolution}
                  className="btn btn-primary btn-sm faq-btn-next-step"
                  title="Proceed to Step 2 to add the working solution"
                >
                  <span>Next: Add Solution</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: ADD SOLUTION
           ========================================================================= */}
        {currentStep === 2 && (
          <div className="faq-step-pane">
            <h3 className="faq-form-section-title">Step 2: Add Solution</h3>
            <p className="faq-form-section-desc">
              Provide actionable resolution instructions, verified code snippets, and reproduction evidence.
            </p>

            {/* Quick Context Banner of Problem from Step 1 */}
            <div className="faq-step2-problem-summary">
              <div className="faq-step2-summary-text">
                <span className="faq-step2-summary-title">
                  Solving Problem: {title.trim() ? title : 'New Technical Problem (Step 1 Details)'}
                </span>
                <span className="faq-step2-summary-meta">
                  Technology: <strong>{technology.trim() ? technology : 'Not specified yet'}</strong> • Project: <strong>{projectName.trim() ? projectName : 'Not specified yet'}</strong>
                  {moduleName && <> • Module: <strong>{moduleName}</strong></>}
                </span>
              </div>
              <button
                type="button"
                onClick={handleBackToProblem}
                className="btn btn-outline btn-xs"
                title="Edit problem details in Step 1"
              >
                <Edit3 size={13} />
                <span>Edit Problem Info</span>
              </button>
            </div>

            <div className="faq-form-grid">
              {/* Solution Title */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">Solution Title / Summary</label>
                <input
                  type="text"
                  placeholder="e.g., Configure connection pool reaper with max lifetime timeout"
                  value={solutionTitle}
                  onChange={(e) => setSolutionTitle(e.target.value)}
                  className="faq-form-input"
                />
              </div>

              {/* Solution Description */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">Solution Description / Overview</label>
                <textarea
                  rows={2}
                  placeholder="Provide a concise summary explaining how this solution resolves the root cause..."
                  value={solutionDescription}
                  onChange={(e) => setSolutionDescription(e.target.value)}
                  className="faq-form-textarea"
                />
              </div>

              {/* Step-by-step Solution Instructions */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">
                  Step-by-step Solution Instructions <span className="faq-required-star">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Step 1: Update postgres client config&#10;Step 2: Add connection timeout handlers&#10;Step 3: Test connection reclamation under load..."
                  value={solutionInstructions}
                  onChange={(e) => setSolutionInstructions(e.target.value)}
                  className={`faq-form-textarea ${errors.solutionInstructions ? 'has-error' : ''}`}
                />
                {errors.solutionInstructions && (
                  <span className="faq-field-error-msg">{errors.solutionInstructions}</span>
                )}
              </div>

              {/* Code Snippet (Optional) */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">
                  Code Snippet / Config Example (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="// Paste configuration, patch, or implementation fix here..."
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="faq-form-textarea faq-code-input"
                />
              </div>


              <div className="faq-form-group">
                <label className="faq-form-label">Underlying Root Cause</label>
                <textarea
                  rows={2}
                  placeholder="Why did this fail? (e.g., Unreleased connection handles in async callback loop)"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="faq-form-textarea"
                />
              </div>

              {/* Screenshot / Attachment (Optional) */}
              <div className="faq-form-group full-width">
                <label className="faq-form-label">Screenshot / Log Attachment (Optional)</label>
                <div
                  className="faq-attachment-upload-box"
                  onClick={() => {
                    const mockFileName = `diagnostic_log_${Date.now()}.log`;
                    setAttachments([...attachments, { name: mockFileName, size: '24 KB' }]);
                  }}
                >
                  <Paperclip size={20} className="text-muted" />
                  <p>
                    Click to attach log file or diagnostic screenshot (Frontend demonstration)
                  </p>
                  {attachments.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', gap: 6, justifyContent: 'center' }}>
                      {attachments.map((att, idx) => (
                        <span key={idx} className="faq-tech-pill-sm">
                          {att.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Step 2 Actions Bar */}
            <div className="faq-form-actions-bar">
              <div className="faq-form-left-actions">
                <button
                  type="button"
                  onClick={handleBackToProblem}
                  className="btn btn-outline btn-sm"
                  title="Return to Step 1 without losing any data"
                >
                  <ArrowLeft size={14} />
                  <span>Back to Problem Details</span>
                </button>
              </div>

              <div className="faq-form-right-actions">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmitWithSolution}
                  className="btn btn-primary btn-sm"
                  title="Publish problem and solution immediately to KnowledgeHub"
                >
                  <Send size={14} />
                  <span>Publish Problem &amp; Solution</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
