import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Grid,
  List,
  Search,
  ArrowUpDown,
  Plus,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
} from 'lucide-react';

import { resourceService } from '../services/resourceService';
import { ResourceCard } from '../components/resources/ResourceCard';
import { ResourceListItem } from '../components/resources/ResourceListItem';
import { Modal } from '../components/common/Modal';

export function Library() {
  const { user } = useAuth();

  const currentUserId = user?.id;
  const currentUserRole = user?.role;
  const [searchParams, setSearchParams] = useSearchParams();

  // State initialized from URL query params
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get('search') || ''
  );
  const [selectedType, setSelectedType] = useState(
    searchParams.get('type') || 'all'
  );
  const [sortBy, setSortBy] = useState(
    searchParams.get('sort') || 'newest'
  );
  const [page, setPage] = useState(
    parseInt(searchParams.get('page') || '1', 10)
  );
  const [viewMode, setViewMode] = useState('grid');

  const [resources, setResources] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 12,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Delete modal state
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchResources = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await resourceService.getResources({
        search: searchTerm,
        type: selectedType,
        sort: sortBy,
        page,
        limit: 12,
      });

      if (res.success && res.data) {
        setResources(res.data.resources);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(
        'Failed to fetch library resources. Please verify connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Keep URL query params in sync
    const params = {};

    if (searchTerm) params.search = searchTerm;
    if (selectedType !== 'all') params.type = selectedType;
    if (sortBy !== 'newest') params.sort = sortBy;
    if (page > 1) params.page = page.toString();

    setSearchParams(params);
    fetchResources();
  }, [searchTerm, selectedType, sortBy, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchResources();
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;

    setDeleting(true);

    try {
      await resourceService.deleteResource(deleteCandidate.id);
      setDeleteCandidate(null);
      fetchResources();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
    } finally {
      setDeleting(false);
    }
  };

  const typeFilters = [
    { id: 'all', label: 'All Items' },
    { id: 'document', label: 'Documents' },
    { id: 'video', label: 'Videos & YouTube' },
    { id: 'website', label: 'Websites & Courses' },
    { id: 'image', label: 'Images' },
    { id: 'audio', label: 'Audio' },
    { id: 'other', label: 'Other' },
  ];

  const hasActiveFilters =
    Boolean(searchTerm) || selectedType !== 'all';

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setPage(1);
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              color: '#003c52',
              fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            Centralized Learning Library
          </h1>

          <p
            style={{
              margin: '0.45rem 0 0',
              fontSize: '0.9rem',
              color: 'var(--text-muted, #5b6577)',
              lineHeight: 1.5,
            }}
          >
            Search, filter, preview, and manage all your documents and saved
            links.
          </p>
        </div>

        <Link
          to="/add-resource"
          className="btn btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <Plus size={18} />
          <span>Add Resource</span>
        </Link>
      </div>

      {/* Filter and Controls Toolbar */}
      <div
        className="card"
        style={{
          padding: 'clamp(1rem, 3vw, 1.25rem)',
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          {/* Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            style={{
              flex: '1 1 320px',
              minWidth: 0,
              position: 'relative',
            }}
          >
            <Search
              size={18}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted, #5b6577)',
                pointerEvents: 'none',
              }}
            />

            <input
              type="text"
              aria-label="Search learning resources"
              placeholder="Search by title, description, or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{
                paddingLeft: '2.5rem',
                paddingRight: searchTerm ? '2.5rem' : '1rem',
                width: '100%',
              }}
            />

            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                title="Clear search"
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted, #5b6577)',
                  cursor: 'pointer',
                  padding: '5px',
                  borderRadius: '6px',
                }}
              >
                <X size={16} />
              </button>
            )}
          </form>

          {/* Sort & View Mode Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            {/* Sort Selector */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <ArrowUpDown
                size={16}
                aria-hidden="true"
                color="var(--text-muted, #5b6577)"
              />

              <select
                aria-label="Sort resources"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="form-select"
                style={{
                  width: 'auto',
                  minWidth: '145px',
                  padding: '0.5rem 0.85rem',
                  fontSize: '0.875rem',
                }}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div
              role="group"
              aria-label="Resource display mode"
              style={{
                display: 'flex',
                backgroundColor: 'var(--bg-alt, #f7f9fc)',
                borderRadius: 'var(--radius-md, 10px)',
                padding: '3px',
                border: '1px solid var(--border, #dbe5ef)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`btn btn-sm ${viewMode === 'grid' ? 'btn-secondary' : 'btn-ghost'
                  }`}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.4rem 0.6rem',
                  boxShadow:
                    viewMode === 'grid'
                      ? 'var(--shadow-xs, 0 1px 2px rgba(0,0,0,0.08))'
                      : 'none',
                }}
              >
                <Grid size={16} />
              </button>

              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`btn btn-sm ${viewMode === 'list' ? 'btn-secondary' : 'btn-ghost'
                  }`}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                title="List view"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.4rem 0.6rem',
                  boxShadow:
                    viewMode === 'list'
                      ? 'var(--shadow-xs, 0 1px 2px rgba(0,0,0,0.08))'
                      : 'none',
                }}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Type Filter Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            overflowX: 'auto',
            paddingBottom: '2px',
          }}
        >
          <span
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted, #5b6577)',
              fontWeight: 600,
              marginRight: '0.25rem',
              flexShrink: 0,
            }}
          >
            Filter:
          </span>

          {typeFilters.map((filter) => {
            const isSelected = selectedType === filter.id;

            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => {
                  setSelectedType(filter.id);
                  setPage(1);
                }}
                aria-pressed={isSelected}
                className="library-filter-button"
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  borderColor: isSelected ? '#003c52' : '#dbe5ef',
                  backgroundColor: isSelected ? '#003c52' : '#ffffff',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'background-color 0.15s ease, border-color 0.15s ease',
                  flexShrink: 0,
                }}

              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Message */}
      {
        error && (
          <div
            className="alert alert-error"
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle
              size={18}
              style={{ flexShrink: 0, marginTop: '2px' }}
            />
            <span>{error}</span>
          </div>
        )
      }

      {/* Content Rendering */}
      {
        loading ? (
          <div
            role="status"
            aria-live="polite"
            style={{
              textAlign: 'center',
              padding: '4rem 1rem',
              color: 'var(--text-muted, #5b6577)',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 36,
                height: 36,
                border: '3px solid var(--border, #dbe5ef)',
                borderTopColor: 'var(--primary, #003c52)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 1rem',
              }}
            />
            <p style={{ fontSize: '0.9rem', margin: 0 }}>
              Loading materials from library...
            </p>
          </div>
        ) : resources.length === 0 ? (
          <div
            className="card"
            style={{
              padding: 'clamp(2rem, 6vw, 3.5rem) 1.5rem',
              textAlign: 'center',
              backgroundColor: 'var(--surface, #ffffff)',
              border: '2px dashed var(--border, #dbe5ef)',
            }}
          >
            <FolderOpen
              size={48}
              aria-hidden="true"
              color="var(--text-muted, #5b6577)"
              style={{ margin: '0 auto 1rem', opacity: 0.65 }}
            />

            <h3
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                color: 'var(--text, #1d1d1d)',
                margin: '0 0 0.5rem',
              }}
            >
              {hasActiveFilters
                ? 'No Matching Resources'
                : 'Your Library is Empty'}
            </h3>

            <p
              style={{
                fontSize: '0.875rem',
                color: 'var(--text-muted, #5b6577)',
                maxWidth: 460,
                margin: '0 auto 1.5rem',
                lineHeight: 1.6,
              }}
            >
              {hasActiveFilters
                ? 'Try changing your search terms or clearing the active type filter.'
                : 'Upload educational documents or save external links to populate your learning library.'}
            </p>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="btn btn-secondary"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/add-resource"
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                }}
              >
                <Plus size={16} />
                <span>Add First Resource</span>
              </Link>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="resource-grid">
            {resources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                onDelete={(item) => setDeleteCandidate(item)}
              />
            ))}
          </div>
        ) : (
          <div>
            {resources.map((resource) => (
              <ResourceListItem
                key={resource.id}
                resource={resource}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                onDelete={(item) => setDeleteCandidate(item)}
              />
            ))}
          </div>
        )
      }

      {/* Pagination Controls */}
      {
        !loading && pagination.totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '2rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border, #dbe5ef)',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div
              style={{
                fontSize: '0.85rem',
                color: 'var(--text-muted, #5b6577)',
              }}
            >
              Showing page <strong>{page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.total} total
              items)
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="btn btn-secondary btn-sm"
                aria-label="Go to previous page"
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              {Array.from(
                { length: pagination.totalPages },
                (_, index) => index + 1
              )
                .filter(
                  (pageNumber) =>
                    pageNumber === 1 ||
                    pageNumber === pagination.totalPages ||
                    Math.abs(pageNumber - page) <= 1
                )
                .map((pageNumber, index, visiblePages) => (
                  <React.Fragment key={pageNumber}>
                    {index > 0 &&
                      visiblePages[index - 1] !== pageNumber - 1 && (
                        <span
                          aria-hidden="true"
                          style={{
                            color: 'var(--text-muted, #5b6577)',
                            padding: '0 0.15rem',
                          }}
                        >
                          …
                        </span>
                      )}

                    <button
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      className={`btn btn-sm ${page === pageNumber
                        ? 'btn-primary'
                        : 'btn-secondary'
                        }`}
                      aria-label={`Go to page ${pageNumber}`}
                      aria-current={
                        page === pageNumber ? 'page' : undefined
                      }
                      style={{ minWidth: '34px' }}
                    >
                      {pageNumber}
                    </button>
                  </React.Fragment>
                ))}

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1)
                  )
                }
                disabled={page >= pagination.totalPages}
                className="btn btn-secondary btn-sm"
                aria-label="Go to next page"
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )
      }

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteCandidate)}
        onClose={() => {
          if (!deleting) setDeleteCandidate(null);
        }}
        title="Delete Resource"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteCandidate(null)}
              className="btn btn-secondary"
              disabled={deleting}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={confirmDelete}
              className="btn btn-danger"
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete Resource'}
            </button>
          </>
        }
      >
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text, #1d1d1d)',
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Are you sure you want to delete{' '}
          <strong>"{deleteCandidate?.title}"</strong>?
        </p>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted, #5b6577)',
            marginTop: '0.65rem',
            lineHeight: 1.6,
          }}
        >
          This will permanently remove the record and any associated files
          and personal notes.
        </p>
      </Modal>
    </div >
  );
}