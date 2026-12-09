import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, CheckCircle2, FolderKanban, Search, Tag, X } from "lucide-react";
import { formatDate } from "../../utils/dates";

export default function SearchModal({
  isOpen,
  tasks = [],
  projects = [],
  onClose,
  onSelectTask,
  onSelectProject,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const normalized = query.trim().toLowerCase();

  const matchedProjects = useMemo(() => {
    if (!normalized) return projects.slice(0, 5);
    return projects.filter((p) => p.name?.toLowerCase().includes(normalized)).slice(0, 6);
  }, [projects, normalized]);

  const matchedTasks = useMemo(() => {
    if (!normalized) {
      return tasks.filter((t) => !t.done).slice(0, 8);
    }
    return tasks
      .filter((t) => {
        const haystacks = [
          t.title,
          t.note,
          t.project,
          ...(Array.isArray(t.labels) ? t.labels : []),
        ];
        return haystacks.some((item) => String(item || "").toLowerCase().includes(normalized));
      })
      .slice(0, 15);
  }, [tasks, normalized]);

  if (!isOpen) return null;

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <section
        className="modal search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm nhanh"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-input-row">
          <Search size={16} className="search-input-icon" />
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            placeholder="Tìm công việc, ghi chú, nhãn, dự án..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="kbd-badge">ESC</kbd>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <div className="search-results-body">
          {matchedProjects.length > 0 && (
            <div className="search-group">
              <p className="search-group-title">Dự án</p>
              {matchedProjects.map((project) => (
                <button
                  key={project._id}
                  type="button"
                  className="search-result-row"
                  onClick={() => {
                    onSelectProject?.(project._id);
                    onClose();
                  }}
                >
                  <span
                    className="project-color-dot"
                    style={{ background: project.colorHex || "#7b68ee" }}
                  />
                  <span className="search-result-title">{project.name}</span>
                  <span className="search-result-meta">
                    <FolderKanban size={11} />
                    {project.isSharedWithMe ? "Được chia sẻ" : project.type === "team" ? "Nhóm" : "Cá nhân"}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="search-group">
            <p className="search-group-title">
              Công việc ({matchedTasks.length})
            </p>
            {matchedTasks.length === 0 ? (
              <p className="search-empty">Không tìm thấy công việc phù hợp.</p>
            ) : (
              matchedTasks.map((task) => (
                <button
                  key={task._id}
                  type="button"
                  className="search-result-row"
                  onClick={() => {
                    onSelectTask?.(task);
                    onClose();
                  }}
                >
                  <CheckCircle2
                    size={14}
                    className={task.done ? "search-task-done" : "search-task-open"}
                  />
                  <div className="search-result-copy">
                    <span className={`search-result-title ${task.done ? "strikethrough" : ""}`}>
                      {task.title}
                    </span>
                    {task.note && <small className="search-result-note">{task.note}</small>}
                  </div>
                  <div className="search-result-tags">
                    {task.dueDate && (
                      <span className="search-result-meta">
                        <Calendar size={10} /> {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.labels?.slice(0, 2).map((label) => (
                      <span key={label} className="search-result-meta">
                        <Tag size={10} /> {label}
                      </span>
                    ))}
                    <span className="search-result-project">
                      {task.project === "Inbox" ? "Hộp thư đến" : task.project}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
