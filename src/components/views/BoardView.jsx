import React, { useMemo, useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import BoardCard from "../board/BoardCard";
import InsightsPanel from "../insights/InsightsPanel";
import AddTaskInline from "../common/AddTaskInline";
import {
  getTodayDateString,
  getTomorrowDateString,
  isFutureDate,
  isPastDate,
  isToday,
} from "../../utils/dates";

export default function BoardView({
  tasks,
  showInsights,
  onCloseInsights,
  onToggle,
  onUpdate,
  onDelete,
  onEdit,
  onAdd,
  projects = [],
  activeProject = null,
  readOnly = false,
}) {
  const [activeAddColumn, setActiveAddColumn] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [openColMenu, setOpenColMenu] = useState(null);
  const [sortBy, setSortBy] = useState("default");

  const sortList = (list) => {
    if (sortBy === "priority") {
      return [...list].sort((a, b) => (a.priority || 4) - (b.priority || 4));
    }
    if (sortBy === "dueDate") {
      return [...list].sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    }
    return list;
  };

  const columns = useMemo(() => {
    const overdueAndToday = tasks.filter(
      (t) => !t.done && t.dueDate && (isToday(t.dueDate) || isPastDate(t.dueDate))
    );
    const noDate = tasks.filter((t) => !t.done && !t.dueDate);
    const upcoming = tasks.filter((t) => !t.done && t.dueDate && isFutureDate(t.dueDate));
    const done = tasks.filter((t) => t.done).slice(0, 12);

    return [
      { id: "todo", title: "Cần làm", tasks: sortList([...overdueAndToday, ...noDate]) },
      { id: "upcoming", title: "Sắp tới", tasks: sortList(upcoming) },
      { id: "done", title: "Đã xong", tasks: done },
    ];
  }, [tasks, sortBy]);

  async function handleDrop(e, colId) {
    e.preventDefault();
    setDragOverCol(null);
    if (readOnly) return;

    const taskId = e.dataTransfer.getData("text/plain");
    if (!taskId) return;
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    if (colId === "done") {
      if (!task.done) await onUpdate?.(taskId, { done: true });
      return;
    }

    if (colId === "upcoming") {
      const needsFutureDate = !task.dueDate || !isFutureDate(task.dueDate);
      const patch = { done: false };
      if (needsFutureDate) patch.dueDate = getTomorrowDateString();
      if (task.done || needsFutureDate) {
        await onUpdate?.(taskId, patch);
      }
      return;
    }

    if (colId === "todo") {
      const isCurrentlyFuture = Boolean(task.dueDate && isFutureDate(task.dueDate));
      const patch = { done: false };
      if (isCurrentlyFuture) patch.dueDate = getTodayDateString();
      if (task.done || isCurrentlyFuture) {
        await onUpdate?.(taskId, patch);
      }
    }
  }

  return (
    <div className="board-area">
      <div className="board-columns">
        {columns.map((col) => (
          <article
            key={col.id}
            className={`board-column ${dragOverCol === col.id ? "board-column-dragover" : ""}`}
            onDragOver={(e) => {
              if (readOnly) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOverCol !== col.id) setDragOverCol(col.id);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.id) setDragOverCol(null);
            }}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="col-header">
              <h3>
                {col.title}
                <span className="col-count">{col.tasks.length}</span>
              </h3>
              <div style={{ position: "relative" }}>
                <button
                  className="icon-btn col-more"
                  type="button"
                  aria-label="Tùy chọn cột"
                  onClick={() => setOpenColMenu((cur) => (cur === col.id ? null : col.id))}
                >
                  <MoreHorizontal size={15} />
                </button>
                {openColMenu === col.id && (
                  <div className="col-menu-popover">
                    <button
                      type="button"
                      className={`sidebar-popover-item ${sortBy === "default" ? "active" : ""}`}
                      onClick={() => { setSortBy("default"); setOpenColMenu(null); }}
                    >
                      Mặc định
                    </button>
                    <button
                      type="button"
                      className={`sidebar-popover-item ${sortBy === "priority" ? "active" : ""}`}
                      onClick={() => { setSortBy("priority"); setOpenColMenu(null); }}
                    >
                      Sắp theo ưu tiên
                    </button>
                    <button
                      type="button"
                      className={`sidebar-popover-item ${sortBy === "dueDate" ? "active" : ""}`}
                      onClick={() => { setSortBy("dueDate"); setOpenColMenu(null); }}
                    >
                      Sắp theo hạn chót
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="column-cards">
              {col.tasks.map((task) => (
                <BoardCard
                  key={task._id}
                  task={task}
                  onToggle={onToggle}
                  onDelete={onDelete}
                  onEdit={onEdit}
                  readOnly={readOnly}
                />
              ))}
              {col.id !== "done" && !readOnly && (
                activeAddColumn === col.id ? (
                  <AddTaskInline
                    defaultProject={activeProject ? activeProject.name : "Inbox"}
                    defaultProjectId={activeProject ? activeProject._id : ""}
                    defaultDueDate={col.id === "upcoming" ? getTomorrowDateString() : ""}
                    lockProject={Boolean(activeProject)}
                    projects={projects}
                    onAdd={async (data) => {
                      if (onAdd) {
                        const finalData =
                          col.id === "upcoming" && !data.dueDate
                            ? { ...data, dueDate: getTomorrowDateString() }
                            : data;
                        await onAdd(finalData);
                      }
                      setActiveAddColumn(null);
                    }}
                    onCancel={() => setActiveAddColumn(null)}
                  />
                ) : (
                  <button
                    className="ghost-add"
                    type="button"
                    onClick={() => setActiveAddColumn(col.id)}
                  >
                    <Plus size={13} /> Thêm công việc
                  </button>
                )
              )}
            </div>
          </article>
        ))}
      </div>

      {showInsights && (
        <InsightsPanel
          tasks={tasks}
          activeProject={activeProject}
          onClose={onCloseInsights}
        />
      )}
    </div>
  );
}
