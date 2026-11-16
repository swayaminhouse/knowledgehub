import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  X,
  PlusCircle,
  Inbox,
  ArrowUpDown,
} from 'lucide-react';
import { FAQNav } from '../components/faq/FAQNav';
import { ProblemCard } from '../components/faq/ProblemCard';
import '../styles/ExploreProblems.css';
import faqService from '../services/faqService';

export function ExploreProblems() {
  const [problems, setProblems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState('ALL');
  const [selectedProject, setSelectedProject] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Load published FAQ problems from the backend.
  useEffect(() => {
    let isActive = true;

    const loadProblems = async () => {
      try {
        setIsLoading(true);
        setLoadError('');

        const response = await faqService.getProblems({ page: 1, limit: 50 });
        const rows = response?.data?.problems;

        if (!Array.isArray(rows)) {
          throw new Error('The FAQ API returned an unexpected response format.');
        }

        // Convert database snake_case fields to the names used by ProblemCard.
        const mappedProblems = rows.map((problem) => ({
          ...problem,
          projectName: problem.project_name || '',
          moduleName: problem.module_name || '',
          errorMessage: problem.error_message || '',
          description: problem.problem_description || '',
          currentVersion: problem.current_version || '1.1',
          createdAt: problem.created_at,
          contributor: {
            name: problem.contributor_name || 'Employee',
          },
          solutions: (Array.isArray(problem.solutions) ? problem.solutions : []).map((s) => ({
            ...s,
            problemId: s.problem_id || problem.id,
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
        }));

        if (isActive) setProblems(mappedProblems);
      } catch (error) {
        console.error('Failed to load FAQ problems:', error);
        if (isActive) {
          setLoadError(
            error.response?.data?.message ||
            error.message ||
            'Unable to load technical problems. Please try again.'
          );
          setProblems([]);
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadProblems();
    return () => {
      isActive = false;
    };
  }, []);

  const technologies = useMemo(() => {
    const values = new Set();
    problems.forEach((problem) => {
      if (problem.technology) values.add(problem.technology);
    });
    return Array.from(values).sort();
  }, [problems]);

  const projects = useMemo(() => {
    const values = new Set();
    problems.forEach((problem) => {
      if (problem.projectName) values.add(problem.projectName);
    });
    return Array.from(values).sort();
  }, [problems]);

  const filteredProblems = useMemo(() => {
    let result = [...problems];
    const query = searchTerm.trim().toLowerCase();

    if (query) {
      result = result.filter((problem) =>
        [
          problem.title,
          problem.description,
          problem.errorMessage,
          problem.technology,
          problem.moduleName,
          problem.rootCause,
          problem.projectName,
        ].some((value) => String(value || '').toLowerCase().includes(query))
      );
    }

    if (selectedTech !== 'ALL') {
      result = result.filter((problem) => problem.technology === selectedTech);
    }

    if (selectedProject !== 'ALL') {
      result = result.filter((problem) => problem.projectName === selectedProject);
    }

    if (selectedStatus === 'Published') {
      result = result.filter((problem) => problem.status === 'Published');
    } else if (selectedStatus === 'Verified') {
      result = result.filter((problem) =>
        (problem.solutions || []).some(
          (s) => s.status === 'Verified Solution' || s.verificationStatus === 'Verified Solution'
        )
      );
    } else if (selectedStatus === 'Unsolved') {
      result = result.filter((problem) => !problem.solutions || problem.solutions.length === 0);
    }

    result.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'solutions') return (b.solutions?.length || 0) - (a.solutions?.length || 0);
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      return 0;
    });

    return result;
  }, [problems, searchTerm, selectedTech, selectedProject, selectedStatus, sortBy]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedTech !== 'ALL' ||
    selectedProject !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    sortBy !== 'newest';

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedTech('ALL');
    setSelectedProject('ALL');
    setSelectedStatus('ALL');
    setSortBy('newest');
  };

  return (
    <div className="faq-explore-container">
      <FAQNav />

      <div className="faq-filter-card">
        <div className="faq-search-row">
          <div className="faq-search-input-wrap">
            <Search size={18} className="faq-search-icon" />
            <input
              type="text"
              placeholder="Search problem title, error message, stack trace, description, or technology..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="faq-search-input"
            />
          </div>
          {searchTerm && (
            <button type="button" onClick={() => setSearchTerm('')} className="btn btn-outline btn-sm" title="Clear search query">
              <X size={15} />
            </button>
          )}
        </div>

        <div className="faq-filters-row">
          <div className="faq-filter-selects">
            <div className="faq-filter-group">
              <Filter size={14} />
              <span>Technology:</span>
              <select value={selectedTech} onChange={(event) => setSelectedTech(event.target.value)} className="faq-select">
                <option value="ALL">All Technologies</option>
                {technologies.map((tech) => <option key={tech} value={tech}>{tech}</option>)}
              </select>
            </div>

            <div className="faq-filter-group">
              <span>Project:</span>
              <select value={selectedProject} onChange={(event) => setSelectedProject(event.target.value)} className="faq-select">
                <option value="ALL">All Projects</option>
                {projects.map((project) => <option key={project} value={project}>{project}</option>)}
              </select>
            </div>

            <div className="faq-filter-group">
              <span>Status:</span>
              <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className="faq-select">
                <option value="ALL">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Verified">Verified Solution</option>
                <option value="Unsolved">Unsolved (Need Help)</option>
              </select>
            </div>
          </div>

          <div className="faq-sort-controls">
            <div className="faq-filter-group">
              <ArrowUpDown size={14} />
              <span>Sort:</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="faq-select">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="solutions">Most Solutions</option>
                <option value="title">Alphabetical (A-Z)</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button type="button" onClick={handleClearFilters} className="faq-clear-filters-btn">
                <X size={14} />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="faq-results-summary-bar">
        <span className="faq-results-count">
          Showing <strong>{filteredProblems.length}</strong> technical{' '}
          {filteredProblems.length === 1 ? 'problem' : 'problems'} in library
        </span>
        <Link to="/faq/add" className="btn btn-primary btn-sm">
          <PlusCircle size={15} />
          <span>Add New Problem</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="faq-empty-state-box"><p>Loading technical problems...</p></div>
      ) : loadError ? (
        <div className="faq-empty-state-box">
          <h3>Unable to Load Technical Problems</h3>
          <p>{loadError}</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      ) : filteredProblems.length === 0 ? (
        <div className="faq-empty-state-box">
          <div className="faq-empty-icon-wrap"><Inbox size={26} /></div>
          <h3>{problems.length === 0 ? 'No Technical Problems in Knowledge Library' : 'No Problems Matching Your Filters'}</h3>
          <p>
            {problems.length === 0
              ? "Your organization's published problem repository is currently empty. Document real technical challenges, error stacks, and solutions to build our shared engineering intelligence."
              : 'Try clearing your search query or adjusting your technology, project, and status filters to find matching records.'}
          </p>
          {problems.length === 0 ? (
            <Link to="/faq/add" className="btn btn-primary btn-sm"><PlusCircle size={15} /><span>Contribute the First Problem</span></Link>
          ) : (
            <button type="button" onClick={handleClearFilters} className="btn btn-outline btn-sm">Reset All Filters</button>
          )}
        </div>
      ) : (
        <div className="faq-problems-grid">
          {filteredProblems.map((problem) => <ProblemCard key={problem.id} problem={problem} />)}
        </div>
      )}
    </div>
  );
}
