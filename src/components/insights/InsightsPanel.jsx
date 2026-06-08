import React, { useMemo } from "react";
import { AlertTriangle, CheckCircle2, TrendingUp, Users, Zap, X } from "lucide-react";
import Avatar from "../common/Avatar";
import { isPastDate, isToday } from "../../utils/dates";

const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function startOfCurrentWeek() {
  const date = new Date();
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + offset);
  date.setHours(0, 0, 0, 0);
  return date;
}

function getWeekIndex(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return -1;
  return (date.getDay() + 6) % 7;
}

function getInitial(value) {
  return String(value || "U").trim()[0]?.toUpperCase() || "U";
}

function sortRiskTasks(a, b) {
  const aOverdue = a.dueDate && isPastDate(a.dueDate) && !isToday(a.dueDate);
  const bOverdue = b.dueDate && isPastDate(b.dueDate) && !isToday(b.dueDate);
  if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
  return (a.priority || 4) - (b.priority || 4);
}

export default function InsightsPanel({ tasks = [], activeProject = null, onClose }) {
  const metrics = useMemo(() => {
    const activeTasks = tasks.filter((task) => !task.done);
    const completedTasks = tasks.filter((task) => task.done);
    const overdueTasks = activeTasks.filter(
      (task) => task.dueDate && isPastDate(task.dueDate) && !isToday(task.dueDate)
    );
    const urgentOverdue = overdueTasks.filter((task) => Number(task.priority) === 1);
    const completionRate = tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

    const weekStart = startOfCurrentWeek();
    const weekBars = Array(7).fill(0);
    completedTasks.forEach((task) => {
      if (!task.completedAt) return;
      const completedAt = new Date(task.completedAt);
      if (Number.isNaN(completedAt.getTime()) || completedAt < weekStart) return;
      const index = getWeekIndex(completedAt);
      if (index >= 0) weekBars[index] += 1;
    });

    const riskTasks = [...activeTasks]
      .filter((task) => {
        const overdue = task.dueDate && isPastDate(task.dueDate) && !isToday(task.dueDate);
        return overdue || Number(task.priority) === 1;
      })
      .sort(sortRiskTasks)
      .slice(0, 3);

    let health = {
      className: "healthy",
      label: "Ổn định",
      icon: CheckCircle2,
      description: "Nhịp xử lý đang ổn. Không có việc P1 quá hạn trong phạm vi này.",
    };

    if (urgentOverdue.length > 0 || overdueTasks.length >= 3) {
      health = {
        className: "critical",
        label: "Nghiêm trọng",
        icon: AlertTriangle,
        description: `Có ${overdueTasks.length} việc quá hạn, trong đó ${urgentOverdue.length} việc P1 cần xử lý trước.`,
      };
    } else if (overdueTasks.length > 0 || activeTasks.length >= 10) {
      health = {
        className: "warning",
        label: "Cần chú ý",
        icon: AlertTriangle,
        description: overdueTasks.length
          ? `Có ${overdueTasks.length} việc quá hạn. Nên dọn các việc này trước khi thêm việc mới.`
          : "Khối lượng đang hoạt động khá dày. Nên ưu tiên lại trước khi nhận thêm việc.",
      };
    }

    return {
      activeTasks,
      completedTasks,
      overdueTasks,
      completionRate,
      weekBars,
      completedThisWeek: weekBars.reduce((sum, count) => sum + count, 0),
      riskTasks,
      health,
    };
  }, [tasks]);

  const sharedWith = Array.isArray(activeProject?.sharedWith) ? activeProject.sharedWith : [];
  const collaborators = [
    { label: "Bạn", detail: "Chủ dự án", color: "#58bbb3" },
    ...sharedWith.slice(0, 4).map((member, index) => ({
      label: member.email,
      detail: member.role === "editor" ? "Có thể sửa" : "Chỉ xem",
      color: ["#eb8909", "#7b68ee", "#3aab7b", "#4a9fe5"][index % 4],
    })),
  ];
  const maxWeekCount = Math.max(...metrics.weekBars, 1);
  const HealthIcon = metrics.health.icon;

  return (
    <aside className="insights-panel">
      <div className="insights-header">
        <span className="insights-title">
          <Zap size={14} /> Phân tích
        </span>
        <button className="icon-btn" onClick={onClose} aria-label="Đóng phân tích">
          <X size={14} />
        </button>
      </div>

      <div className="insights-section">
        <p className="insights-label">Tình trạng</p>
        <span className={`health-badge ${metrics.health.className}`}>
          <HealthIcon size={12} /> {metrics.health.label}
        </span>
        <p className="insights-desc">{metrics.health.description}</p>
        <p className="insights-updated">Cập nhật từ dữ liệu hiện tại</p>
      </div>

      <div className="insights-section">
        <p className="insights-label">Có rủi ro</p>
        {metrics.riskTasks.length > 0 ? (
          <div className="risk-list">
            {metrics.riskTasks.map((task) => (
              <div key={task._id} className="at-risk-item">
                <span className="overdue-dot" />
                <span>{task.title}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="settings-field-desc">Không có việc quá hạn hoặc P1 đang mở.</p>
        )}
      </div>

      <div className="insights-section">
        <p className="insights-label">Tiến độ</p>
        <div className="progress-row">
          <TrendingUp size={12} />
          <span className="progress-pct">{metrics.completionRate}%</span>
        </div>
        <div className="progress-bar-wrap">
          <div className="progress-bar-fill" style={{ width: `${metrics.completionRate}%` }} />
        </div>
        <div className="progress-markers">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
        <p className="progress-stats">
          <span className="stat-dot completed" /> {metrics.completedTasks.length} đã hoàn thành <span className="stat-gap" />
          <span className="stat-dot active" /> {metrics.activeTasks.length} đang hoạt động
        </p>
      </div>

      <div className="insights-section">
        <p className="insights-label">Hoàn thành</p>
        <p className="insights-week">Tuần này: {metrics.completedThisWeek}</p>
        <div className="week-chart">
          {metrics.weekBars.map((count, index) => (
            <div key={WEEK_DAYS[index]} className="week-col">
              <div
                className="week-bar"
                style={{
                  height: count ? `${Math.max(4, (count / maxWeekCount) * 38)}px` : "2px",
                  opacity: count ? 1 : 0.22,
                }}
              />
              <span className="week-day">{WEEK_DAYS[index]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="insights-section">
        <p className="insights-label">Cộng tác</p>
        <div className="assigned-row">
          <Users size={12} /> {collaborators.length} người
        </div>
        <div className="assignee-bars">
          {collaborators.map((member, index) => (
            <div key={`${member.label}-${index}`} className="assignee-bar-row">
              <Avatar initial={getInitial(member.label)} color={member.color} size={20} />
              <div
                className="assignee-bar"
                style={{
                  width: `${Math.max(45, 100 - index * 14)}%`,
                  background: member.color,
                }}
              />
              <span title={member.label}>{member.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
