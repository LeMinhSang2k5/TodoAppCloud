import React, { useEffect, useState } from "react";
import { Repeat, Tag, X } from "lucide-react";

const INBOX_INTERNAL = "Inbox";
const INBOX_LABEL = "Hộp thư đến";

export default function AddTaskInline({
  onAdd,
  onCancel,
  defaultProject = "Inbox",
  defaultProjectId = "",
  defaultDueDate = "",
  projects = [],
  lockProject = false,
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState(defaultProjectId || "");
  const [project, setProject] = useState(defaultProject === INBOX_INTERNAL ? INBOX_LABEL : defaultProject);
  const [priority, setPriority] = useState(4);
  const [dueDate, setDueDate] = useState(defaultDueDate || "");
  const [dueTime, setDueTime] = useState("");
  const [recurrence, setRecurrence] = useState("none");
  const [labels, setLabels] = useState([]);
  const [labelInput, setLabelInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const writableProjects = projects.filter((p) => p.accessRole !== "viewer");

  const currentProjectName = selectedProjectId
    ? projects.find((p) => p._id === selectedProjectId)?.name || defaultProject || INBOX_INTERNAL
    : project || (defaultProject === INBOX_INTERNAL ? INBOX_LABEL : defaultProject);

  useEffect(() => {
    setSelectedProjectId(defaultProjectId || "");
  }, [defaultProjectId]);

  useEffect(() => {
    setProject(defaultProject === INBOX_INTERNAL ? INBOX_LABEL : (defaultProject || INBOX_LABEL));
  }, [defaultProject]);

  useEffect(() => {
    if (defaultDueDate !== undefined) {
      setDueDate(defaultDueDate || "");
    }
  }, [defaultDueDate]);

  function normalizeProjectName(name) {
    const normalized = (name || "").trim();
    if (!normalized) return INBOX_INTERNAL;
    if (normalized.toLowerCase() === INBOX_LABEL.toLowerCase()) return INBOX_INTERNAL;
    if (normalized.toLowerCase() === INBOX_INTERNAL.toLowerCase()) return INBOX_INTERNAL;
    return normalized;
  }

  function commitLabel(raw) {
    const parts = String(raw || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setLabels((prev) => {
      const seen = new Set(prev.map((l) => l.toLowerCase()));
      const next = [...prev];
      parts.forEach((part) => {
        if (!seen.has(part.toLowerCase()) && next.length < 20) {
          seen.add(part.toLowerCase());
          next.push(part.slice(0, 40));
        }
      });
      return next;
    });
    setLabelInput("");
  }

  function removeLabel(target) {
    setLabels((prev) => prev.filter((l) => l !== target));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    const finalLabels = [...labels];
    if (labelInput.trim()) {
      labelInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((part) => {
          if (!finalLabels.some((l) => l.toLowerCase() === part.toLowerCase())) {
            finalLabels.push(part.slice(0, 40));
          }
        });
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await onAdd({
        title: title.trim(),
        note: note.trim(),
        project: normalizeProjectName(currentProjectName),
        projectId: selectedProjectId || null,
        labels: finalLabels,
        recurrence,
        priority: Number(priority),
        dueDate: dueDate || null,
        dueTime: dueTime || "",
      });
    } catch (err) {
      setSubmitError(err?.message || "Không thể thêm công việc. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="add-task-inline">
      <form onSubmit={handleSubmit}>
        <input
          className="add-task-title-input"
          type="text"
          placeholder="Tên công việc"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />
        <input
          className="add-task-note-input"
          type="text"
          placeholder="Mô tả (không bắt buộc)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="add-task-meta-row">
          <input
            type="date"
            className="add-task-field"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            title="Ngày đến hạn"
          />
          <input
            type="time"
            className="add-task-field"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            title="Giờ đến hạn"
          />
          <select
            className="add-task-field"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            title="Mức ưu tiên"
          >
            <option value={1}>P1 - Khẩn cấp</option>
            <option value={2}>P2 - Cao</option>
            <option value={3}>P3 - Trung bình</option>
            <option value={4}>P4 - Thấp</option>
          </select>
          <select
            className="add-task-field"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
            title="Lặp lại"
          >
            <option value="none">Không lặp</option>
            <option value="daily">Hàng ngày</option>
            <option value="weekly">Hàng tuần</option>
            <option value="monthly">Hàng tháng</option>
          </select>
          {lockProject ? (
            <input className="add-task-field" type="text" value={currentProjectName} disabled />
          ) : (
            <select
              className="add-task-field"
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                if (!e.target.value) setProject(INBOX_LABEL);
              }}
              title="Dự án"
            >
              <option value="">Hộp thư đến</option>
              {writableProjects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Labels input */}
        <div className="add-task-labels-row">
          <Tag size={12} className="label-row-icon" />
          {labels.map((label) => (
            <span key={label} className="label-chip-editable">
              #{label}
              <button
                type="button"
                aria-label={`Xóa nhãn ${label}`}
                onClick={() => removeLabel(label)}
              >
                <X size={10} />
              </button>
            </span>
          ))}
          <input
            type="text"
            className="add-task-label-input"
            placeholder="Thêm nhãn (nhấn Enter hoặc dấu phẩy)..."
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                if (labelInput.trim()) {
                  e.preventDefault();
                  commitLabel(labelInput);
                }
              }
            }}
            onBlur={() => {
              if (labelInput.trim()) commitLabel(labelInput);
            }}
          />
          {recurrence !== "none" && (
            <span className="recurrence-preview-badge">
              <Repeat size={11} />
              {recurrence === "daily" ? "Hàng ngày" : recurrence === "weekly" ? "Hàng tuần" : "Hàng tháng"}
            </span>
          )}
        </div>

        {submitError && (
          <p className="data-state warning" style={{ marginTop: 8 }}>
            {submitError}
          </p>
        )}
        <div className="add-task-footer-row">
          <button type="button" className="add-task-cancel" onClick={onCancel}>
            Hủy
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={!title.trim() || submitting}
          >
            {submitting ? "Đang thêm…" : "Thêm công việc"}
          </button>
        </div>
      </form>
    </div>
  );
}
