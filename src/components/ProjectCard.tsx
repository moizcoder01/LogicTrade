import React from 'react';
import { ProjectItem, isProjectFeatured } from '../types';
import { Cpu, GraduationCap, Sparkles } from 'lucide-react';

interface ProjectCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelect }) => {
  const isSold = project.status === 'sold';
  const featuredActive = isProjectFeatured(project);
  const allImages = (project.images && project.images.length > 0)
    ? project.images
    : (project.imageURLs && project.imageURLs.length > 0)
    ? project.imageURLs
    : [];

  const displayImage = allImages.length > 0
    ? allImages[0]
    : 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';

  const formattedPrice = Number(project.price || 0).toLocaleString();

  return (
    <div
      id={`project-card-${project.id}`}
      onClick={() => onSelect(project)}
      className="w-full max-w-full box-border group rounded-xl border overflow-hidden hover:shadow-md transition-all cursor-pointer flex flex-col relative"
      style={{
        backgroundColor: 'var(--app-card-bg)',
        borderColor: featuredActive ? 'rgba(245, 158, 11, 0.75)' : 'var(--app-card-border)',
        boxShadow: featuredActive
          ? '0 0 0 1px rgba(245, 158, 11, 0.35), 0 6px 20px -4px rgba(245, 158, 11, 0.25)'
          : undefined,
      }}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full max-w-full bg-slate-100 overflow-hidden" style={{ backgroundColor: 'var(--app-chip-bg)' }}>
        <img
          src={displayImage}
          alt={project.title}
          className={`w-full max-w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            isSold ? 'grayscale opacity-75' : ''
          }`}
          loading="lazy"
        />

        {/* Glowing Featured Badge */}
        {featuredActive && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md shadow-[0_0_14px_rgba(245,158,11,0.7)] z-10 ring-1 ring-amber-300">
            <span className="text-[11px] leading-none">⭐</span>
            <span className="font-extrabold tracking-wider">FEATURED</span>
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
          {isSold ? (
            <span className="bg-slate-900/90 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md shadow-xs">
              Sold
            </span>
          ) : (
            <span
              className="text-xs font-semibold px-2.5 py-1 rounded-md shadow-xs"
              style={{
                backgroundColor: 'var(--app-accent)',
                color: 'var(--app-accent-text)',
              }}
            >
              Active
            </span>
          )}

          {/* Negotiable status badge */}
          {project.isNegotiable !== undefined && (
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded backdrop-blur-xs shadow-2xs ${
                project.isNegotiable
                  ? 'bg-emerald-700/90 text-white'
                  : 'bg-slate-800/80 text-slate-100'
              }`}
            >
              {project.isNegotiable ? 'Negotiable' : 'Fixed Price'}
            </span>
          )}
        </div>

        {/* Image count indicator if multiple */}
        {allImages.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] font-medium px-2 py-0.5 rounded backdrop-blur-xs">
            {allImages.length} photos
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between w-full max-w-full box-border">
        <div>
          {/* Price & Title */}
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <h3
              className="font-semibold text-sm sm:text-base line-clamp-2 break-words transition-colors flex-1 min-w-0"
              style={{ color: 'var(--app-text-primary)' }}
            >
              {project.title}
            </h3>
            <div className="text-right shrink-0">
              <span
                className="font-bold text-base sm:text-lg whitespace-nowrap"
                style={{ color: 'var(--app-accent)' }}
              >
                Rs. {formattedPrice}
              </span>
              <span className="text-[10px] sm:text-[11px] block -mt-1 font-medium" style={{ color: 'var(--app-text-muted)' }}>
                PKR
              </span>
            </div>
          </div>

          <p className="text-xs line-clamp-2 break-words mb-3" style={{ color: 'var(--app-text-muted)' }}>
            {project.description}
          </p>
        </div>

        {/* Component tags */}
        <div className="pt-2 border-t w-full" style={{ borderColor: 'var(--app-card-border)' }}>
          <div className="flex items-center gap-1.5 mb-1.5 text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
            <Cpu className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--app-accent)' }} />
            <span>Components</span>
          </div>
          <div className="flex flex-wrap gap-1.5 overflow-hidden">
            {project.components.slice(0, 3).map((component, idx) => (
              <span
                key={idx}
                className="inline-flex items-center text-[11px] px-2 py-0.5 rounded font-mono truncate max-w-full"
                style={{
                  backgroundColor: 'var(--app-chip-bg)',
                  color: 'var(--app-chip-text)',
                }}
              >
                {component}
              </span>
            ))}
            {project.components.length > 3 && (
              <span
                className="text-[11px] px-1.5 py-0.5 rounded shrink-0 opacity-80"
                style={{
                  backgroundColor: 'var(--app-chip-bg)',
                  color: 'var(--app-text-muted)',
                }}
              >
                +{project.components.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Seller Public Identity (University only) */}
        <div
          className="pt-2.5 mt-2.5 border-t w-full flex items-center justify-between gap-2 text-xs"
          style={{ borderColor: 'var(--app-card-border)' }}
        >
          <div
            className="flex items-center gap-1.5 min-w-0 font-medium"
            style={{ color: 'var(--app-text-secondary)' }}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0 text-blue-600" />
            <span className="truncate">Student at {project.university || 'UET Lahore'}</span>
          </div>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 bg-blue-50 text-blue-700">
            Campus Seller
          </span>
        </div>
      </div>
    </div>
  );
};
