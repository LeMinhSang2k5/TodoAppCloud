import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import AddTaskInline from "../common/AddTaskInline";
import { parseLocalDate, toLocalDateString } from "../../utils/dates";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const MONTH_NAMES = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
  "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

function startOfWeek(date, weekStartsOn = "monday") {
  const d = new Date(date);
  const day = d.getDay();
  if (weekStartsOn === "monday") {
    const offset = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + offset);
  } else {
    d.setDate(d.getDate() - day);
  }
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function minutesFromMidnight(timeStr) {
  if (!timeStr) return null;
  const startPart = String(timeStr).split("-")[0].trim();
  const [h, m] = startPart.split(":").map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (m || 0);
}

const TASK_COLORS = [
  "#4a9fe5", "#3aab7b", "#e44332", "#7b68ee",
  "#eb8909", "#009688", "#e91e63", "#246fe0",
];
function taskColor(idx) { return TASK_COLORS[idx % TASK_COLORS.length]; }

export default function UpcomingView({
  tasks,
  loading,
  error,
  onToggle,
  onEdit,
  onAdd,
  projects = [],
  activeProject = null,
  readOnly = false,
  weekStartsOn = "monday",
  showWeekends = true,
}) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today, weekStartsOn));
  const [monthCursor, setMonthCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [addingDay, setAddingDay] = useState(null);
  const [viewLayout, setViewLayout] = useState("week"); // week | month
  const scrollRef = useRef(null);

  const days = useMemo(() => {
    const all = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    if (showWeekends) return all;
    return all.filter((d) => d.getDay() !== 0 && d.getDay() !== 6);
  }, [weekStart, showWeekends]);

  const monthGridDays = useMemo(() => {
    const firstOfMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
    const gridStart = startOfWeek(firstOfMonth, weekStartsOn);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [monthCursor, weekStartsOn]);

  const monthDayHeaders = useMemo(() => {
    return weekStartsOn === "monday"
      ? ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
      : ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  }, [weekStartsOn]);

  useEffect(() => {
    setWeekStart(startOfWeek(today, weekStartsOn));
  }, [weekStartsOn, today]);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowDayIdx = days.findIndex((d) => isSameDay(d, now));

  const tasksByDateKey = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      const d = parseLocalDate(t.dueDate);
      if (!d) return;
      const key = toLocalDateString(d);
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [tasks]);

  const { allDayTasks, timedTasks } = useMemo(() => {
    const allDay = {};
    const timed = {};
    days.forEach((d) => {
      const key = toLocalDateString(d);
      allDay[key] = [];
      timed[key] = [];
    });
    tasks.forEach((t) => {
      const d = parseLocalDate(t.dueDate);
      if (!d) return;
      const key = toLocalDateString(d);
      if (!(key in allDay)) return;
      if (t.dueTime && minutesFromMidnight(t.dueTime) !== null) {
        timed[key].push(t);
      } else {
        allDay[key].push(t);
      }
    });
    return { allDayTasks: allDay, timedTasks: timed };
  }, [tasks, days]);

  function prevPeriod() {
    if (viewLayout === "month") {
      setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
    } else {
      setWeekStart((w) => addDays(w, -7));
    }
  }

  function nextPeriod() {
    if (viewLayout === "month") {
      setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
    } else {
      setWeekStart((w) => addDays(w, 7));
    }
  }

  function goToday() {
    setWeekStart(startOfWeek(today, weekStartsOn));
    setMonthCursor(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  const headerLabel = useMemo(() => {
    if (viewLayout === "month") {
      return `${MONTH_NAMES[monthCursor.getMonth()]} ${monthCursor.getFullYear()}`;
    }
    const months = new Set(days.map((d) => d.getMonth()));
    const years = new Set(days.map((d) => d.getFullYear()));
    const yearStr = [...years].join(" – ");
    if (months.size === 1) return `${MONTH_NAMES[[...months][0]]} ${yearStr}`;
    return [...months].map((m) => MONTH_NAMES[m]).join(" – ") + " " + yearStr;
  }, [days, monthCursor, viewLayout]);

  const HOUR_HEIGHT = 60;
  const dayCount = days.length || 7;

  return (
    <div className="cal-shell">
      <div className="cal-toolbar">
        <div className="cal-toolbar-left">
          <button className="cal-today-btn" onClick={goToday} type="button">Hôm nay</button>
          <button className="cal-nav-btn" onClick={prevPeriod} type="button" aria-label="Kỳ trước">
            <ChevronLeft size={16} />
          </button>
          <button className="cal-nav-btn" onClick={nextPeriod} type="button" aria-label="Kỳ sau">
            <ChevronRight size={16} />
          </button>
          <span className="cal-header-label">{headerLabel}</span>
        </div>
        <div className="cal-toolbar-right">
          <button
            className={`cal-layout-btn ${viewLayout === "week" ? "active" : ""}`}
            onClick={() => setViewLayout("week")}
            type="button"
          >Tuần</button>
          <button
            className={`cal-layout-btn ${viewLayout === "month" ? "active" : ""}`}
            onClick={() => setViewLayout("month")}
            type="button"
          >Tháng</button>
        </div>
      </div>

      {loading && <p className="data-state">Đang tải công việc…</p>}
      {!loading && error && <p className="data-state warning">{error}</p>}

      {addingDay && !readOnly && (
        <div className="cal-add-inline-wrap">
          <AddTaskInline
            defaultProject={activeProject?.name || "Inbox"}
            defaultProjectId={activeProject?._id || ""}
            defaultDueDate={addingDay}
            lockProject={Boolean(activeProject)}
            projects={projects}
            onAdd={async (data) => {
              await onAdd({ ...data, dueDate: data.dueDate || addingDay });
              setAddingDay(null);
            }}
            onCancel={() => setAddingDay(null)}
          />
        </div>
      )}

      {viewLayout === "month" ? (
        <div className="cal-month-wrap">
          <div className="cal-month-weekdays">
            {monthDayHeaders.map((label) => (
              <div key={label} className="cal-month-weekday">{label}</div>
            ))}
          </div>
          <div className="cal-month-grid">
            {monthGridDays.map((day) => {
              const key = toLocalDateString(day);
              const isCurrentMonth = day.getMonth() === monthCursor.getMonth();
              const isT = isSameDay(day, today);
              const dayTasks = tasksByDateKey[key] || [];
              return (
                <div
                  key={key}
                  className={`cal-month-cell ${!isCurrentMonth ? "cal-month-outside" : ""} ${isT ? "cal-month-today" : ""}`}
                >
                  <div className="cal-month-cell-head">
                    <span className={`cal-day-num ${isT ? "cal-day-num-today" : ""}`}>
                      {day.getDate()}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        className="cal-month-add-btn"
                        title={`Thêm việc ngày ${key}`}
                        onClick={() => setAddingDay(key)}
                      >
                        <Plus size={11} />
                      </button>
                    )}
                  </div>
                  <div className="cal-month-tasks">
                    {dayTasks.slice(0, 3).map((t, ti) => (
                      <button
                        key={t._id}
                        type="button"
                        className={`cal-task-chip ${t.done ? "cal-task-chip-done" : ""}`}
                        style={{ background: taskColor(ti) }}
                        onClick={() => (onEdit ? onEdit(t) : !readOnly && onToggle?.(t._id))}
                        title={t.title}
                      >
                        {t.dueTime ? `${t.dueTime} · ` : ""}{t.title}
                      </button>
                    ))}
                    {dayTasks.length > 3 && (
                      <span className="cal-month-more">+{dayTasks.length - 3} việc nữa</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="cal-grid-wrap" ref={scrollRef}>
          <div className="cal-day-header-row">
            <div className="cal-time-gutter" />
            {days.map((day, i) => {
              const isT = isSameDay(day, today);
              return (
                <div key={i} className={`cal-day-header ${isT ? "cal-day-today" : ""}`}>
                  <span className="cal-day-name">{DAY_LABELS[day.getDay()]}</span>
                  <span className={`cal-day-num ${isT ? "cal-day-num-today" : ""}`}>{day.getDate()}</span>
                </div>
              );
            })}
          </div>

          <div className="cal-allday-row">
            <div className="cal-time-gutter cal-allday-label">Cả ngày</div>
            {days.map((day, i) => {
              const key = toLocalDateString(day);
              const dayAllTasks = allDayTasks[key] || [];
              return (
                <div key={i} className="cal-allday-cell">
                  {dayAllTasks.map((t, ti) => (
                    <button
                      key={t._id}
                      className={`cal-task-chip ${t.done ? "cal-task-chip-done" : ""}`}
                      style={{ background: taskColor(ti) }}
                      onClick={() => (onEdit ? onEdit(t) : !readOnly && onToggle?.(t._id))}
                      title={t.title}
                      type="button"
                    >
                      {t.title}
                    </button>
                  ))}
                  {!readOnly && (
                    <button
                      className="cal-add-in-day"
                      type="button"
                      title="Thêm công việc"
                      onClick={() => setAddingDay(toLocalDateString(day))}
                    >
                      <Plus size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="cal-time-grid" style={{ height: HOUR_HEIGHT * 24 }}>
            {HOURS.map((h) => (
              <div key={h} className="cal-hour-row" style={{ top: h * HOUR_HEIGHT, height: HOUR_HEIGHT }}>
                <div className="cal-time-gutter cal-time-label">
                  {h === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
                </div>
                {days.map((_, di) => (
                  <div key={di} className="cal-hour-cell" />
                ))}
              </div>
            ))}

            {nowDayIdx >= 0 && (
              <div
                className="cal-now-line"
                style={{
                  top: (nowMinutes / 60) * HOUR_HEIGHT,
                  left: `calc(var(--cal-gutter-w) + ${nowDayIdx} * (100% - var(--cal-gutter-w)) / ${dayCount})`,
                  width: `calc((100% - var(--cal-gutter-w)) / ${dayCount})`,
                }}
              />
            )}

            {days.map((day, di) => {
              const key = toLocalDateString(day);
              const tTasks = timedTasks[key] || [];
              return tTasks.map((t, ti) => {
                const mins = minutesFromMidnight(t.dueTime);
                if (mins === null) return null;
                const topPx = (mins / 60) * HOUR_HEIGHT;
                const colLeft = `calc(var(--cal-gutter-w) + ${di} * (100% - var(--cal-gutter-w)) / ${dayCount} + 2px)`;
                const colW = `calc((100% - var(--cal-gutter-w)) / ${dayCount} - 4px)`;
                return (
                  <button
                    key={t._id}
                    className={`cal-timed-chip ${t.done ? "cal-task-chip-done" : ""}`}
                    style={{
                      top: topPx,
                      left: colLeft,
                      width: colW,
                      background: taskColor(ti),
                      minHeight: HOUR_HEIGHT * 0.5,
                    }}
                    onClick={() => (onEdit ? onEdit(t) : !readOnly && onToggle?.(t._id))}
                    title={t.title}
                    type="button"
                  >
                    <span className="cal-timed-title">{t.title}</span>
                    <span className="cal-timed-time">{t.dueTime}</span>
                  </button>
                );
              });
            })}
          </div>
        </div>
      )}
    </div>
  );
}
