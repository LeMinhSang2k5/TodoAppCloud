import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  FolderOpen,
  Globe,
  HelpCircle,
  Inbox,
  List,
  LayoutGrid,
  LogOut,
  Palette,
  Pencil,
  Plus,
  Search,
  Settings,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import Avatar from "../common/Avatar";
import { formatDate, isPastDate, isToday } from "../../utils/dates";

const NAV_ITEMS = [
  { id: "inbox", label: "Hộp thư đến", Icon: Inbox },
  { id: "today", label: "Hôm nay", Icon: Calendar },
  { id: "upcoming", label: "Sắp tới", Icon: Clock },
  { id: "filters", label: "Bộ lọc & Nhãn", Icon: Filter },
  { id: "completed", label: "Đã hoàn thành", Icon: CheckCircle2 },
];

/* ─── Small folder row in sidebar ─────────────────────────── */
function FolderRow({
  folder,
  projects,
  activeProjectId,
  onProjectSelect,
  onEditProject,
  onDeleteProject,
  onEditFolder,
  onDeleteFolder,
  onAddProjectInFolder,
}) {
  const [collapsed, setCollapsed] = useState(Boolean(folder.isCollapsed));
  const folderProjects = projects.filter(
    (p) => p.folderId && String(p.folderId?._id || p.folderId) === String(folder._id)
  );

  return (
    <div className="sb-folder">
      <div className="sb-folder-head" onClick={() => setCollapsed((v) => !v)}>
        <span className="sb-folder-arrow">
          {collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
        </span>
        <FolderOpen size={14} className="sb-folder-icon" />
        <span className="sb-folder-name">{folder.name}</span>
        <span className="sb-folder-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className="icon-btn"
            type="button"
            title="Thêm dự án vào thư mục"
            onClick={() => onAddProjectInFolder(folder._id, folder.type)}
          >
            <Plus size={12} />
          </button>
          {onEditFolder && (
            <button
              className="icon-btn"
              type="button"
              title="Sửa thư mục"
              onClick={() => onEditFolder(folder)}
            >
              <Pencil size={12} />
            </button>
          )}
          <button
            className="icon-btn"
            type="button"
            title="Xóa thư mục"
            onClick={() => onDeleteFolder(folder)}
          >
            <Trash2 size={12} />
          </button>
        </span>
      </div>

      {!collapsed && (
        <div className="sb-folder-children">
          {folderProjects.map((p) => (
            <ProjectRow
              key={p._id}
              project={p}
              activeProjectId={activeProjectId}
              onProjectSelect={onProjectSelect}
              onEditProject={onEditProject}
              onDeleteProject={onDeleteProject}
              indent
            />
          ))}
          {folderProjects.length === 0 && (
            <p className="sb-folder-empty">Chưa có dự án</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Single project row ───────────────────────────────────── */
function ProjectRow({
  project,
  activeProjectId,
  onProjectSelect,
  onEditProject,
  onDeleteProject,
  indent = false,
}) {
  const isActive = activeProjectId === project._id;
  const isOwner = !project.isSharedWithMe;

  return (
    <button
      className={`workspace-btn project-item-btn ${isActive ? "active" : ""} ${indent ? "project-item-indent" : ""}`}
      type="button"
      onClick={() => onProjectSelect?.(project._id)}
    >
      <span className="project-color-dot" style={{ background: project.colorHex || "#7b68ee" }} />
      <span className="project-item-name">{project.name}</span>
      {!isOwner && (
        <span className="shared-role-pill">
          {project.accessRole === "editor" ? "Sửa" : "Xem"}
        </span>
      )}
      {isOwner && onEditProject && (
        <span
          className="project-delete-icon"
          role="button"
          tabIndex={0}
          aria-label={`Sửa ${project.name}`}
          title="Chỉnh sửa dự án"
          onClick={(e) => {
            e.stopPropagation();
            onEditProject(project);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.stopPropagation();
              onEditProject(project);
            }
          }}
        >
          <Pencil size={12} />
        </span>
      )}
      {isOwner && onDeleteProject && (
        <span
          className="project-delete-icon"
          role="button"
          tabIndex={0}
          aria-label={`Xóa ${project.name}`}
          title="Xóa dự án"
          onClick={(e) => {
            e.stopPropagation();
            onDeleteProject(project);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.stopPropagation();
              onDeleteProject(project);
            }
          }}
        >
          <Trash2 size={13} />
        </span>
      )}
    </button>
  );
}

/* ─── Section (Personal or Team) ──────────────────────────── */
function ProjectSection({
  label,
  Icon,
  projects,
  folders,
  activeProjectId,
  onProjectSelect,
  onEditProject,
  onDeleteProject,
  onEditFolder,
  onDeleteFolder,
  onAddProject,
  onAddFolder,
  onAddProjectInFolder,
  allowCreate = true,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const rootProjects = projects.filter((p) => !p.folderId);

  return (
    <div className="sb-section">
      <div className="sb-section-head" onClick={() => setCollapsed((v) => !v)}>
        <span className="sb-section-arrow">
          {collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
        </span>
        <Icon size={13} className="sb-section-icon" />
        <span className="sb-section-label">{label}</span>
        {allowCreate && (
          <span className="sb-section-actions" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn" type="button" title="Thêm thư mục" onClick={onAddFolder}>
              <FolderOpen size={13} />
            </button>
            <button className="icon-btn" type="button" title="Thêm dự án" onClick={() => onAddProject()}>
              <Plus size={13} />
            </button>
          </span>
        )}
      </div>

      {!collapsed && (
        <div className="sb-section-body">
          {folders.map((folder) => (
            <FolderRow
              key={folder._id}
              folder={folder}
              projects={projects}
              activeProjectId={activeProjectId}
              onProjectSelect={onProjectSelect}
              onEditProject={onEditProject}
              onDeleteProject={onDeleteProject}
              onEditFolder={onEditFolder}
              onDeleteFolder={onDeleteFolder}
              onAddProjectInFolder={onAddProjectInFolder}
            />
          ))}

          {rootProjects.map((p) => (
            <ProjectRow
              key={p._id}
              project={p}
              activeProjectId={activeProjectId}
              onProjectSelect={onProjectSelect}
              onEditProject={onEditProject}
              onDeleteProject={onDeleteProject}
            />
          ))}

          {folders.length === 0 && rootProjects.length === 0 && (
            <p className="no-projects-text">Chưa có dự án</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Main Sidebar ─────────────────────────────────────────── */
export default function Sidebar({
  activeView,
  onNavChange,
  viewMode = "list",
  onChangeView,
  inboxCount,
  todayCount,
  user,
  onLogout,
  tasks = [],
  projects = [],
  folders = [],
  onAddProjectClick,
  onEditProjectClick,
  onAddFolderClick,
  onEditFolderClick,
  onDeleteProject,
  onDeleteFolder,
  activeProjectId,
  onProjectSelect,
  workspaceName,
  onAddTaskClick,
  onOpenSearch,
  onOpenHelp,
  onOpenSettingsTab,
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const profileControlsRef = useRef(null);
  const countsMap = { inbox: inboxCount || 0, today: todayCount || 0 };
  const initial = user?.name?.[0]?.toUpperCase() || "U";

  useEffect(() => {
    function handlePointerDown(event) {
      if (!profileControlsRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const notifications = useMemo(() => {
    const activeTasks = tasks.filter((task) => !task.done);
    const overdue = activeTasks
      .filter((task) => task.dueDate && isPastDate(task.dueDate) && !isToday(task.dueDate))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    const today = activeTasks
      .filter((task) => task.dueDate && isToday(task.dueDate))
      .sort((a, b) => (a.priority || 4) - (b.priority || 4));

    return [
      ...overdue.map((task) => ({ type: "overdue", task })),
      ...today.map((task) => ({ type: "today", task })),
    ].slice(0, 6);
  }, [tasks]);

  const notificationCount = notifications.length;
  const layoutOptions = [
    { id: "list", label: "Danh sách", Icon: List },
    { id: "board", label: "Bảng", Icon: LayoutGrid },
    { id: "calendar", label: "Lịch", Icon: Calendar },
  ];

  function toggleMenu(menu) {
    setOpenMenu((current) => (current === menu ? null : menu));
  }

  function openSettingsTab(tab) {
    onOpenSettingsTab?.(tab);
    setOpenMenu(null);
  }

  function openNotificationTarget(type) {
    if (type === "today") {
      onNavChange?.("today");
    } else {
      onProjectSelect?.(null);
    }
    setOpenMenu(null);
  }

  function changeLayout(nextViewMode) {
    onChangeView?.(nextViewMode);
    setOpenMenu(null);
  }

  const ownedProjects = projects.filter((p) => !p.isSharedWithMe);
  const sharedProjects = projects.filter((p) => p.isSharedWithMe);

  const personalProjects = ownedProjects
    .filter((p) => p.type !== "team")
    .filter(
      (p) =>
        !p.folderId ||
        folders.some((f) => String(f._id) === String(p.folderId?._id || p.folderId) && f.type === "personal")
    );
  const teamProjects = ownedProjects
    .filter((p) => p.type === "team")
    .filter(
      (p) =>
        !p.folderId ||
        folders.some((f) => String(f._id) === String(p.folderId?._id || p.folderId) && f.type === "team")
    );

  const personalFolders = folders.filter((f) => f.type === "personal");
  const teamFolders = folders.filter((f) => f.type === "team");

  return (
    <aside className="sidebar">
      {/* Profile row */}
      <div className="profile-row" ref={profileControlsRef}>
        <button
          className={`profile-btn ${openMenu === "profile" ? "profile-btn-active" : ""}`}
          type="button"
          aria-expanded={openMenu === "profile"}
          onClick={() => toggleMenu("profile")}
        >
          <Avatar initial={initial} color="#58bbb3" size={30} />
          <span className="profile-name">{user?.name || "Người dùng"}</span>
          <ChevronDown size={14} className="profile-chevron" />
        </button>
        <div className="profile-actions">
          <button
            className={`icon-btn notif-btn ${openMenu === "notifications" ? "icon-btn-active" : ""}`}
            type="button"
            aria-label="Thông báo"
            aria-expanded={openMenu === "notifications"}
            onClick={() => toggleMenu("notifications")}
          >
            <Bell size={16} />
            {notificationCount > 0 && <span className="notif-dot" />}
          </button>
          <button
            className={`icon-btn ${openMenu === "layout" ? "icon-btn-active" : ""}`}
            type="button"
            aria-label="Đổi bố cục"
            aria-expanded={openMenu === "layout"}
            onClick={() => toggleMenu("layout")}
          >
            <LayoutGrid size={16} />
          </button>
          {onLogout && (
            <button className="icon-btn" type="button" aria-label="Đăng xuất" title="Đăng xuất" onClick={onLogout}>
              <LogOut size={16} />
            </button>
          )}
        </div>

        {openMenu === "profile" && (
          <div className="sidebar-popover profile-popover">
            <div className="profile-popover-head">
              <Avatar initial={initial} color="#58bbb3" size={34} />
              <div>
                <p>{user?.name || "Người dùng"}</p>
                <small>{user?.email || "Chưa có email"}</small>
              </div>
            </div>
            <button type="button" className="sidebar-popover-item" onClick={() => openSettingsTab("account")}>
              <Settings size={14} /> Tài khoản
            </button>
            <button type="button" className="sidebar-popover-item" onClick={() => openSettingsTab("theme")}>
              <Palette size={14} /> Giao diện
            </button>
            <button type="button" className="sidebar-popover-item" onClick={() => openSettingsTab("wsPeople")}>
              <Users size={14} /> Thành viên
            </button>
          </div>
        )}

        {openMenu === "notifications" && (
          <div className="sidebar-popover notifications-popover">
            <div className="sidebar-popover-title">
              <span>Thông báo</span>
              <small>{notificationCount} mục</small>
            </div>
            {notifications.length > 0 ? (
              <div className="notification-list">
                {notifications.map(({ type, task }) => (
                  <button
                    key={`${type}-${task._id}`}
                    type="button"
                    className="notification-item"
                    onClick={() => openNotificationTarget(type)}
                  >
                    <span className={`notification-icon ${type}`}>
                      {type === "overdue" ? <AlertTriangle size={13} /> : <Calendar size={13} />}
                    </span>
                    <span>
                      <strong>{task.title}</strong>
                      <small>
                        {type === "overdue" ? "Quá hạn" : "Hôm nay"}
                        {task.dueDate ? ` · ${formatDate(task.dueDate)}` : ""}
                        {task.dueTime ? ` ${task.dueTime}` : ""}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="sidebar-popover-empty">Không có việc quá hạn hoặc đến hạn hôm nay.</p>
            )}
          </div>
        )}

        {openMenu === "layout" && (
          <div className="sidebar-popover layout-popover">
            <div className="sidebar-popover-title">
              <span>Bố cục</span>
              <small>Đổi nhanh chế độ xem</small>
            </div>
            {layoutOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`sidebar-popover-item ${viewMode === option.id ? "active" : ""}`}
                onClick={() => changeLayout(option.id)}
              >
                <option.Icon size={14} /> {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Add task */}
      <button className="add-task-btn" type="button" onClick={() => onAddTaskClick?.()} title="Thêm nhanh (Q)">
        <span className="add-icon"><Plus size={18} strokeWidth={3} /></span>
        Thêm công việc
        <kbd className="kbd-badge kbd-sidebar">Q</kbd>
      </button>

      {/* Quick search */}
      <button className="menu-item" type="button" onClick={() => onOpenSearch?.()}>
        <span className="menu-item-left">
          <Search size={16} className="menu-icon" />
          Tìm kiếm
        </span>
        <kbd className="kbd-badge kbd-sidebar">⌘K</kbd>
      </button>

      {/* Navigation */}
      <nav className="menu-block">
        {NAV_ITEMS.map((item) => {
          const count = countsMap[item.id] || 0;
          return (
            <button
              key={item.id}
              className={`menu-item ${activeView === item.id && !activeProjectId ? "active" : ""}`}
              type="button"
              onClick={() => onNavChange(item.id)}
            >
              <span className="menu-item-left">
                <item.Icon size={16} className="menu-icon" />
                {item.label}
              </span>
              {count > 0 && <span className="count">{count}</span>}
            </button>
          );
        })}
      </nav>

      {/* All tasks shortcut */}
      <div style={{ padding: "2px 4px 0" }}>
        <button
          className={`workspace-btn project-item-btn ${activeView === "all" && !activeProjectId ? "active" : ""}`}
          type="button"
          onClick={() => onProjectSelect?.(null)}
        >
          <span className="project-color-dot" style={{ background: "#8b8b8b" }} />
          <span className="project-item-name">Tất cả công việc</span>
        </button>
      </div>

      {/* Personal projects section */}
      <ProjectSection
        label="Dự án của tôi"
        Icon={Globe}
        projects={personalProjects}
        folders={personalFolders}
        activeProjectId={activeProjectId}
        onProjectSelect={onProjectSelect}
        onEditProject={onEditProjectClick}
        onDeleteProject={onDeleteProject}
        onEditFolder={onEditFolderClick}
        onDeleteFolder={onDeleteFolder}
        onAddProject={() => onAddProjectClick?.("personal")}
        onAddFolder={() => onAddFolderClick?.("personal")}
        onAddProjectInFolder={(fid, ftype) => onAddProjectClick?.(ftype, fid)}
      />

      {/* Team projects section */}
      <ProjectSection
        label={workspaceName || "Nhóm"}
        Icon={Users}
        projects={teamProjects}
        folders={teamFolders}
        activeProjectId={activeProjectId}
        onProjectSelect={onProjectSelect}
        onEditProject={onEditProjectClick}
        onDeleteProject={onDeleteProject}
        onEditFolder={onEditFolderClick}
        onDeleteFolder={onDeleteFolder}
        onAddProject={() => onAddProjectClick?.("team")}
        onAddFolder={() => onAddFolderClick?.("team")}
        onAddProjectInFolder={(fid, ftype) => onAddProjectClick?.(ftype, fid)}
      />

      {/* Shared with me section */}
      {sharedProjects.length > 0 && (
        <ProjectSection
          label="Được chia sẻ với tôi"
          Icon={Share2}
          projects={sharedProjects}
          folders={[]}
          activeProjectId={activeProjectId}
          onProjectSelect={onProjectSelect}
          allowCreate={false}
        />
      )}

      <button className="browse-all-btn" type="button" onClick={() => onOpenSearch?.()}>
        <Globe size={14} />
        Xem tất cả dự án
      </button>

      <button className="help-btn" type="button" onClick={() => onOpenHelp?.()}>
        <HelpCircle size={15} />
        Trợ giúp &amp; phím tắt
      </button>
    </aside>
  );
}
