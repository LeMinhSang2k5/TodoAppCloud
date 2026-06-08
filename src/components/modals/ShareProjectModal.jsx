import React, { useEffect, useMemo, useState } from "react";
import { Copy, Mail, Shield, Trash2, UserPlus, X } from "lucide-react";

function normalizeMembers(members = []) {
  const seen = new Set();
  return members.reduce((list, member) => {
    const email = String(member?.email || "").trim().toLowerCase();
    if (!email || seen.has(email)) return list;
    seen.add(email);
    list.push({
      email,
      role: member?.role === "editor" ? "editor" : "viewer",
      status: member?.status === "accepted" ? "accepted" : "pending",
      invitedAt: member?.invitedAt || new Date().toISOString(),
    });
    return list;
  }, []);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function ShareProjectModal({ isOpen, project, onClose, onUpdate }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      setMembers(normalizeMembers(project?.sharedWith));
      setEmail("");
      setRole("viewer");
      setError("");
      setMessage("");
    }
  }, [isOpen, project]);

  const shareLink = useMemo(() => {
    if (!project?._id || typeof window === "undefined") return "";
    return `${window.location.origin}/projects/${project._id}`;
  }, [project?._id]);

  if (!isOpen || !project) return null;

  async function saveMembers(nextMembers, successMessage) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await onUpdate(project._id, { sharedWith: nextMembers });
      setMembers(nextMembers);
      setMessage(successMessage);
    } catch (err) {
      setError(err.message || "Không thể cập nhật chia sẻ");
    } finally {
      setSaving(false);
    }
  }

  async function addMember() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      setError("Email không hợp lệ");
      return;
    }
    if (members.some((member) => member.email === normalizedEmail)) {
      setError("Email này đã có trong danh sách chia sẻ");
      return;
    }

    const nextMembers = [
      {
        email: normalizedEmail,
        role,
        status: "pending",
        invitedAt: new Date().toISOString(),
      },
      ...members,
    ];
    await saveMembers(nextMembers, "Đã thêm lời mời chia sẻ");
    setEmail("");
    setRole("viewer");
  }

  async function updateRole(memberEmail, nextRole) {
    const nextMembers = members.map((member) =>
      member.email === memberEmail ? { ...member, role: nextRole } : member
    );
    await saveMembers(nextMembers, "Đã cập nhật quyền chia sẻ");
  }

  async function removeMember(memberEmail) {
    const nextMembers = members.filter((member) => member.email !== memberEmail);
    await saveMembers(nextMembers, "Đã xóa người được chia sẻ");
  }

  async function copyLink() {
    if (!shareLink) return;
    if (!navigator.clipboard) {
      setError("Trình duyệt chưa hỗ trợ sao chép tự động");
      return;
    }
    try {
      await navigator.clipboard.writeText(shareLink);
      setMessage("Đã sao chép liên kết dự án");
      setError("");
    } catch {
      setError("Trình duyệt chưa cho phép sao chép liên kết");
    }
  }

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <section
        className="modal share-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Chia sẻ dự án"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3>Chia sẻ dự án</h3>
            <p className="share-modal-subtitle">{project.name}</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="share-link-row">
          <div>
            <p className="share-section-title">Liên kết dự án</p>
            <p className="share-link-text">{shareLink}</p>
          </div>
          <button className="top-btn" type="button" onClick={copyLink}>
            <Copy size={14} /> Sao chép
          </button>
        </div>

        <div className="share-invite-row">
          <div className="share-email-field">
            <Mail size={14} />
            <input
              type="email"
              placeholder="email@congty.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addMember();
                }
              }}
            />
          </div>
          <select className="field-select share-role-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="viewer">Chỉ xem</option>
            <option value="editor">Có thể sửa</option>
          </select>
          <button className="btn-primary share-add-btn" type="button" onClick={addMember} disabled={saving}>
            <UserPlus size={14} /> Mời
          </button>
        </div>

        {error && <p className="settings-error-msg">{error}</p>}
        {message && <p className="settings-success-msg">{message}</p>}

        <div className="share-members">
          <p className="share-section-title">Người được chia sẻ</p>
          {members.length === 0 ? (
            <p className="settings-field-desc">Dự án này chưa được chia sẻ với ai.</p>
          ) : (
            <ul className="share-member-list">
              {members.map((member) => (
                <li key={member.email}>
                  <div className="share-member-main">
                    <span className="share-member-avatar">{member.email[0]?.toUpperCase()}</span>
                    <div>
                      <p>{member.email}</p>
                      <small>{member.status === "accepted" ? "Đã tham gia" : "Đang chờ"}</small>
                    </div>
                  </div>
                  <div className="share-member-actions">
                    <label>
                      <Shield size={13} />
                      <select
                        value={member.role}
                        onChange={(e) => updateRole(member.email, e.target.value)}
                        disabled={saving}
                      >
                        <option value="viewer">Chỉ xem</option>
                        <option value="editor">Có thể sửa</option>
                      </select>
                    </label>
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label={`Xóa ${member.email}`}
                      onClick={() => removeMember(member.email)}
                      disabled={saving}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
