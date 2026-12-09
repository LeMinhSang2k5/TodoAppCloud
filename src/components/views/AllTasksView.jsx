import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import TaskItem from "../common/TaskItem";
import AddTaskInline from "../common/AddTaskInline";

export default function AllTasksView({
  tasks,
  loading,
  error,
  onToggle,
  onDelete,
  onEdit,
  onAdd,
  projects = [],
  userInitial = "U",
}) {
  const [showAdd, setShowAdd] = useState(false);
  const activeTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);

  return (
    <div className="list-area">
      <section className="today-view">
        <div className="list-header">
          <h2>Tất cả công việc</h2>
          <span className="task-count">
            {activeTasks.length} công việc
          </span>
        </div>

        {loading && <p className="data-state">Đang tải công việc...</p>}
        {!loading && error && <p className="data-state warning">{error}</p>}

        <div className="task-list">
          {activeTasks.map((t) => (
            <TaskItem
              key={t._id}
              task={t}
              onToggle={onToggle}
              onDelete={onDelete}
              onEdit={onEdit}
              userInitial={userInitial}
            />
          ))}
          {!loading && !error && activeTasks.length === 0 && (
            <p className="view-empty-state">Chưa có công việc nào đang hoạt động.</p>
          )}
        </div>

        {showAdd ? (
          <AddTaskInline
            defaultProject="Inbox"
            defaultProjectId=""
            projects={projects}
            onAdd={async (data) => {
              await onAdd(data);
              setShowAdd(false);
            }}
            onCancel={() => setShowAdd(false)}
          />
        ) : (
          <button className="ghost-add-task" type="button" onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Thêm công việc
          </button>
        )}
      </section>
    </div>
  );
}
