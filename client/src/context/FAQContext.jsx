import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import faqService from '../services/faqService';

const FAQContext = createContext(null);

const STORAGE_KEY = 'knowledgehub_developer_faq_data_v1';

export function FAQProvider({ children }) {
  const { user } = useAuth();

  const [problems, setProblems] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // fallback to empty array
    }
    return [];
  });

  const refreshProblems = async () => {
    try {
      const response = await faqService.getProblems({ page: 1, limit: 100 });
      const rows = response?.data?.problems;
      if (Array.isArray(rows)) {
        const mapped = rows.map((p) => ({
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
          solutions: (p.solutions || []).map((s) => ({
            ...s,
            problemId: s.problem_id || p.id,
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
        setProblems(mapped);
      }
    } catch (err) {
      console.error('Failed to sync problems in FAQContext:', err);
    }
  };

  useEffect(() => {
    if (user) {
      refreshProblems();
    }
  }, [user]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(problems));
    } catch {
      // ignore storage errors
    }
  }, [problems]);

  // Current employee information fallback
  const currentEmployee = {
    id: user?.id || 'emp-current',
    name: user?.name || 'Current Employee',
    email: user?.email || 'employee@knowledgehub.internal',
    role: user?.role || 'Developer',
  };

  /**
   * Helper to generate human-readable next version string
   * e.g., 1.1 -> 1.2 -> 1.3
   */
  const getNextVersion = (currentVer = '1.0') => {
    const parts = currentVer.split('.');
    const major = parts[0] || '1';
    const minor = parseInt(parts[1] || '0', 10) + 1;
    return `${major}.${minor}`;
  };

  /**
   * Duplicate detection logic (client-side simulation)
   */
  const checkDuplicates = (title = '', errorMessage = '') => {
    const normTitle = title.trim().toLowerCase();
    const normError = errorMessage.trim().toLowerCase();

    if (!normTitle && !normError) {
      return { exactMatch: null, similarMatches: [] };
    }

    let exactMatch = null;
    const similarMatches = [];

    for (const prob of problems) {
      const probTitle = (prob.title || '').trim().toLowerCase();
      const probError = (prob.errorMessage || '').trim().toLowerCase();

      // Check Exact Match
      const isExactTitle = normTitle && probTitle === normTitle;
      const isExactError = normError && probError && probError === normError;

      if (isExactTitle || isExactError) {
        exactMatch = prob;
        continue;
      }

      // Check Potentially Similar Match
      // 1. Title substring match or high keyword overlap
      let isSimilar = false;
      if (normTitle && probTitle) {
        if (normTitle.includes(probTitle) || probTitle.includes(normTitle)) {
          isSimilar = true;
        } else {
          const titleWords = normTitle.split(/\s+/).filter((w) => w.length > 3);
          const probWords = probTitle.split(/\s+/).filter((w) => w.length > 3);
          const common = titleWords.filter((w) => probWords.includes(w));
          if (titleWords.length > 0 && common.length >= 2) {
            isSimilar = true;
          }
        }
      }

      // 2. Error message similarity
      if (!isSimilar && normError && probError) {
        const errorFirstLine = normError.split('\n')[0].slice(0, 50);
        const probFirstLine = probError.split('\n')[0].slice(0, 50);
        if (errorFirstLine && probFirstLine && (errorFirstLine.includes(probFirstLine) || probFirstLine.includes(errorFirstLine))) {
          isSimilar = true;
        }
      }

      if (isSimilar) {
        similarMatches.push(prob);
      }
    }

    return { exactMatch, similarMatches };
  };

  /**
   * Add a new Problem
   */
  const addProblem = ({
    title,
    technology,
    projectName,
    moduleName = '',
    errorMessage = '',
    description,
    stepsToReproduce = '',
    rootCause = '',
    solutionTitle = '',
    solutionDescription = '',
    solutionInstructions = '',
    codeSnippet = '',
    attachments = [],
    hasSolution = true,
  }) => {
    const newProblemId = `prob-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const initialSolutions = [];

    if (hasSolution && (solutionInstructions.trim() || solutionTitle.trim() || solutionDescription.trim())) {
      const newSolId = `sol-${Date.now()}`;
      initialSolutions.push({
        id: newSolId,
        problemId: newProblemId,
        title: solutionTitle.trim() || 'Primary Recommended Solution',
        description: solutionDescription.trim(),
        instructions: solutionInstructions.trim(),
        codeSnippet: codeSnippet.trim(),
        attachments: attachments || [],
        contributor: currentEmployee,
        createdAt: nowIso,
        status: 'Verified Solution',
        currentVersion: '1.1',
        versionHistory: [
          {
            version: '1.1',
            contributor: currentEmployee.name,
            updatedAt: nowIso,
            changeDescription: 'Initial verified solution provided by author',
            status: 'Approved',
            snapshot: {
              title: solutionTitle.trim() || 'Primary Recommended Solution',
              description: solutionDescription.trim(),
              instructions: solutionInstructions.trim(),
              codeSnippet: codeSnippet.trim(),
            },
          },
        ],
        pendingUpdates: [],
        helpfulCount: 0,
        notHelpfulCount: 0,
        userVotes: {},
      });
    }

    const newProblem = {
      id: newProblemId,
      title: title.trim(),
      technology: technology.trim(),
      projectName: projectName.trim(),
      moduleName: moduleName.trim(),
      errorMessage: errorMessage.trim(),
      description: description.trim(),
      stepsToReproduce: stepsToReproduce.trim(),
      rootCause: rootCause.trim(),
      contributor: currentEmployee,
      createdAt: nowIso,
      status: 'Published', // Auto-publish for immediate demonstration, or 'Pending Review'
      currentVersion: '1.1',
      versionHistory: [
        {
          version: '1.1',
          contributor: currentEmployee.name,
          updatedAt: nowIso,
          changeDescription: 'Original technical problem documented',
          status: 'Approved',
          snapshot: {
            title: title.trim(),
            description: description.trim(),
            errorMessage: errorMessage.trim(),
            stepsToReproduce: stepsToReproduce.trim(),
            rootCause: rootCause.trim(),
            technology: technology.trim(),
            projectName: projectName.trim(),
            moduleName: moduleName.trim(),
          },
        },
      ],
      pendingUpdates: [],
      solutions: initialSolutions,
      comments: [],
    };

    setProblems((prev) => [newProblem, ...prev]);
    return newProblem;
  };

  /**
   * Add an alternative solution to an existing problem
   */
  const addAlternativeSolution = (problemId, {
    title,
    instructions,
    codeSnippet = '',
    attachments = [],
  }) => {
    const nowIso = new Date().toISOString();
    const newSolId = `sol-${Date.now()}`;

    const newSolution = {
      id: newSolId,
      problemId,
      title: title.trim() || 'Alternative Solution',
      instructions: instructions.trim(),
      codeSnippet: codeSnippet.trim(),
      attachments: attachments || [],
      contributor: currentEmployee,
      createdAt: nowIso,
      status: 'Verified Solution',
      currentVersion: '1.1',
      versionHistory: [
        {
          version: '1.1',
          contributor: currentEmployee.name,
          updatedAt: nowIso,
          changeDescription: 'Alternative solution contributed',
          status: 'Approved',
          snapshot: {
            title: title.trim() || 'Alternative Solution',
            instructions: instructions.trim(),
            codeSnippet: codeSnippet.trim(),
          },
        },
      ],
      pendingUpdates: [],
      helpfulCount: 0,
      notHelpfulCount: 0,
      userVotes: {},
    };

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          solutions: [...(prob.solutions || []), newSolution],
        };
      })
    );

    return newSolution;
  };

  /**
   * Suggest an update to an existing problem (Requires review)
   */
  const suggestProblemUpdate = (problemId, updateData, changeDescription) => {
    const nowIso = new Date().toISOString();
    const updateId = `upd-prob-${Date.now()}`;

    const pendingItem = {
      id: updateId,
      problemId,
      type: 'problem_update',
      contributor: currentEmployee,
      createdAt: nowIso,
      changeDescription: changeDescription || 'Proposed problem clarification and fix details',
      status: 'Update Pending Review',
      proposedData: updateData,
    };

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          pendingUpdates: [...(prob.pendingUpdates || []), pendingItem],
        };
      })
    );

    return pendingItem;
  };

  /**
   * Suggest an update to an existing solution (Requires review)
   */
  const suggestSolutionUpdate = (problemId, solutionId, updateData, changeDescription) => {
    const nowIso = new Date().toISOString();
    const updateId = `upd-sol-${Date.now()}`;

    const pendingItem = {
      id: updateId,
      problemId,
      solutionId,
      type: 'solution_update',
      contributor: currentEmployee,
      createdAt: nowIso,
      changeDescription: changeDescription || 'Updated solution steps and code',
      status: 'Update Pending Review',
      proposedData: updateData,
    };

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          solutions: (prob.solutions || []).map((sol) => {
            if (sol.id !== solutionId) return sol;
            return {
              ...sol,
              pendingUpdates: [...(sol.pendingUpdates || []), pendingItem],
            };
          }),
        };
      })
    );

    return pendingItem;
  };

  /**
   * Approve a pending problem or solution update
   */
  const approveReview = (itemType, itemId, updateId) => {
    const nowIso = new Date().toISOString();

    setProblems((prev) =>
      prev.map((prob) => {
        // 1. Approve Problem Update
        if (itemType === 'problem_update' && prob.id === itemId) {
          const update = (prob.pendingUpdates || []).find((u) => u.id === updateId);
          if (!update) return prob;

          const nextVer = getNextVersion(prob.currentVersion);
          const previousSnapshot = {
            title: prob.title,
            description: prob.description,
            errorMessage: prob.errorMessage,
            stepsToReproduce: prob.stepsToReproduce,
            rootCause: prob.rootCause,
            technology: prob.technology,
            projectName: prob.projectName,
            moduleName: prob.moduleName,
          };

          const newVersionRecord = {
            version: nextVer,
            contributor: update.contributor.name,
            updatedAt: nowIso,
            changeDescription: update.changeDescription,
            status: 'Approved',
            snapshot: { ...previousSnapshot, ...update.proposedData },
            previousSnapshot,
          };

          return {
            ...prob,
            ...update.proposedData,
            currentVersion: nextVer,
            status: 'Published',
            versionHistory: [newVersionRecord, ...prob.versionHistory],
            pendingUpdates: (prob.pendingUpdates || []).filter((u) => u.id !== updateId),
          };
        }

        // 2. Approve Solution Update
        if (itemType === 'solution_update') {
          let updatedSolutions = (prob.solutions || []).map((sol) => {
            if (sol.id !== itemId) return sol;
            const update = (sol.pendingUpdates || []).find((u) => u.id === updateId);
            if (!update) return sol;

            const nextVer = getNextVersion(sol.currentVersion);
            const prevSnapshot = {
              title: sol.title,
              instructions: sol.instructions,
              codeSnippet: sol.codeSnippet,
            };

            const newVersionRecord = {
              version: nextVer,
              contributor: update.contributor.name,
              updatedAt: nowIso,
              changeDescription: update.changeDescription,
              status: 'Approved',
              snapshot: { ...prevSnapshot, ...update.proposedData },
              previousSnapshot: prevSnapshot,
            };

            return {
              ...sol,
              ...update.proposedData,
              currentVersion: nextVer,
              status: 'Verified Solution',
              versionHistory: [newVersionRecord, ...sol.versionHistory],
              pendingUpdates: (sol.pendingUpdates || []).filter((u) => u.id !== updateId),
            };
          });

          return {
            ...prob,
            solutions: updatedSolutions,
          };
        }

        // 3. Approve New Problem Submission
        if (itemType === 'new_problem' && prob.id === itemId) {
          return {
            ...prob,
            status: 'Published',
          };
        }

        // 4. Approve New Solution Submission
        if (itemType === 'new_solution') {
          return {
            ...prob,
            solutions: (prob.solutions || []).map((sol) =>
              sol.id === itemId ? { ...sol, status: 'Verified Solution' } : sol
            ),
          };
        }

        return prob;
      })
    );
  };

  /**
   * Reject a pending update or submission
   */
  const rejectReview = (itemType, itemId, updateId, rejectionReason = '') => {
    setProblems((prev) =>
      prev.map((prob) => {
        if (itemType === 'problem_update' && prob.id === itemId) {
          return {
            ...prob,
            pendingUpdates: (prob.pendingUpdates || []).map((u) =>
              u.id === updateId
                ? { ...u, status: 'Rejected', rejectionReason, resolvedAt: new Date().toISOString() }
                : u
            ),
          };
        }

        if (itemType === 'solution_update') {
          return {
            ...prob,
            solutions: (prob.solutions || []).map((sol) => {
              if (sol.id !== itemId) return sol;
              return {
                ...sol,
                pendingUpdates: (sol.pendingUpdates || []).map((u) =>
                  u.id === updateId
                    ? { ...u, status: 'Rejected', rejectionReason, resolvedAt: new Date().toISOString() }
                    : u
                ),
              };
            }),
          };
        }

        if (itemType === 'new_problem' && prob.id === itemId) {
          return {
            ...prob,
            status: 'Rejected',
            rejectionReason,
          };
        }

        if (itemType === 'new_solution') {
          return {
            ...prob,
            solutions: (prob.solutions || []).map((sol) =>
              sol.id === itemId ? { ...sol, status: 'Rejected', rejectionReason } : sol
            ),
          };
        }

        return prob;
      })
    );
  };

  /**
   * Feedback voting (Helpful / Not Helpful) with single-vote enforcement
   */
  const voteHelpful = (problemId, solutionId, voteType) => {
    const userId = currentEmployee.id;

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          solutions: (prob.solutions || []).map((sol) => {
            if (sol.id !== solutionId) return sol;

            const existingVote = sol.userVotes?.[userId];
            if (existingVote === voteType) {
              // Clicking same vote removes it
              const nextVotes = { ...sol.userVotes };
              delete nextVotes[userId];
              return {
                ...sol,
                helpfulCount: voteType === 'helpful' ? Math.max(0, sol.helpfulCount - 1) : sol.helpfulCount,
                notHelpfulCount: voteType === 'notHelpful' ? Math.max(0, sol.notHelpfulCount - 1) : sol.notHelpfulCount,
                userVotes: nextVotes,
              };
            }

            // Calculate score transition
            let nextHelpful = sol.helpfulCount;
            let nextNotHelpful = sol.notHelpfulCount;

            if (existingVote === 'helpful') nextHelpful = Math.max(0, nextHelpful - 1);
            if (existingVote === 'notHelpful') nextNotHelpful = Math.max(0, nextNotHelpful - 1);

            if (voteType === 'helpful') nextHelpful += 1;
            if (voteType === 'notHelpful') nextNotHelpful += 1;

            return {
              ...sol,
              helpfulCount: nextHelpful,
              notHelpfulCount: nextNotHelpful,
              userVotes: {
                ...(sol.userVotes || {}),
                [userId]: voteType,
              },
            };
          }),
        };
      })
    );
  };

  /**
   * Comments and Replies
   */
  const addComment = (problemId, content) => {
    if (!content.trim()) return;
    const nowIso = new Date().toISOString();
    const commentId = `comm-${Date.now()}`;

    const newComment = {
      id: commentId,
      author: currentEmployee.name,
      authorEmail: currentEmployee.email,
      content: content.trim(),
      createdAt: nowIso,
      replies: [],
    };

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          comments: [...(prob.comments || []), newComment],
        };
      })
    );
  };

  const addReply = (problemId, commentId, content) => {
    if (!content.trim()) return;
    const nowIso = new Date().toISOString();
    const replyId = `rep-${Date.now()}`;

    const newReply = {
      id: replyId,
      author: currentEmployee.name,
      content: content.trim(),
      createdAt: nowIso,
    };

    setProblems((prev) =>
      prev.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          comments: (prob.comments || []).map((comm) => {
            if (comm.id !== commentId) return comm;
            return {
              ...comm,
              replies: [...(comm.replies || []), newReply],
            };
          }),
        };
      })
    );
  };

  /**
   * Reset / clear session data (testing utility)
   */
  const clearSessionData = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setProblems([]);
  };

  return (
    <FAQContext.Provider
      value={{
        problems,
        currentEmployee,
        refreshProblems,
        addProblem,
        addAlternativeSolution,
        suggestProblemUpdate,
        suggestSolutionUpdate,
        approveReview,
        rejectReview,
        voteHelpful,
        addComment,
        addReply,
        checkDuplicates,
        clearSessionData,
      }}
    >
      {children}
    </FAQContext.Provider>
  );
}

export function useFAQ() {
  const context = useContext(FAQContext);
  if (!context) {
    throw new Error('useFAQ must be used within an FAQProvider');
  }
  return context;
}

