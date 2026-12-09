import React from "react";
import { Pencil, Search, Settings, Share2, Zap } from "lucide-react";

export default function TopBar({
  title,
  activeProject = null,
  showInsights,
  onOpenSearch,
  onOpenShare,
  onEditProject,
  onToggleInsights,
  onOpenSettings,
}) {
  const canManageProject = Boolean(activeProject && !activeProject.isSharedWithMe);

  return (
    <header className="topbar">
      <div>
        <h1>{title || "Hộp thư đến"}</h1>
        {activeProject?.isSharedWithMe && (
          <p className="breadcrumb">
            Dự án được chia sẻ · Quyền: {activeProject.accessRole === "editor" ? "Có thể sửa" : "Chỉ xem"}
          </p>
        )}
      </div>
      <div className="top-actions">
        <button
          className="top-btn top-search-btn"
          type="button"
          onClick={onOpenSearch}
          title="Tìm kiếm nhanh (Ctrl/⌘ + K)"
        >
          <Search size={14} />
          <span>Tìm kiếm</span>
          <kbd className="kbd-badge kbd-inline">⌘K</kbd>
        </button>

        {canManageProject && onEditProject && (
          <button
            className="top-btn"
            type="button"
            onClick={() => onEditProject(activeProject)}
            title="Chỉnh sửa dự án"
          >
            <Pencil size={14} /> Sửa dự án
          </button>
        )}

        {(!activeProject || canManageProject) && (
          <button className="top-btn" type="button" onClick={onOpenShare}>
            <Share2 size={14} /> Chia sẻ
          </button>
        )}

        <button
          className={`top-btn ${showInsights ? "top-btn-active" : ""}`}
          type="button"
          onClick={onToggleInsights}
        >
          <Zap size={14} /> Phân tích
        </button>

        <button className="top-btn" type="button" onClick={onOpenSettings}>
          <Settings size={14} /> Cài đặt
        </button>
      </div>
    </header>
  );
}
