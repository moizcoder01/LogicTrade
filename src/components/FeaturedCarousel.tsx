import React, { useRef } from 'react';
import { ProjectItem, isProjectFeatured } from '../types';
import { Sparkles, ChevronLeft, ChevronRight, Cpu, GraduationCap, ArrowUpRight } from 'lucide-react';

interface FeaturedCarouselProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

export const FeaturedCarousel: React.FC<FeaturedCarouselProps> = ({
  projects,
  onSelectProject,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Filter only active featured projects
  const featuredProjects = projects.filter((p) => isProjectFeatured(p));

  if (featuredProjects.length === 0) {
    return null;
  }

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = 320;
    scrollContainerRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <div
      id="featured-projects-section"
      className="mb-10 w-full max-w-full box-border rounded-2xl border p-4 sm:p-6 transition-colors relative overflow-hidden shadow-xs"
      style={{
        backgroundColor: 'var(--app-card-bg)',
        borderColor: 'rgba(245, 158, 11, 0.35)',
      }}
    >
      {/* Background ambient gold tint */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

      {/* Header with Title and Scroll Controls */}
      <div className="flex items-center justify-between gap-3 mb-5 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)] shrink-0">
            <Sparkles className="w-5 h-5 fill-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2
                className="text-lg sm:text-xl font-extrabold tracking-tight"
                style={{ color: 'var(--app-text-primary)' }}
              >
                Featured DLD Projects
              </h2>
              <span className="bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-2xs">
                Sponsored
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
              Top-ranked, verified hardware circuits ready for campus handover
            </p>
          </div>
        </div>

        {/* Desktop Carousel Controls */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => handleScroll('left')}
            title="Scroll left"
            className="w-8 h-8 rounded-lg border flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--app-chip-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-primary)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleScroll('right')}
            title="Scroll right"
            className="w-8 h-8 rounded-lg border flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--app-chip-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-primary)',
            }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Cards List */}
      <div
        ref={scrollContainerRef}
        className="flex items-stretch gap-4 overflow-x-auto pb-2 pt-1 scroll-smooth snap-x snap-mandatory focus:outline-none no-scrollbar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {featuredProjects.map((project) => {
          const allImages =
            project.images && project.images.length > 0
              ? project.images
              : project.imageURLs && project.imageURLs.length > 0
              ? project.imageURLs
              : [];

          const displayImage =
            allImages.length > 0
              ? allImages[0]
              : 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';

          const formattedPrice = Number(project.price || 0).toLocaleString();
          const isSold = project.status === 'sold';

          return (
            <div
              key={project.id}
              onClick={() => onSelectProject(project)}
              className="w-64 sm:w-72 shrink-0 snap-start group rounded-xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg cursor-pointer flex flex-col justify-between overflow-hidden relative"
              style={{
                backgroundColor: 'var(--app-card-bg)',
                borderColor: 'rgba(245, 158, 11, 0.45)',
                boxShadow: '0 4px 20px -4px rgba(245, 158, 11, 0.15)',
              }}
            >
              {/* Card Image */}
              <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={displayImage}
                  alt={project.title}
                  className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                    isSold ? 'grayscale opacity-75' : ''
                  }`}
                  loading="lazy"
                />

                {/* Top Badge: Glowing FEATURED */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 px-2 py-0.5 rounded-md font-extrabold text-[10px] uppercase tracking-wider shadow-[0_0_12px_rgba(245,158,11,0.6)]">
                  <Sparkles className="w-3 h-3 fill-slate-950" />
                  <span>Featured</span>
                </div>

                {/* Status or Negotiable */}
                <div className="absolute top-2.5 right-2.5">
                  {isSold ? (
                    <span className="bg-slate-900/90 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded shadow-xs">
                      Sold
                    </span>
                  ) : (
                    <span className="bg-emerald-600/90 text-white text-[10px] font-semibold px-2 py-0.5 rounded backdrop-blur-xs shadow-xs">
                      Active
                    </span>
                  )}
                </div>
              </div>

              {/* Card Details */}
              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-1.5 mb-1.5">
                    <h3
                      className="font-bold text-sm line-clamp-1 group-hover:text-amber-500 transition-colors"
                      style={{ color: 'var(--app-text-primary)' }}
                    >
                      {project.title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-500 transition-colors shrink-0" />
                  </div>

                  <p
                    className="text-xs line-clamp-2 mb-3 leading-relaxed"
                    style={{ color: 'var(--app-text-muted)' }}
                  >
                    {project.description}
                  </p>
                </div>

                <div>
                  {/* Price & Campus */}
                  <div
                    className="pt-2 border-t flex items-center justify-between"
                    style={{ borderColor: 'var(--app-card-border)' }}
                  >
                    <div>
                      <span className="text-[10px] block font-medium" style={{ color: 'var(--app-text-muted)' }}>
                        Price
                      </span>
                      <span className="font-extrabold text-sm sm:text-base text-amber-600 dark:text-amber-400">
                        Rs. {formattedPrice} <span className="text-[10px] font-normal">PKR</span>
                      </span>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--app-text-secondary)' }}>
                        <GraduationCap className="w-3 h-3 text-blue-600" />
                        <span className="truncate max-w-[90px]">{project.university || 'UET'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
