import React from "react";

export function SkeletonBlock({ height = "16px", width = "100%", className = "" }) {
  return (
    <span
      className={`fv-skeleton ${className}`.trim()}
      style={{ height, width }}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="fv-skeleton-grid" role="status" aria-label="Loading dashboard">
      <div className="fv-skeleton-row">
        <SkeletonBlock height="112px" />
        <SkeletonBlock height="112px" />
      </div>
      <SkeletonBlock height="280px" />
      <SkeletonBlock height="200px" />
    </div>
  );
}
