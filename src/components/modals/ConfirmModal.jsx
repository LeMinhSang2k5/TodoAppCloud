import React, { useState } from "react";
import { AlertTriangle, X } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  title = "Xác nhận",
  description = "",
  confirmLabel = "Xóa",
  danger = true,
  onConfirm,
  onCancel,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm?.();
      onCancel?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="overlay" role="presentation" onClick={onCancel}>
      <section
        className="modal confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {danger && <AlertTriangle size={18} style={{ color: "var(--overdue)" }} />}
            <h3>{title}</h3>
          </div>
          <button className="icon-btn" type="button" onClick={onCancel} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <p className="confirm-modal-desc">{description}</p>
        <div className="modal-footer">
          <button type="button" onClick={onCancel} disabled={submitting}>
            Hủy
          </button>
          <button
            type="button"
            className={danger ? "btn-danger" : "btn-primary"}
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting ? "Đang xử lý…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
