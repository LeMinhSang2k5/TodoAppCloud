import React, { useEffect, useState } from "react";
import { Check, Plus, Repeat, Tag, Trash2, X } from "lucide-react";
import { toDateKey } from "../../utils/dates";

export default function TaskDetailModal({
  isOpen,
  task,
  projects = [],
  readOnly = false,
  onClose,
  onSave,
  onDelete,
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [priority, setPriority] = useState(4);
  const [projectId, setProjectId] = useState("");
  const [recurrence, setRecurrence] = useState("none");
  const [labels, setLabels] = useState([]);
  const [labelInput, setLabelInput] = useState("");
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const writableProjects = projects.filter((p) => p.accessRole !== "viewer");

  useEffect(() => {
    if (!isOpen || !task) return;
    setTitle(task.title || "");
    setNote(task.note || "");
    setDueDate(task.dueDate ? toDateKey(task.dueDate) : "");
    setDueTime(task.dueTime || "");
    setPriority(task.priority || 4);
    const pid =
      typeof task.projectId === "object" && task.projectId?._id
        ? String(task.projectId._id)
        : task.projectId
          ? String(task.projectId)
          : "";
    setProjectId(pid);
    setRecurrence(task.recurrence || "none");
    setLabels(Array.isArray(task.labels) ? [...task.labels] : []);
    setLabelInput("");
    setSubtasks(
      Array.isArray(task.subtasks)
        ? task.subtasks.map((st, idx) => ({
            _id: st._id || `tmp-${idx}`,
            title: st.title || "",
            done: Boolean(st.done),
          }))
        : []
    );
    setSubtaskInput("");
    setDone(Boolean(task.done));
    setError("");
    setSaving(false);
  }, [isOpen, task]);

  if (!isOpen || !task) return null;

  function addLabelFromInput(raw) {
    const parts = String(raw || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setLabels((prev) => {
      const seen = new Set(prev.map((l) => l.toLowerCase()));
      const next = [...prev];
      parts.forEach((p) => {
        if (!seen.has(p.toLowerCase()) && next.length < 20) {
          seen.add(p.toLowerCase());
          next.push(p.slice(0, 40));
        }
      });
      return next;
    });
    setLabelInput("");
  }

  function addSubtask() {
    const clean = subtaskInput.trim();
    if (!clean) return;
    setSubtasks((prev) => [...prev, { _id: `new-${Date.now()}`, title: clean, done: false }]);
    setSubtaskInput("");
  }

  function toggleSubtask(idx) {
    if (readOnly) return;
    setSubtasks((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, done: !item.done } : item))
    );
  }

  function removeSubtask(idx) {
    if (readOnly) return;
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (readOnly) {
      onClose();
      return;
    }
    if (!title.trim()) {
      setError("Tên công việc là bắt buộc");
      return;
    }

    const finalLabels = [...labels];
    if (labelInput.trim()) {
      labelInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((p) => {
          if (!finalLabels.some((l) => l.toLowerCase() === p.toLowerCase())) {
            finalLabels.push(p.slice(0, 40));
          }
        });
    }

    setSaving(true);
    setError("");
    try {
      const selectedProj = projects.find((p) => p._id === projectId);
      await onSave(task._id, {
        title: title.trim(),
        note: note.trim(),
        dueDate: dueDate || null,
        dueTime: dueTime || "",
        priority: Number(priority),
        projectId: projectId || null,
        project: selectedProj ? selectedProj.name : "Inbox",
        recurrence,
        labels: finalLabels,
        subtasks: subtasks.map((st) => ({
          ...(st._id && !String(st._id).startsWith("tmp-") && !String(st._id).startsWith("new-")
            ? { _id: st._id }
            : {}),
          title: st.title,
          done: st.done,
        })),
        done,
      });
      onClose();
    } catch (err) {
      setError(err?.message || "Không thể lưu công việc");
    } finally {
      setSaving(false);
    }
  }

  const completedSubtaskCount = subtasks.filter((s) => s.done).length;

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <section
        className="modal task-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết công việc"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="task-detail-header-left">
            <button
              type="button"
              className={`checkbox ${done ? "done" : ""}`}
              onClick={() => !readOnly && setDone((v) => !v)}
              disabled={readOnly}
              aria-label="Đánh dấu hoàn thành"
            />
            <h3>{readOnly ? "Chi tiết công việc (Chỉ xem)" : "Chỉnh sửa công việc"}</h3>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {error && <p className="project-modal-error">{error}</p>}

        <form onSubmit={handleSubmit} className="task-detail-form">
          <label className="field-label">
            Tên công việc
            <input
              type="text"
              className="field-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={readOnly}
              required
            />
          </label>

          <label className="field-label">
            Mô tả
            <textarea
              className="field-input task-detail-textarea"
              rows={3}
              placeholder="Thêm ghi chú, liên kết hoặc hướng dẫn..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={readOnly}
            />
          </label>

          <div className="task-detail-grid">
            <label className="field-label">
              Ngày đến hạn
              <input
                type="date"
                className="field-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={readOnly}
              />
            </label>
            <label className="field-label">
              Giờ đến hạn
              <input
                type="time"
                className="field-input"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                disabled={readOnly}
              />
            </label>
            <label className="field-label">
              Mức ưu tiên
              <select
                className="field-select"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                disabled={readOnly}
              >
                <option value={1}>P1 - Khẩn cấp</option>
                <option value={2}>P2 - Cao</option>
                <option value={3}>P3 - Trung bình</option>
                <option value={4}>P4 - Thấp</option>
              </select>
            </label>
            <label className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Repeat size={12} /> Lặp lại
              </span>
              <select
                className="field-select"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value)}
                disabled={readOnly}
              >
                <option value="none">Không lặp</option>
                <option value="daily">Hàng ngày</option>
                <option value="weekly">Hàng tuần</option>
                <option value="monthly">Hàng tháng</option>
              </select>
            </label>
          </div>

          <label className="field-label">
            Dự án
            <select
              className="field-select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={readOnly}
            >
              <option value="">Hộp thư đến</option>
              {(readOnly ? projects : writableProjects).map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          {/* Labels */}
          <div className="task-detail-section">
            <p className="field-label field-label-tight">
              <Tag size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />
              Nhãn
            </p>
            <div className="task-detail-labels">
              {labels.map((label) => (
                <span key={label} className="label-chip-editable">
                  #{label}
                  {!readOnly && (
                    <button
                      type="button"
                      aria-label={`Xóa nhãn ${label}`}
                      onClick={() => setLabels((prev) => prev.filter((l) => l !== label))}
                    >
                      <X size={10} />
                    </button>
                  )}
                </span>
              ))}
              {!readOnly && (
                <input
                  type="text"
                  className="add-task-label-input"
                  placeholder="Nhập nhãn rồi nhấn Enter..."
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      if (labelInput.trim()) {
                        e.preventDefault();
                        addLabelFromInput(labelInput);
                      }
                    }
                  }}
                />
              )}
              {readOnly && labels.length === 0 && (
                <span className="settings-field-desc">Không có nhãn</span>
              )}
            </div>
          </div>

          {/* Subtasks */}
          <div className="task-detail-section">
            <div className="subtask-section-head">
              <p className="field-label field-label-tight">
                Việc con ({completedSubtaskCount}/{subtasks.length})
              </p>
            </div>
            <div className="subtask-list">
              {subtasks.map((st, idx) => (
                <div key={st._id || idx} className="subtask-row">
                  <button
                    type="button"
                    className={`subtask-check ${st.done ? "done" : ""}`}
                    onClick={() => toggleSubtask(idx)}
                    disabled={readOnly}
                    aria-label="Đánh dấu việc con"
                  >
                    {st.done && <Check size={11} />}
                  </button>
                  <span className={st.done ? "strikethrough subtask-title" : "subtask-title"}>
                    {st.title}
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => removeSubtask(idx)}
                      aria-label="Xóa việc con"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
              {!readOnly && (
                <div className="subtask-add-row">
                  <input
                    type="text"
                    className="field-input"
                    placeholder="Thêm việc con..."
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSubtask();
                      }
                    }}
                  />
                  <button type="button" className="top-btn" onClick={addSubtask}>
                    <Plus size={14} /> Thêm
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer task-detail-footer">
            {!readOnly && onDelete ? (
              <button
                type="button"
                className="btn-danger-ghost"
                onClick={async () => {
                  await onDelete(task._id);
                  onClose();
                }}
              >
                <Trash2 size={14} /> Xóa
              </button>
            ) : (
              <span />
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={onClose}>
                {readOnly ? "Đóng" : "Hủy"}
              </button>
              {!readOnly && (
                <button className="btn-primary" type="submit" disabled={saving || !title.trim()}>
                  {saving ? "Đang lưu…" : "Lưu thay đổi"}
                </button>
              )}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
