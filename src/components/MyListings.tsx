import React, { useState } from 'react';
import { ProjectItem, AppUser, isProjectFeatured, getFeaturedRemainingDays } from '../types';
import { PlusCircle, Edit, Trash2, ExternalLink, Cpu, CheckCircle2, GraduationCap, Sparkles } from 'lucide-react';

interface MyListingsProps {
  user: AppUser | null;
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  onEditProject: (project: ProjectItem) => void;
  onDeleteProject: (projectId: string) => Promise<void> | void;
  onToggleStatus: (project: ProjectItem) => void;
  onPromoteProject: (project: ProjectItem) => void;
  onPostNew: () => void;
  onPromptLogin: () => void;
}

export const MyListings: React.FC<MyListingsProps> = ({
  user,
  projects,
  onSelectProject,
  onEditProject,
  onDeleteProject,
  onToggleStatus,
  onPromoteProject,
  onPostNew,
  onPromptLogin,
}) => {
  const [projectToDelete, setProjectToDelete] = useState<ProjectItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
          <Cpu className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          Sign In to View Your Listings
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
          Sign in with your Google account to manage your posted Digital Logic Design projects, update prices in PKR, or mark them as sold.
        </p>
        <button
          id="btn-login-my-listings"
          onClick={onPromptLogin}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl shadow-sm transition-colors"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  // Filter projects owned by the logged-in user
  const userProjects = projects.filter((p) => p.sellerId === user.uid);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 box-border">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b"
        style={{ borderColor: 'var(--app-card-border)' }}
      >
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--app-text-primary)' }}>
            My Project Listings
          </h1>
          <p className="text-sm" style={{ color: 'var(--app-text-muted)' }}>
            Manage your posted DLD projects, edit prices in PKR, and track active vs sold status.
          </p>
        </div>

        <button
          id="btn-post-new-from-my-listings"
          onClick={onPostNew}
          className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl shadow-sm transition-colors self-start sm:self-auto cursor-pointer"
          style={{
            backgroundColor: 'var(--app-accent)',
            color: 'var(--app-accent-text)',
          }}
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post New Project</span>
        </button>
      </div>

      {/* Empty State */}
      {userProjects.length === 0 ? (
        <div
          className="rounded-2xl border p-12 text-center max-w-lg mx-auto"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{
              backgroundColor: 'var(--app-chip-bg)',
              color: 'var(--app-accent)',
            }}
          >
            <Cpu className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--app-text-primary)' }}>
            No projects listed yet
          </h3>
          <p className="text-sm mb-6" style={{ color: 'var(--app-text-muted)' }}>
            You haven't posted any Digital Logic Design projects yet. Turn your completed lab hardware into cash by listing it for other students!
          </p>
          <button
            id="btn-empty-post-project"
            onClick={onPostNew}
            className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--app-accent)',
              color: 'var(--app-accent-text)',
            }}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post your first DLD project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full max-w-full box-border">
          {userProjects.map((project) => {
            const isSold = project.status === 'sold';
            const isFeatured = isProjectFeatured(project);
            const remainingDays = getFeaturedRemainingDays(project);
            const displayImage =
              (project.images && project.images.length > 0)
                ? project.images[0]
                : (project.imageURLs && project.imageURLs.length > 0)
                ? project.imageURLs[0]
                : 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';

            return (
              <div
                key={project.id}
                id={`my-listing-${project.id}`}
                className="rounded-xl border overflow-hidden flex flex-col justify-between shadow-xs transition-all"
                style={{
                  backgroundColor: 'var(--app-card-bg)',
                  borderColor: isFeatured ? 'rgba(245, 158, 11, 0.45)' : 'var(--app-card-border)',
                  boxShadow: isFeatured ? '0 4px 18px -4px rgba(245, 158, 11, 0.15)' : undefined,
                }}
              >
                <div>
                  {/* Image & Status Badge */}
                  <div className="relative aspect-video w-full bg-slate-100 overflow-hidden" style={{ backgroundColor: 'var(--app-chip-bg)' }}>
                    <img
                      src={displayImage}
                      alt={project.title}
                      className={`w-full h-full object-cover ${
                        isSold ? 'grayscale opacity-75' : ''
                      }`}
                    />
                    {isFeatured && (
                      <div className="absolute top-3 left-3 flex items-center gap-1 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-[0_0_12px_rgba(245,158,11,0.6)] z-10">
                        <Sparkles className="w-3 h-3 fill-slate-950" />
                        <span>Featured ({remainingDays}d)</span>
                      </div>
                    )}
                    <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                      {isSold ? (
                        <span className="bg-slate-900/90 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                          Sold
                        </span>
                      ) : (
                        <span
                          className="text-xs font-semibold px-2.5 py-1 rounded-md"
                          style={{
                            backgroundColor: 'var(--app-accent)',
                            color: 'var(--app-accent-text)',
                          }}
                        >
                          Active
                        </span>
                      )}
                      {project.isNegotiable && (
                        <span className="bg-emerald-800/90 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-xs font-semibold">
                          Negotiable
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h3
                        onClick={() => onSelectProject(project)}
                        className="font-semibold text-base line-clamp-1 hover:opacity-80 cursor-pointer transition-colors"
                        style={{ color: 'var(--app-text-primary)' }}
                      >
                        {project.title}
                      </h3>
                      <span
                        className="font-bold text-base shrink-0"
                        style={{ color: 'var(--app-accent)' }}
                      >
                        Rs. {Number(project.price || 0).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs line-clamp-2 mb-3" style={{ color: 'var(--app-text-muted)' }}>
                      {project.description}
                    </p>

                    {/* University Tag */}
                    <div className="flex items-center gap-1.5 text-xs mb-2.5 font-medium" style={{ color: 'var(--app-text-secondary)' }}>
                      <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">{project.university || 'UET Lahore'}</span>
                    </div>

                    {/* Components tags */}
                    <div className="flex flex-wrap gap-1 mb-2">
                      {project.components.slice(0, 3).map((comp, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2 py-0.5 rounded font-mono border"
                          style={{
                            backgroundColor: 'var(--app-chip-bg)',
                            borderColor: 'var(--app-card-border)',
                            color: 'var(--app-chip-text)',
                          }}
                        >
                          {comp}
                        </span>
                      ))}
                      {project.components.length > 3 && (
                        <span
                          className="text-[11px] px-1 py-0.5 rounded border"
                          style={{
                            backgroundColor: 'var(--app-chip-bg)',
                            borderColor: 'var(--app-card-border)',
                            color: 'var(--app-text-muted)',
                          }}
                        >
                          +{project.components.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Listing Actions */}
                <div
                  className="p-4 pt-3 border-t flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--app-bg)',
                    borderColor: 'var(--app-card-border)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-toggle-sold-${project.id}`}
                      onClick={() => onToggleStatus(project)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer shadow-2xs hover:opacity-85 active:scale-95"
                      style={
                        isSold
                          ? {
                              backgroundColor: 'rgba(16, 185, 129, 0.12)',
                              borderColor: 'rgba(16, 185, 129, 0.4)',
                              color: '#10b981',
                            }
                          : {
                              backgroundColor: 'var(--app-card-bg)',
                              borderColor: 'var(--app-card-border)',
                              color: 'var(--app-text-primary)',
                            }
                      }
                    >
                      {isSold ? 'Mark Active' : 'Mark as Sold'}
                    </button>

                    <button
                      id={`btn-promote-${project.id}`}
                      onClick={() => onPromoteProject(project)}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer shadow-2xs hover:shadow-xs flex items-center gap-1.5"
                      style={{
                        backgroundColor: isFeatured ? 'rgba(245, 158, 11, 0.12)' : 'var(--app-card-bg)',
                        borderColor: isFeatured ? 'rgba(245, 158, 11, 0.45)' : 'var(--app-card-border)',
                        color: isFeatured ? '#d97706' : 'var(--app-text-primary)',
                      }}
                      title={isFeatured ? `Featured for ${remainingDays} more days. Click to extend.` : 'Promote listing on top carousel'}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isFeatured ? 'Promoted' : 'Feature'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      id={`btn-view-${project.id}`}
                      onClick={() => onSelectProject(project)}
                      title="View Details"
                      className="p-1.5 rounded-lg transition-colors hover:bg-slate-500/10 cursor-pointer"
                      style={{ color: 'var(--app-text-muted)' }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>

                    <button
                      id={`btn-edit-${project.id}`}
                      onClick={() => onEditProject(project)}
                      title="Edit Project"
                      className="p-1.5 rounded-lg transition-colors hover:bg-slate-500/10 cursor-pointer"
                      style={{ color: 'var(--app-text-muted)' }}
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      id={`btn-delete-${project.id}`}
                      onClick={() => setProjectToDelete(project)}
                      title="Delete Project"
                      className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Delete Confirmation Modal (Guaranteed to work in iframe) */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="max-w-md w-full rounded-2xl p-6 shadow-2xl border flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-primary)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0 border border-red-500/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--app-text-primary)' }}>
                  Delete Project Listing?
                </h3>
                <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                  Permanent removal from marketplace
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
              Are you sure you want to delete <span className="font-semibold">"{projectToDelete.title}"</span>? This will permanently remove your listing from LogicTrade.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                id="btn-cancel-delete-project"
                onClick={() => setProjectToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                style={{
                  backgroundColor: 'var(--app-bg)',
                  borderColor: 'var(--app-card-border)',
                  color: 'var(--app-text-primary)',
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                id="btn-confirm-delete-project"
                disabled={isDeleting}
                onClick={async () => {
                  try {
                    setIsDeleting(true);
                    await onDeleteProject(projectToDelete.id);
                    setProjectToDelete(null);
                  } catch (e) {
                    console.error('Error during deletion:', e);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Listing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
