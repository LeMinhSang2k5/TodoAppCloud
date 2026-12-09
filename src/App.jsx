import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clearAuth, loadSavedAuth, saveAuth, setUnauthorizedHandler } from "./api/client";
import AuthGate from "./components/auth/AuthGate";
import AddTaskInline from "./components/common/AddTaskInline";
import ToastContainer from "./components/common/Toast";
import HomePage from "./components/landing/HomePage";
import Sidebar from "./components/layout/Sidebar";
import TopBar from "./components/layout/TopBar";
import ViewTabs from "./components/layout/ViewTabs";
import ConfirmModal from "./components/modals/ConfirmModal";
import FolderModal from "./components/modals/FolderModal";
import ProjectModal from "./components/modals/ProjectModal";
import SearchModal from "./components/modals/SearchModal";
import SettingsModal from "./components/modals/SettingsModal";
import ShareProjectModal from "./components/modals/ShareProjectModal";
import ShortcutsModal from "./components/modals/ShortcutsModal";
import TaskDetailModal from "./components/modals/TaskDetailModal";
import InsightsPanel from "./components/insights/InsightsPanel";
import AllTasksView from "./components/views/AllTasksView";
import BoardView from "./components/views/BoardView";
import CalendarView from "./components/views/CalendarView";
import CompletedView from "./components/views/CompletedView";
import FiltersView from "./components/views/FiltersView";
import InboxView from "./components/views/InboxView";
import TodayView from "./components/views/TodayView";
import UpcomingView from "./components/views/UpcomingView";
import { useFolders } from "./hooks/useFolders";
import { useProjects } from "./hooks/useProjects";
import { useSettings } from "./hooks/useSettings";
import { useTasks } from "./hooks/useTasks";
import { isToday } from "./utils/dates";

const VIEW_TITLES = {
  inbox: "Hộp thư đến",
  today: "Hôm nay",
  upcoming: "Sắp tới",
  filters: "Bộ lọc & Nhãn",
  completed: "Đã hoàn thành",
  all: "Tất cả công việc",
};

function readProjectIdFromUrl() {
  if (typeof window === "undefined") return null;
  const match = window.location.pathname.match(/^\/projects\/([a-fA-F0-9]{24})\/?$/);
  return match ? match[1] : null;
}

function syncProjectUrl(projectId) {
  if (typeof window === "undefined") return;
  const target = projectId ? `/projects/${projectId}` : "/";
  if (window.location.pathname !== target) {
    window.history.replaceState(null, "", target);
  }
}

export default function App() {
  const [publicView, setPublicView] = useState("home");
  const [authInitialStep, setAuthInitialStep] = useState("login");
  const [user, setUser] = useState(null);
  const [isAuthenticated, setAuthenticated] = useState(false);
  const [homeViewApplied, setHomeViewApplied] = useState(false);
  const [pendingProjectId, setPendingProjectId] = useState(() => readProjectIdFromUrl());

  const [activeView, setActiveView] = useState("inbox");
  const [viewMode, setViewMode] = useState("list");
  const [showInsights, setShowInsights] = useState(false);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const [activeSettingTab, setActiveSettingTab] = useState("productivity");
  const [activeProjectId, setActiveProjectId] = useState(null);

  const [projectModal, setProjectModal] = useState({
    open: false,
    type: "personal",
    folderId: null,
    editingProject: null,
  });
  const [folderModal, setFolderModal] = useState({
    open: false,
    type: "personal",
    editingFolder: null,
  });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false });
  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message, { type = "success", actionLabel, onAction, duration = 3500 } = {}) => {
    const id = ++toastCounter.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, type, actionLabel, onAction }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  useEffect(() => {
    const saved = loadSavedAuth();
    if (saved) {
      setUser(saved.user);
      setAuthenticated(true);
    }
  }, []);

  // Auto-logout cleanly when JWT expires (HTTP 401)
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setAuthenticated(false);
      setPublicView("auth");
      setAuthInitialStep("login");
      setActiveProjectId(null);
      setHomeViewApplied(false);
      pushToast("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", { type: "error", duration: 5000 });
    });
    return () => setUnauthorizedHandler(null);
  }, [pushToast]);

  const {
    settings,
    account,
    loading: settingsLoading,
    saving: settingsSaving,
    error: settingsError,
    saveSettings,
    saveAccount,
    exportBackup,
  } = useSettings(isAuthenticated);

  const {
    tasks,
    loading,
    error,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    reload: reloadTasks,
  } = useTasks(isAuthenticated, { addToBottom: settings.quickAdd.addToBottom });

  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    reload: reloadProjects,
  } = useProjects(isAuthenticated);

  const {
    folders,
    addFolder,
    updateFolder,
    deleteFolder,
  } = useFolders(isAuthenticated);

  useEffect(() => {
    if (account.name && account.email) {
      setUser((prev) => (prev ? { ...prev, name: account.name, email: account.email } : prev));
    }
  }, [account.name, account.email]);

  useEffect(() => {
    if (isAuthenticated && !homeViewApplied && !pendingProjectId && settings.general.homeView) {
      setActiveView(settings.general.homeView);
      setHomeViewApplied(true);
    }
  }, [isAuthenticated, homeViewApplied, pendingProjectId, settings.general.homeView]);

  // Apply deep link /projects/:id after projects load
  useEffect(() => {
    if (!isAuthenticated || !pendingProjectId || projects.length === 0) return;
    const match = projects.find((p) => p._id === pendingProjectId);
    if (match) {
      setActiveProjectId(match._id);
      setActiveView("inbox");
      setViewMode(match.view || "list");
      setHomeViewApplied(true);
    }
    setPendingProjectId(null);
  }, [isAuthenticated, pendingProjectId, projects]);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", settings.theme.reduceMotion);
  }, [settings.theme.reduceMotion]);

  // Global keyboard shortcuts (Cmd/Ctrl+K for search, Q for Quick Add, Escape to close)
  useEffect(() => {
    if (!isAuthenticated) return;
    function handleKeyDown(e) {
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (e.key === "Escape") {
        setQuickAddOpen(false);
        setSearchOpen(false);
        setHelpOpen(false);
        setEditingTask(null);
        return;
      }

      if (!isTyping && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "q") {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthenticated]);

  const getTaskProjectId = (task) => {
    if (!task?.projectId) return "";
    if (typeof task.projectId === "string") return task.projectId;
    if (typeof task.projectId === "object" && task.projectId._id) return String(task.projectId._id);
    return String(task.projectId);
  };

  const activeProject = useMemo(
    () => (activeProjectId ? projects.find((p) => p._id === activeProjectId) : null),
    [projects, activeProjectId]
  );

  const activeProjectReadOnly = Boolean(activeProject && activeProject.accessRole === "viewer");
  const userInitial = user?.name?.[0]?.toUpperCase() || "U";

  const scopedTasks = useMemo(() => {
    if (!activeProjectId || !activeProject) return tasks;
    return tasks.filter((t) => {
      const pid = getTaskProjectId(t);
      if (pid) return pid === activeProjectId;
      return t.project === activeProject.name;
    });
  }, [tasks, activeProjectId, activeProject]);

  const inboxCount = useMemo(
    () => tasks.filter((t) => !t.done && (t.project === "Inbox" || !t.project)).length,
    [tasks]
  );

  const todayCount = useMemo(
    () => tasks.filter((t) => !t.done && t.dueDate && isToday(t.dueDate)).length,
    [tasks]
  );

  const handleAddTask = useCallback(async (taskData) => {
    const payload = { ...taskData };
    if (settings.quickAdd.defaultToInbox && !payload.projectId) {
      payload.project = payload.project || "Inbox";
    }
    const created = await addTask(payload);
    pushToast("Đã thêm công việc mới");
    return created;
  }, [addTask, settings.quickAdd.defaultToInbox, pushToast]);

  const handleToggleTask = useCallback(async (id) => {
    try {
      const result = await toggleTask(id);
      if (result?.nextTask) {
        pushToast("Đã hoàn thành và tự động tạo lần lặp tiếp theo", { type: "info" });
      }
    } catch (err) {
      pushToast(err?.message || "Không thể cập nhật trạng thái", { type: "error" });
    }
  }, [toggleTask, pushToast]);

  const handleUpdateTask = useCallback(async (id, data) => {
    try {
      const result = await updateTask(id, data);
      if (result?.nextTask) {
        pushToast("Đã lưu và tạo lịch lặp tiếp theo", { type: "info" });
      } else {
        pushToast("Đã cập nhật công việc");
      }
      return result;
    } catch (err) {
      pushToast(err?.message || "Không thể cập nhật công việc", { type: "error" });
      throw err;
    }
  }, [updateTask, pushToast]);

  const handleDeleteTask = useCallback(async (id) => {
    try {
      const removed = await deleteTask(id);
      pushToast("Đã xóa công việc", {
        type: "info",
        duration: 5000,
        actionLabel: removed ? "Hoàn tác" : undefined,
        onAction: removed
          ? async () => {
              try {
                await addTask({
                  title: removed.title,
                  note: removed.note,
                  project: removed.project,
                  projectId: getTaskProjectId(removed) || null,
                  labels: removed.labels,
                  subtasks: removed.subtasks,
                  recurrence: removed.recurrence,
                  priority: removed.priority,
                  dueDate: removed.dueDate,
                  dueTime: removed.dueTime,
                });
                pushToast("Đã khôi phục công việc");
              } catch {
                pushToast("Không thể khôi phục công việc", { type: "error" });
              }
            }
          : undefined,
      });
    } catch (err) {
      pushToast(err?.message || "Không thể xóa công việc", { type: "error" });
    }
  }, [deleteTask, addTask, pushToast]);

  const handleSaveSettings = useCallback(async ({ settings: draft, account: accountDraft }) => {
    await saveSettings(draft);

    const accountChanged =
      accountDraft.name !== account.name ||
      accountDraft.email !== account.email ||
      Boolean(accountDraft.newPassword);

    if (accountChanged) {
      const payload = {
        name: accountDraft.name,
        email: accountDraft.email,
      };
      if (accountDraft.newPassword) {
        payload.currentPassword = accountDraft.currentPassword;
        payload.newPassword = accountDraft.newPassword;
      }
      const updatedUser = await saveAccount(payload);
      setUser(updatedUser);
    }

    if (draft.notifications.desktop && typeof Notification !== "undefined") {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    }

    if (draft.general.homeView) {
      setActiveView(draft.general.homeView);
    }
  }, [saveSettings, saveAccount, account.name, account.email]);

  function handleAuthenticated(authData) {
    saveAuth(authData);
    setUser(authData.user);
    setAuthenticated(true);
    setHomeViewApplied(false);
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setAuthenticated(false);
    setActiveProjectId(null);
    syncProjectUrl(null);
    setPublicView("home");
    setHomeViewApplied(false);
  }

  function handleProjectSelect(projectId) {
    if (!projectId || activeProjectId === projectId) {
      setActiveProjectId(null);
      syncProjectUrl(null);
      setActiveView("all");
      setViewMode("list");
      return;
    }
    setActiveProjectId(projectId);
    syncProjectUrl(projectId);
    const p = projects.find((pr) => pr._id === projectId);
    setActiveView("inbox");
    setViewMode(p?.view || "list");
  }

  function handleNavChange(view) {
    setActiveProjectId(null);
    syncProjectUrl(null);
    setActiveView(view);
    if (view !== "inbox") setViewMode("list");
  }

  function requestDeleteProject(project) {
    const projectObj = typeof project === "string" ? projects.find((p) => p._id === project) : project;
    if (!projectObj) return;
    const count = tasks.filter((t) => getTaskProjectId(t) === projectObj._id).length;
    setConfirmDialog({
      open: true,
      title: `Xóa dự án "${projectObj.name}"?`,
      description:
        count > 0
          ? `Thao tác này sẽ xóa vĩnh viễn dự án và toàn bộ ${count} công việc bên trong.`
          : "Dự án này sẽ bị xóa vĩnh viễn và không thể hoàn tác.",
      confirmLabel: "Xóa dự án",
      danger: true,
      onConfirm: async () => {
        await deleteProject(projectObj._id);
        if (activeProjectId === projectObj._id) {
          setActiveProjectId(null);
          syncProjectUrl(null);
          setActiveView("inbox");
        }
        await reloadTasks();
        pushToast(`Đã xóa dự án "${projectObj.name}"`, { type: "info" });
      },
    });
  }

  function requestDeleteFolder(folder) {
    const folderObj = typeof folder === "string" ? folders.find((f) => f._id === folder) : folder;
    if (!folderObj) return;
    setConfirmDialog({
      open: true,
      title: `Xóa thư mục "${folderObj.name}"?`,
      description: "Các dự án bên trong thư mục này sẽ được giữ lại và đưa ra ngoài danh sách chính.",
      confirmLabel: "Xóa thư mục",
      danger: true,
      onConfirm: async () => {
        await deleteFolder(folderObj._id);
        await reloadProjects();
        pushToast(`Đã xóa thư mục "${folderObj.name}"`, { type: "info" });
      },
    });
  }

  async function handleAddProject(data) {
    await addProject(data);
    pushToast(`Đã tạo dự án "${data.name}"`);
  }

  async function handleEditProject(id, data) {
    await updateProject(id, data);
    await reloadTasks();
    pushToast("Đã cập nhật dự án");
  }

  async function handleAddFolder(data) {
    await addFolder(data);
    pushToast(`Đã tạo thư mục "${data.name}"`);
  }

  async function handleEditFolder(id, data) {
    await updateFolder(id, data);
    pushToast("Đã cập nhật thư mục");
  }

  function handleOpenShare() {
    if (activeProject) {
      setShareModalOpen(true);
      return;
    }
    setActiveSettingTab("wsPeople");
    setSettingsOpen(true);
  }

  function isTaskReadOnly(task) {
    if (!task) return false;
    const pid = getTaskProjectId(task);
    if (!pid) return false;
    const proj = projects.find((p) => p._id === pid);
    return proj?.accessRole === "viewer";
  }

  if (!isAuthenticated) {
    if (publicView === "home") {
      return (
        <>
          <HomePage
            onLogin={() => { setAuthInitialStep("login"); setPublicView("auth"); }}
            onStartForFree={() => { setAuthInitialStep("register"); setPublicView("auth"); }}
          />
          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      );
    }
    return (
      <>
        <AuthGate
          initialStep={authInitialStep}
          onBackHome={() => setPublicView("home")}
          onAuthenticated={handleAuthenticated}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const taskProps = {
    tasks: scopedTasks,
    loading,
    error,
    onToggle: handleToggleTask,
    onDelete: handleDeleteTask,
    onEdit: setEditingTask,
    onAdd: handleAddTask,
    projects,
    activeProject,
    userInitial,
    readOnly: activeProjectReadOnly,
  };

  const currentTitle = activeProject
    ? `${activeProject.name} · ${VIEW_TITLES[activeView] || "Hộp thư đến"}`
    : (VIEW_TITLES[activeView] || "Hộp thư đến");

  function renderWithInsights(view) {
    if (!showInsights) return view;
    return (
      <div className="content-insights-layout">
        {view}
        <InsightsPanel
          tasks={scopedTasks}
          activeProject={activeProject}
          onClose={() => setShowInsights(false)}
        />
      </div>
    );
  }

  function renderView() {
    if (viewMode === "board") {
      return (
        <BoardView
          tasks={scopedTasks}
          showInsights={showInsights}
          onCloseInsights={() => setShowInsights(false)}
          onToggle={handleToggleTask}
          onUpdate={handleUpdateTask}
          onDelete={handleDeleteTask}
          onEdit={setEditingTask}
          onAdd={handleAddTask}
          projects={projects}
          activeProject={activeProject}
          readOnly={activeProjectReadOnly}
        />
      );
    }
    if (viewMode === "calendar") {
      return renderWithInsights(
        <CalendarView
          tasks={scopedTasks}
          onToggle={handleToggleTask}
          onEdit={setEditingTask}
          onAdd={handleAddTask}
          projects={projects}
          activeProject={activeProject}
          readOnly={activeProjectReadOnly}
          weekStartsOn={settings.calendars.weekStartsOn}
          showWeekends={settings.calendars.showWeekends}
        />
      );
    }

    let view;
    switch (activeView) {
      case "inbox":
        view = (
          <InboxView
            {...taskProps}
            projectMode={Boolean(activeProject)}
            projectName={activeProject?.name || ""}
            projectId={activeProject?._id || ""}
          />
        );
        break;
      case "today": view = <TodayView {...taskProps} />; break;
      case "upcoming":
        view = (
          <UpcomingView
            {...taskProps}
            weekStartsOn={settings.calendars.weekStartsOn}
            showWeekends={settings.calendars.showWeekends}
          />
        );
        break;
      case "filters": view = <FiltersView {...taskProps} />; break;
      case "completed": view = <CompletedView {...taskProps} />; break;
      case "all": view = <AllTasksView {...taskProps} />; break;
      default: view = <InboxView {...taskProps} />; break;
    }
    return renderWithInsights(view);
  }

  return (
    <div className={`app-shell ${settings.sidebar.compactMode ? "sidebar-compact" : ""}`}>
      <Sidebar
        activeView={activeView}
        onNavChange={handleNavChange}
        viewMode={viewMode}
        onChangeView={setViewMode}
        inboxCount={settings.sidebar.showTaskCounts ? inboxCount : 0}
        todayCount={settings.sidebar.showTaskCounts ? todayCount : 0}
        user={user}
        onLogout={handleLogout}
        tasks={tasks}
        projects={projects}
        folders={folders}
        workspaceName={settings.workspace.name}
        onAddProjectClick={(type, folderId) =>
          setProjectModal({ open: true, type: type || "personal", folderId: folderId || null, editingProject: null })
        }
        onEditProjectClick={(project) =>
          setProjectModal({ open: true, type: project.type || "personal", folderId: project.folderId || null, editingProject: project })
        }
        onAddFolderClick={(type) =>
          setFolderModal({ open: true, type: type || "personal", editingFolder: null })
        }
        onEditFolderClick={(folder) =>
          setFolderModal({ open: true, type: folder.type || "personal", editingFolder: folder })
        }
        onDeleteProject={requestDeleteProject}
        onDeleteFolder={requestDeleteFolder}
        activeProjectId={activeProjectId}
        onProjectSelect={handleProjectSelect}
        onAddTaskClick={() => setQuickAddOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSettingsTab={(tab) => {
          setActiveSettingTab(tab);
          setSettingsOpen(true);
        }}
      />

      <main className="content">
        <TopBar
          title={currentTitle}
          activeProject={activeProject}
          showInsights={showInsights}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenShare={handleOpenShare}
          onEditProject={(project) =>
            setProjectModal({ open: true, type: project.type || "personal", folderId: project.folderId || null, editingProject: project })
          }
          onToggleInsights={() => setShowInsights((v) => !v)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <ViewTabs viewMode={viewMode} onChangeView={setViewMode} />
        {renderView()}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        activeTab={activeSettingTab}
        onSelectTab={setActiveSettingTab}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        account={account}
        loading={settingsLoading}
        saving={settingsSaving}
        error={settingsError}
        onSave={handleSaveSettings}
        onExport={exportBackup}
      />

      <ProjectModal
        isOpen={projectModal.open}
        onClose={() => setProjectModal((s) => ({ ...s, open: false, editingProject: null }))}
        onAdd={handleAddProject}
        onEdit={handleEditProject}
        editingProject={projectModal.editingProject}
        folders={folders}
        defaultType={projectModal.type}
        defaultFolderId={projectModal.folderId || ""}
      />

      <FolderModal
        isOpen={folderModal.open}
        onClose={() => setFolderModal((s) => ({ ...s, open: false, editingFolder: null }))}
        onAdd={handleAddFolder}
        onEdit={handleEditFolder}
        editingFolder={folderModal.editingFolder}
        defaultType={folderModal.type}
      />

      <ShareProjectModal
        isOpen={shareModalOpen}
        project={activeProject}
        onClose={() => setShareModalOpen(false)}
        onUpdate={updateProject}
      />

      <TaskDetailModal
        isOpen={Boolean(editingTask)}
        task={editingTask}
        projects={projects}
        readOnly={isTaskReadOnly(editingTask)}
        onClose={() => setEditingTask(null)}
        onSave={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      <SearchModal
        isOpen={searchOpen}
        tasks={tasks}
        projects={projects}
        onClose={() => setSearchOpen(false)}
        onSelectTask={(task) => setEditingTask(task)}
        onSelectProject={(projectId) => handleProjectSelect(projectId)}
      />

      <ShortcutsModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />

      <ConfirmModal
        isOpen={confirmDialog.open}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmLabel={confirmDialog.confirmLabel}
        danger={confirmDialog.danger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog({ open: false })}
      />

      {quickAddOpen && (
        <div className="overlay" role="presentation" onClick={() => setQuickAddOpen(false)}>
          <section
            className="modal quick-add-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Thêm công việc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Thêm công việc</h3>
            </div>
            <AddTaskInline
              defaultProject={!activeProjectReadOnly ? (activeProject?.name || "Inbox") : "Inbox"}
              defaultProjectId={!activeProjectReadOnly ? (activeProject?._id || "") : ""}
              lockProject={Boolean(activeProject && !activeProjectReadOnly)}
              projects={projects}
              onAdd={async (data) => {
                await handleAddTask(data);
                setQuickAddOpen(false);
              }}
              onCancel={() => setQuickAddOpen(false)}
            />
          </section>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
