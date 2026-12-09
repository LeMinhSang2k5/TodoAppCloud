import React from "react";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { keys: ["⌘ / Ctrl", "K"], desc: "Mở tìm kiếm nhanh công việc & dự án" },
  { keys: ["Q"], desc: "Mở cửa sổ thêm nhanh công việc" },
  { keys: ["Esc"], desc: "Đóng hộp thoại đang mở" },
];

const TIPS = [
  "Nhấn trực tiếp vào công việc bất kỳ để chỉnh sửa mô tả, nhãn, việc con và lịch lặp lại.",
  "Trong chế độ Bảng (Kanban), bạn có thể kéo-thả thẻ giữa Cần làm, Sắp tới và Đã xong.",
  "Chia sẻ dự án qua email để đồng đội có thể xem hoặc cùng chỉnh sửa công việc theo phân quyền.",
];

export default function ShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <section
        className="modal project-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Phím tắt và hướng dẫn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Keyboard size={18} />
            <h3>Phím tắt &amp; Mẹo sử dụng</h3>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <div key={item.desc} className="shortcut-row">
              <span>{item.desc}</span>
              <span className="shortcut-keys">
                {item.keys.map((k) => (
                  <kbd key={k} className="kbd-badge">
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>

        <div className="shortcuts-tips">
          <p className="field-label field-label-tight">Mẹo nhanh</p>
          <ul>
            {TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>

        <div className="modal-footer">
          <button className="btn-primary" type="button" onClick={onClose}>
            Đã hiểu
          </button>
        </div>
      </section>
    </div>
  );
}
