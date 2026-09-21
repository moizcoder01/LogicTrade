/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  fbSignOut,
  onAuthStateChanged,
  db,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  sanitizeFirestorePayload,
  OperationType,
  handleFirestoreError,
} from './firebase';
import { AppUser, ProjectItem, isProjectFeatured } from './types';
import { clearAdminSession } from './utils/adminAuth';
import { SAMPLE_PROJECTS } from './sampleData';
import { Navbar } from './components/Navbar';
import { ProjectCard } from './components/ProjectCard';
import { ProjectDetail } from './components/ProjectDetail';
import { PostProjectModal } from './components/PostProjectModal';
import { MyListings } from './components/MyListings';
import { AdminDashboard } from './components/AdminDashboard';
import { PromoteProjectModal } from './components/PromoteProjectModal';
import {
  Search,
  Cpu,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  X,
  Sparkles,
  Loader2,
  ShieldCheck,
  Lock
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [isProjectsLoading, setIsProjectsLoading] = useState(true);

  const [activeView, setActiveView] = useState<'home' | 'post' | 'my-listings' | 'detail' | 'admin'>('home');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [promotingProject, setPromotingProject] = useState<ProjectItem | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Clear any active admin session on startup to ensure password entry is always required
  useEffect(() => {
    clearAdminSession();
  }, []);

  // 1. Google Auth state observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const appUser: AppUser = {
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || 'DLD Student',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
        };
        setUser(appUser);

        // Sync to Firestore 'users' collection
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          await setDoc(
            userRef,
            {
              ...appUser,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (e) {
          console.error('Error saving user profile to Firestore:', e);
        }
      } else {
        setUser(null);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-time Projects listener
  useEffect(() => {
    const projectsCol = collection(db, 'projects');
    const q = query(projectsCol, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: ProjectItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          let createdAtMs = Date.now();
          if (typeof data.createdAt === 'number') {
            createdAtMs = data.createdAt;
          } else if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            createdAtMs = data.createdAt.toMillis();
          } else if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            createdAtMs = data.createdAt.toDate().getTime();
          } else if (data.createdAt && typeof data.createdAt.seconds === 'number') {
            createdAtMs = data.createdAt.seconds * 1000;
          }

          const rawImages = Array.isArray(data.images) && data.images.length > 0
            ? data.images
            : (Array.isArray(data.imageURLs) ? data.imageURLs : []);

          items.push({
            id: docSnap.id,
            sellerId: data.sellerId || '',
            sellerName: data.sellerName || 'Anonymous Student',
            sellerPhotoURL: data.sellerPhotoURL || '',
            sellerContact: data.sellerContact || data.whatsappNumber || data.sellerWhatsapp || '',
            whatsappNumber: data.whatsappNumber || data.sellerWhatsapp || data.sellerContact || '',
            sellerWhatsapp: data.sellerWhatsapp || data.whatsappNumber || data.sellerContact || '',
            sellerEmail: data.sellerEmail || '',
            title: data.title || '',
            description: data.description || '',
            price: Number(data.price) || 0,
            components: Array.isArray(data.components) ? data.components : [],
            images: rawImages,
            imageURLs: rawImages,
            status: data.status === 'sold' ? 'sold' : 'active',
            isNegotiable: data.isNegotiable ?? true,
            createdAt: createdAtMs,
            isFeatured: Boolean(data.isFeatured),
            featuredUntil: data.featuredUntil || null,
          });
        });
        setProjects(items);
        setIsProjectsLoading(false);

        // If currently viewing a project, keep it synced
        if (selectedProject) {
          const updated = items.find((p) => p.id === selectedProject.id);
          if (updated) {
            setSelectedProject(updated);
          }
        }
      },
      (err: any) => {
        setIsProjectsLoading(false);
        if (err.code === 'permission-denied') {
          handleFirestoreError(err, OperationType.LIST, 'projects');
        } else {
          // Graceful handling for transient network / offline states
          console.warn('Firestore connection notification (operating with local cache):', err.message);
        }
      }
    );

    return () => unsubscribe();
  }, [selectedProject?.id]);

  // Auth actions
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully with Google!');
    } catch (err: any) {
      console.error('Google Sign-In error:', err);
      let message = 'Failed to sign in with Google.';
      if (err.code === 'auth/popup-blocked') {
        message = 'The login popup was blocked by your browser. Please allow popups for this site.';
      } else if (err.code === 'auth/cancelled-popup-request' || err.code === 'auth/popup-closed-by-user') {
        message = 'Sign-in was cancelled.';
      } else if (err.message) {
        message = err.message;
      }
      setAuthError(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await fbSignOut(auth);
      showToast('Signed out of DLD Marketplace');
      if (activeView === 'my-listings') {
        setActiveView('home');
      }
    } catch (err: any) {
      console.error('Sign out error:', err);
    }
  };

  // Seed sample projects if marketplace is empty
  const handleSeedSampleProjects = async () => {
    if (!user) {
      // If unauthenticated, prompt Google sign in first
      showToast('Please sign in with Google first to load sample projects into Firestore.', 'error');
      handleGoogleSignIn();
      return;
    }

    try {
      setIsSeeding(true);
      for (const sample of SAMPLE_PROJECTS) {
        const imageURLsArray = sample.images && sample.images.length > 0 ? sample.images : [];
        const samplePayload = sanitizeFirestorePayload({
          ...sample,
          sellerId: auth.currentUser?.uid || user?.uid || '',
          sellerName: sample.sellerName || auth.currentUser?.displayName || user?.name || 'Publisher',
          sellerPhotoURL: auth.currentUser?.photoURL || user?.photoURL || '',
          sellerEmail: sample.sellerEmail || '',
          sellerWhatsapp: sample.whatsappNumber || sample.sellerContact || '',
          whatsappNumber: sample.whatsappNumber || sample.sellerContact || '',
          sellerContact: sample.sellerContact || sample.whatsappNumber || '',
          imageURLs: imageURLsArray,
          images: imageURLsArray,
          status: 'active',
          createdAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'projects'), samplePayload);
      }
      showToast('Sample DLD projects in PKR loaded into marketplace!');
    } catch (err: any) {
      console.error('Error loading sample projects:', err);
      showToast('Failed to load sample projects: ' + err.message, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  // Project submissions (create / update)
  const handleSaveProject = async (
    projectData: Omit<ProjectItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    try {
      if (existingId) {
        // Update existing
        const projectRef = doc(db, 'projects', existingId);
        const imageURLsArray = Array.isArray(projectData.imageURLs) && projectData.imageURLs.length > 0
          ? projectData.imageURLs
          : (Array.isArray(projectData.images) && projectData.images.length > 0 ? projectData.images : []);

        const updatePayload = sanitizeFirestorePayload({
          ...projectData,
          sellerName: (projectData.sellerName && projectData.sellerName.trim()) ? projectData.sellerName.trim() : 'Publisher',
          sellerEmail: (projectData.sellerEmail && projectData.sellerEmail.trim()) ? projectData.sellerEmail.trim() : '',
          sellerWhatsapp: projectData.sellerWhatsapp || projectData.whatsappNumber || projectData.sellerContact || '',
          whatsappNumber: projectData.whatsappNumber || projectData.sellerWhatsapp || projectData.sellerContact || '',
          sellerContact: projectData.sellerContact || projectData.sellerWhatsapp || projectData.whatsappNumber || '',
          images: imageURLsArray,
          imageURLs: imageURLsArray,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(projectRef, updatePayload);
        showToast('Project updated successfully!');
        if (selectedProject?.id === existingId) {
          setSelectedProject((prev) => (prev ? { ...prev, ...projectData, images: imageURLsArray, imageURLs: imageURLsArray } : null));
        }
      } else {
        // Create new
        const activeSellerId = auth.currentUser?.uid || user?.uid || projectData.sellerId || '';
        const activeSellerName = projectData.sellerName?.trim() || auth.currentUser?.displayName || user?.name || 'Publisher';
        const activeSellerEmail = (projectData.sellerEmail && projectData.sellerEmail.trim()) ? projectData.sellerEmail.trim() : '';
        const activeSellerWhatsapp = projectData.sellerWhatsapp || projectData.whatsappNumber || projectData.sellerContact || '';
        const imageURLsArray = Array.isArray(projectData.imageURLs) && projectData.imageURLs.length > 0
          ? projectData.imageURLs
          : (Array.isArray(projectData.images) && projectData.images.length > 0 ? projectData.images : []);

        const rawPayload = {
          ...projectData,
          sellerId: activeSellerId,
          sellerName: activeSellerName,
          sellerPhotoURL: auth.currentUser?.photoURL || user?.photoURL || projectData.sellerPhotoURL || '',
          sellerEmail: activeSellerEmail,
          sellerWhatsapp: activeSellerWhatsapp,
          whatsappNumber: activeSellerWhatsapp,
          sellerContact: activeSellerWhatsapp,
          title: projectData.title || '',
          description: projectData.description || '',
          price: Number(projectData.price) || 0,
          isNegotiable: Boolean(projectData.isNegotiable),
          components: Array.isArray(projectData.components) ? projectData.components : [],
          images: imageURLsArray,
          imageURLs: imageURLsArray,
          status: projectData.status || 'active',
          createdAt: serverTimestamp(),
        };

        const cleanedPayload = sanitizeFirestorePayload(rawPayload);
        const docRef = await addDoc(collection(db, 'projects'), cleanedPayload);

        showToast('Your DLD project has been listed successfully in PKR!');

        // Automatically close the post modal and clear editing project
        setIsPostModalOpen(false);
        setEditingProject(null);

        // Navigate to the newly posted project
        setSelectedProject({
          ...rawPayload,
          id: docRef.id,
          createdAt: Date.now(),
        });
        setActiveView('detail');
      }
    } catch (err: any) {
      if (err.code === 'permission-denied') {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          `projects${existingId ? `/${existingId}` : ''}`
        );
      }
      console.error('Error saving project:', err);
      showToast('Error saving project: ' + err.message, 'error');
      throw err;
    }
  };

  // Delete project
  const handleDeleteProject = async (projectId: string) => {
    try {
      // Optimistically update local project list immediately
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
        setActiveView('home');
      }

      await deleteDoc(doc(db, 'projects', projectId));
      showToast('Listing removed from marketplace');
    } catch (err: any) {
      if (err.code === 'permission-denied') {
        handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
      }
      console.error('Error deleting project:', err);
      showToast('Failed to delete project: ' + (err.message || 'Permission denied'), 'error');
      throw err;
    }
  };

  // Toggle sold status
  const handleToggleSoldStatus = async (project: ProjectItem) => {
    try {
      const newStatus = project.status === 'sold' ? 'active' : 'sold';
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, { status: newStatus });
      showToast(newStatus === 'sold' ? 'Marked project as Sold' : 'Reactivated listing');
    } catch (err: any) {
      if (err.code === 'permission-denied') {
        handleFirestoreError(err, OperationType.UPDATE, `projects/${project.id}`);
      }
      console.error('Error toggling status:', err);
      showToast('Failed to update status', 'error');
    }
  };

  // Navigation handlers
  const handleNavigate = (view: 'home' | 'post' | 'my-listings' | 'admin') => {
    if (view === 'post') {
      if (!user) {
        setAuthError('Please sign in with Google to post a project.');
        handleGoogleSignIn();
        return;
      }
      setEditingProject(null);
      setIsPostModalOpen(true);
      return;
    }
    if (activeView === 'admin' && view !== 'admin') {
      clearAdminSession();
    }
    setActiveView(view);
    setSelectedProject(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDetail = (project: ProjectItem) => {
    if (activeView === 'admin') {
      clearAdminSession();
    }
    setSelectedProject(project);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEdit = (project: ProjectItem) => {
    setEditingProject(project);
    setIsPostModalOpen(true);
  };

  // Search filtering by project title with Top-Priority Featured Sorting
  const filteredProjects = projects
    .filter((project) =>
      project.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
    )
    .sort((a, b) => {
      const aFeatured = isProjectFeatured(a);
      const bFeatured = isProjectFeatured(b);

      // 1. Primary rule: Active featured listings are always rendered FIRST at the top of the feed grid
      if (aFeatured && !bFeatured) return -1;
      if (!aFeatured && bFeatured) return 1;

      // 2. Active/available projects before sold ones
      if (a.status === 'active' && b.status === 'sold') return -1;
      if (a.status === 'sold' && b.status === 'active') return 1;

      // 3. Newest first within the same priority bracket
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

  return (
    <div
      className="min-h-screen flex flex-col font-sans transition-colors"
      style={{
        backgroundColor: 'var(--app-bg)',
        color: 'var(--app-text-primary)',
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toastMessage.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="ml-2 text-slate-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Auth Error Banner */}
      {authError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-800 flex items-center justify-between">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{authError}</span>
          </div>
          <button
            onClick={() => setAuthError(null)}
            className="text-amber-600 hover:text-amber-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header / Navigation */}
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={handleNavigate}
        onLogin={handleGoogleSignIn}
        onLogout={handleSignOut}
        isLoggingIn={isLoggingIn}
      />

      {/* Main Content Body */}
      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminDashboard
            currentUser={user}
            projects={projects}
            onSelectProject={handleOpenDetail}
            onEditProject={handleOpenEdit}
            onDeleteProject={handleDeleteProject}
            onToggleStatus={handleToggleSoldStatus}
            onSeedSampleData={handleSeedSampleProjects}
            onBackToHome={() => {
              clearAdminSession();
              setActiveView('home');
            }}
          />
        ) : activeView === 'detail' && selectedProject ? (
          <ProjectDetail
            project={selectedProject}
            currentUser={user}
            onBack={() => {
              setSelectedProject(null);
              setActiveView('home');
            }}
            onEdit={(proj) => handleOpenEdit(proj)}
            onDelete={(id) => handleDeleteProject(id)}
            onToggleStatus={(proj) => handleToggleSoldStatus(proj)}
            onPromote={(proj) => setPromotingProject(proj)}
            onLogin={handleGoogleSignIn}
          />
        ) : activeView === 'my-listings' ? (
          <MyListings
            user={user}
            projects={projects}
            onSelectProject={handleOpenDetail}
            onEditProject={handleOpenEdit}
            onDeleteProject={handleDeleteProject}
            onToggleStatus={handleToggleSoldStatus}
            onPromoteProject={(proj) => setPromotingProject(proj)}
            onPostNew={() => {
              setEditingProject(null);
              setIsPostModalOpen(true);
            }}
            onPromptLogin={handleGoogleSignIn}
          />
        ) : (
          /* Homepage View (Grid + Search) */
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 box-border">
            {/* Simple Search Bar & Header Area */}
            <div className="mb-8 w-full max-w-full box-border">
              <div className="max-w-3xl mx-auto text-center mb-6 px-2">
                <h1
                  className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight mb-2 break-words"
                  style={{ color: 'var(--app-text-primary)' }}
                >
                  Buy & Sell Physical DLD Projects
                </h1>
                <p
                  className="text-sm sm:text-base max-w-2xl mx-auto break-words leading-relaxed"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  A campus marketplace for university students to buy, sell, and trade completed Digital Logic Design (DLD) physical hardware projects.
                </p>
              </div>

              {/* Simple search bar: search by project title */}
              <div className="w-full max-w-xl mx-auto box-border">
                <div className="relative w-full max-w-full">
                  <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    id="search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by project title (e.g. ALU, Counter, 74LS, Traffic Light)..."
                    className="w-full pl-11 pr-10 py-3 rounded-xl border text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 box-border transition-colors"
                    style={{
                      backgroundColor: 'var(--app-input-bg)',
                      borderColor: 'var(--app-input-border)',
                      color: 'var(--app-text-primary)',
                    }}
                  />
                  {searchQuery && (
                    <button
                      id="btn-clear-search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Loading State */}
            {isProjectsLoading ? (
              <div className="py-20 text-center flex flex-col items-center">
                <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: 'var(--app-accent)' }} />
                <p className="text-sm" style={{ color: 'var(--app-text-muted)' }}>Loading marketplace projects...</p>
              </div>
            ) : filteredProjects.length === 0 ? (
              /* Empty State */
              <div
                className="py-16 text-center max-w-md mx-auto rounded-2xl border p-8 shadow-xs"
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
                <h3
                  className="text-lg font-bold mb-1"
                  style={{ color: 'var(--app-text-primary)' }}
                >
                  {searchQuery ? 'No matching projects found' : 'No projects listed yet'}
                </h3>
                <p
                  className="text-sm mb-6"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  {searchQuery
                    ? `No project titles match "${searchQuery}". Try a different keyword like "ALU", "Counter", or "Clock".`
                    : 'Be the first student to list a completed DLD breadboard circuit or digital logic hardware!'}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  {searchQuery ? (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      Clear search
                    </button>
                  ) : (
                    <>
                      <button
                        id="btn-empty-post"
                        onClick={() => {
                          if (!user) {
                            handleGoogleSignIn();
                          } else {
                            setEditingProject(null);
                            setIsPostModalOpen(true);
                          }
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl shadow-sm transition-colors"
                        style={{
                          backgroundColor: 'var(--app-accent)',
                          color: 'var(--app-accent-text)',
                        }}
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Post a Project</span>
                      </button>

                      <button
                        id="btn-load-samples"
                        onClick={handleSeedSampleProjects}
                        disabled={isSeeding}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl transition-colors border"
                        style={{
                          backgroundColor: 'var(--app-chip-bg)',
                          borderColor: 'var(--app-card-border)',
                          color: 'var(--app-text-primary)',
                        }}
                      >
                        {isSeeding ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
                        )}
                        <span>Load Sample Projects</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              /* Project Cards Grid */
              <div className="w-full max-w-full box-border">
                <div className="flex items-center justify-between mb-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <span>
                    {filteredProjects.length} {filteredProjects.length === 1 ? 'Project' : 'Projects'} Listed
                  </span>
                  {searchQuery && (
                    <span className="font-normal text-slate-400">
                      Showing matches for "{searchQuery}"
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 w-full max-w-full box-border">
                  {filteredProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onSelect={handleOpenDetail}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer with Admin Dashboard Link */}
      <footer
        className="border-t mt-12 py-6 text-xs transition-colors"
        style={{
          backgroundColor: 'var(--app-header-bg)',
          borderColor: 'var(--app-card-border)',
          color: 'var(--app-text-muted)',
        }}
      >
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 shrink-0" style={{ color: 'var(--app-accent)' }} />
            <span className="font-semibold" style={{ color: 'var(--app-text-primary)' }}>LogicTrade</span>
            <span style={{ color: 'var(--app-text-muted)' }}>— Peer-to-peer student hardware exchange (PKR)</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              id="footer-admin-dashboard-btn"
              onClick={() => handleNavigate('admin')}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--app-chip-bg)',
                borderColor: 'var(--app-card-border)',
                color: 'var(--app-chip-text)',
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--app-accent)' }} />
              <span>Admin Dashboard</span>
            </button>
            <p style={{ color: 'var(--app-text-muted)' }}>
              Digital Logic Design (DLD) Course Project Portal
            </p>
          </div>
        </div>
      </footer>

      {/* Post / Edit Project Modal */}
      <PostProjectModal
        user={user}
        initialProject={editingProject}
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
        onPromptLogin={handleGoogleSignIn}
      />

      {/* Promote / Feature Project Modal */}
      <PromoteProjectModal
        isOpen={Boolean(promotingProject)}
        project={promotingProject}
        user={user}
        onClose={() => setPromotingProject(null)}
        onSuccess={() => {
          showToast('Feature request sent to Admin!');
          setPromotingProject(null);
        }}
      />
    </div>
  );
}
