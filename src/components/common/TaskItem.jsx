import React, { useState } from "react";
import { Calendar, GitBranch, Hash, Lock, Pencil, Repeat, Tag, Trash2 } from "lucide-react";
import { formatDate, isPastDate, isToday } from "../../utils/dates";
import Avatar from "../common/Avatar";

const PRIORITY_BORDER = { 1: "#d1453b", 2: "#eb8909", 3: "#246fe0", 4: "#b0adaa" };
const RECURRENCE_LABELS = {
  daily: "Hàng ngày",
  weekly: "Hàng tuần",
  monthly: "Hàng tháng",
};

export default function TaskItem({
  task,
  onToggle,
  onDelete,
  onEdit,
  userInitial = "U",
  readOnly = false,
}) {
  const [hovered, setHovered] = useState(false);

  const dateLabel = task.dueDate ? formatDate(task.dueDate) : "";
  const overdue =
    task.dueDate && isPastDate(task.dueDate) && !isToday(task.dueDate) && !task.done;

  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const completedSubtasks = subtasks.filter((s) => s.done).length;
  const subtasksText = subtasks.length > 0 ? `${completedSubtasks}/${subtasks.length}` : null;
  const recurrenceLabel = task.recurrence && task.recurrence !== "none"
    ? RECURRENCE_LABELS[task.recurrence]
    : null;

  const isInboxLocked = task.project === "Inbox" || !task.project;
  const projectLabel = task.project === "Inbox" ? "Hộp thư đến" : task.project;

  const isScheduledMeeting = Boolean(
    task.dueTime &&
      !task.done &&
      (task.title.toLowerCase().includes("standup") ||
        task.title.toLowerCase().includes("meeting") ||
        task.title.toLowerCase().includes("họp") ||
        task.dueTime.includes("-"))
  );

  return (
    <div
      className={`task-item-row ${task.done ? "task-item-done" : ""} ${
        isScheduledMeeting ? "task-item-scheduled" : ""
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        className={`checkbox ${task.done ? "done" : ""}`}
        style={{
          borderColor: PRIORITY_BORDER[task.priority || 4],
          width: "20px",
          height: "20px",
          borderRadius: "50%",
          borderWidth: "1.5px",
          marginRight: "12px",
          flexShrink: 0,
        }}
        onClick={() => !readOnly && onToggle?.(task._id)}
        disabled={readOnly}
        aria-label="Đánh dấu hoàn thành"
        type="button"
      />

      <div
        className="task-copy"
        style={{ flex: 1, cursor: onEdit ? "pointer" : "default" }}
        onClick={() => onEdit?.(task)}
      >
        <p className={`task-item-title ${task.done ? "strikethrough" : ""}`}>
          {isScheduledMeeting && (
            <span className="task-scheduled-time">{task.dueTime}</span>
          )}
          {task.title}
        </p>
        {task.note && (
          <small className="task-item-note">
            {task.note}
          </small>
        )}

        <div className="meta-row task-item-meta-row">
          {dateLabel && (
            <span className={`meta-chip ${overdue ? "chip-red" : ""}`}>
              <Calendar size={10} /> {dateLabel}
              {task.dueTime && !isScheduledMeeting ? ` ${task.dueTime}` : ""}
            </span>
          )}

          {recurrenceLabel && (
            <span className="meta-chip task-recurrence-chip">
              <Repeat size={10} /> {recurrenceLabel}
            </span>
          )}

          {subtasksText && (
            <span className="meta-chip">
              <GitBranch size={11} /> {subtasksText}
            </span>
          )}

          {Array.isArray(task.labels) &&
            task.labels.map((label) => (
              <span key={label} className="meta-chip task-label-chip">
                <Tag size={10} /> {label}
              </span>
            ))}

          {task.project && (
            <span className="meta-chip task-project-chip">
              <Hash size={10} /> {projectLabel}
              {isInboxLocked && <Lock size={9} style={{ marginLeft: "2px", opacity: 0.7 }} />}
            </span>
          )}
        </div>
      </div>

      {!task.done && (
        <div className="task-assignee-avatar" style={{ marginLeft: "10px", alignSelf: "center" }}>
          <Avatar initial={userInitial} color="#eb8909" size={20} />
        </div>
      )}

      <div className={`task-row-actions ${hovered ? "visible" : ""}`}>
        {onEdit && (
          <button
            className="task-action-btn"
            type="button"
            aria-label={readOnly ? "Xem chi tiết công việc" : "Sửa công việc"}
            title={readOnly ? "Xem chi tiết" : "Sửa công việc"}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
          >
            <Pencil size={13} />
          </button>
        )}
        {!readOnly && onDelete && (
          <button
            className="task-action-btn task-delete-btn"
            type="button"
            aria-label="Xóa công việc"
            title="Xóa công việc"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task._id);
            }}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
