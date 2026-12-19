import { useState, useEffect, useCallback, useRef, createElement } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  ListChecks,
  Rocket,
  History,
  Layers,
  LogOut,
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Eye,
  CircleCheck,
  CircleX,
  CircleDashed,
  CircleAlert,
  Clock3,
  RotateCcw,
  TriangleAlert,
  LoaderCircle,
  FolderOpen,
  Smartphone,
  CreditCard,
  ChartColumn,
  Globe,
  Server,
  ShieldCheck,
  ShoppingCart,
  Database,
  FolderGit2,
  CodeXml,
  FlaskConical,
  Flame,
  ArrowUp,
  ArrowDown,
  Minus,
  CalendarDays,
  Tag,
  Inbox,
  Info,
  TrendingUp,
  RefreshCw,
  UserRound,
  CircleUserRound,
  Mail,
  CalendarPlus,
  ArrowRight,
  Users,
  UserCheck,
  UserX,
  UserPlus,
  UserPen,
  BriefcaseBusiness,
  Building2,
  Network,
  Crown,
  Palette,
  Bug,
  Shapes,
  IdCard,
  Sparkles,
  ChevronDown,
  Check,
  UserMinus,
  UserCog,
} from "lucide-react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";
import "./App.css";
import "./auth/Auth.css";
import AuthProvider from "./auth/AuthProvider";
import { useAuth } from "./auth/authContext";
import { ProtectedRoute, PublicOnlyRoute } from "./auth/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import api, { getApiError } from "./services/api";

// API records use `project` for the project id and `createdAt` for the
// activity time; the UI below uses `projectId` and `date`.
const fromApiTask = (task) => ({ ...task, projectId: task.project });
const fromApiDeployment = (deployment) => ({ ...deployment, projectId: deployment.project });
const fromApiActivity = (activity) => ({
  ...activity,
  date: new Date(activity.createdAt).toLocaleString(),
});

// Search + filter results from the API.
// With no search text and every filter on "All", the full list (already
// loaded from the API) is shown as-is. Otherwise the API is queried with
// the filters (search typing is debounced), and queried again whenever the
// underlying data changes so results stay current after create/edit/delete.
function useFilteredList({ enabled, path, listKey, params, map, fullList, relatedData, onError }) {
  const [results, setResults] = useState([]);

  const isUnfiltered = Object.values(params).every((value) => !value || value === "All");
  const query = JSON.stringify(params);

  useEffect(() => {
    if (!enabled || isUnfiltered) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(path, { params: JSON.parse(query) });
        const list = res.data[listKey];
        if (!cancelled) setResults(map ? list.map(map) : list);
      } catch (error) {
        if (!cancelled) onError(getApiError(error, "Could not apply the filters.").message);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, isUnfiltered, path, listKey, query, map, fullList, relatedData, onError]);

  return isUnfiltered ? fullList : results;
}

// Blank task form. assignee is a TeamMember id (or null); the initial*
// fields remember what the task had when editing started, so an edit only
// sends the assignment when it actually changed (keeps old typed names).
const EMPTY_TASK_FORM = {
  name: "",
  projectId: "",
  priority: "Medium",
  dueDate: "",
  assignee: null,
  assigneeName: "",
  assignedTo: "",
  initialAssignee: null,
  initialAssignedTo: "",
  notice: "",
};

// Blank "New Deployment" form
const EMPTY_DEPLOYMENT_FORM = {
  version: "",
  projectId: "",
  environment: "Development",
  status: "Pending",
  developer: "",
  date: "",
  notes: "",
};

// Browser's local date as "YYYY-MM-DD" (so "overdue" matches the user's day)
function localDateString() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

// ---------------------------------------------------------------
// Toast notifications
// notify() can be called from anywhere; <Toaster /> shows the messages.
// ---------------------------------------------------------------

const TOAST_EVENT = "devtrack:toast";

function notify(message, type = "success", details = []) {
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, { detail: { message, type, details } })
  );
}

const TOAST_ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

function Toaster() {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    // Play the exit animation, then remove the toast
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 200);
  }, []);

  useEffect(() => {
    let nextId = 0;
    const onToast = (event) => {
      const id = ++nextId;
      setToasts((list) => [...list.slice(-3), { id, ...event.detail }]);
      setTimeout(() => dismiss(id), event.detail.type === "error" ? 6000 : 3500);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [dismiss]);

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = TOAST_ICONS[toast.type] ?? Info;
        return (
          <div
            key={toast.id}
            className={`toast toast-${toast.type} ${toast.leaving ? "leaving" : ""}`}
            role={toast.type === "error" ? "alert" : "status"}
          >
            <Icon size={18} strokeWidth={2} className="toast-icon" />
            <div className="toast-body">
              <p>{toast.message}</p>
              {toast.details?.length > 0 && (
                <ul>
                  {toast.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              className="toast-close"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// Shows an API error (and any field errors) as an error toast
function showApiError(error, fallback) {
  const { message, fields } = getApiError(error, fallback);
  notify(message, "error", Object.values(fields || {}));
}

// ---------------------------------------------------------------
// Modal: overlay + panel with enter / exit animations, Escape to close
// ---------------------------------------------------------------

function Modal({ open, onClose, closeOnBackdrop = false, className = "", overlayClassName = "", label, children }) {
  // Stay mounted briefly after closing so the exit animation can play
  const [isMounted, setIsMounted] = useState(open);
  if (open && !isMounted) setIsMounted(true);

  useEffect(() => {
    if (open || !isMounted) return;
    const timer = setTimeout(() => setIsMounted(false), 180);
    return () => clearTimeout(timer);
  }, [open, isMounted]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [open, onClose]);

  if (!isMounted) return null;

  return (
    <div
      className={`modal-overlay ${overlayClassName} ${open ? "" : "closing"}`}
      onMouseDown={closeOnBackdrop ? onClose : undefined}
    >
      <div
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ icon: Icon, title, subtitle, onClose }) {
  return (
    <div className="modal-header">
      <span className="modal-header-icon">
        <Icon size={20} strokeWidth={1.9} />
      </span>
      <div className="modal-header-text">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button type="button" className="icon-button modal-close" aria-label="Close" onClick={onClose}>
        <X size={18} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------
// Small presentation helpers (display only, no data changes)
// ---------------------------------------------------------------

// Picks an icon + colour for a project card from its name
const PROJECT_VISUALS = [
  { match: /mobile|app|android|ios/i, icon: Smartphone, tone: "blue" },
  { match: /pay|billing|checkout|invoice|finance/i, icon: CreditCard, tone: "green" },
  { match: /analytic|dashboard|report|metric|chart/i, icon: ChartColumn, tone: "amber" },
  { match: /web|site|landing|portal|redesign/i, icon: Globe, tone: "cyan" },
  { match: /api|server|backend|service|infra/i, icon: Server, tone: "orange" },
  { match: /auth|security|login/i, icon: ShieldCheck, tone: "red" },
  { match: /shop|store|commerce|cart/i, icon: ShoppingCart, tone: "pink" },
  { match: /data|database|db|migration/i, icon: Database, tone: "blue" },
];

function getProjectVisual(name = "") {
  return (
    PROJECT_VISUALS.find((visual) => visual.match.test(name)) ?? {
      icon: FolderGit2,
      tone: "violet",
    }
  );
}

// "2026-12-19" -> "19 Dec 2026"
function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// "5m ago", "3h ago", "2d ago"
function timeAgo(isoDate) {
  const seconds = Math.round((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "";
  if (seconds < 45) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function initialsOf(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";
}

// Stable avatar colour per person
const AVATAR_TONES = ["violet", "blue", "cyan", "green", "amber", "pink", "orange"];
function avatarTone(name = "") {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

const PRIORITY_ICONS = { Critical: Flame, High: ArrowUp, Medium: Minus, Low: ArrowDown };

const ENVIRONMENT_ICONS = { Development: CodeXml, Staging: FlaskConical, Production: Globe };

const DEPLOYMENT_STATUS_ICONS = {
  Successful: CircleCheck,
  Failed: CircleX,
  Pending: Clock3,
  "Rolled Back": RotateCcw,
};

const ACTIVITY_ICONS = { project: FolderKanban, task: ListChecks, deployment: Rocket };

// "Project Deleted" -> "deleted" (used to colour the timeline dot)
function activityAction(title = "") {
  if (/deleted|removed/i.test(title)) return "deleted";
  if (/created|added|assigned/i.test(title)) return "created";
  return "updated";
}

function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">
        <Icon size={26} strokeWidth={1.6} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

function SkeletonCards({ count = 3 }) {
  return Array.from({ length: count }, (_, index) => (
    <div className="project-card skeleton-card" key={index} aria-hidden="true">
      <div className="skeleton skeleton-icon" />
      <div className="skeleton skeleton-line wide" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-bar" />
    </div>
  ));
}

// Project card (used on the Dashboard and the My Projects page)
function ProjectCard({ project, progress, taskCount, onEdit, onDelete, index = 0 }) {
  const { icon: Icon, tone } = getProjectVisual(project.name);
  const isCompleted = project.status === "Completed";

  return (
    <div className={`project-card tone-${tone}`} style={{ "--stagger": index }}>
      <div className="project-top">
        <span className="project-icon">
          <Icon size={20} strokeWidth={1.9} />
        </span>

        <span className={`status ${isCompleted ? "completed-status" : "active-status"}`}>
          <span className="status-dot" />
          {project.status}
        </span>
      </div>

      <h3>{project.name}</h3>
      <p>{project.description}</p>

      <div className="project-meta">
        <span>
          <ListChecks size={14} />
          {taskCount} {taskCount === 1 ? "task" : "tasks"}
        </span>
      </div>

      <div className="progress-info">
        <span>Progress</span>
        <span>{progress}%</span>
      </div>

      <div
        className="progress-bar"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${project.name} progress`}
      >
        <div
          className={`progress-fill ${progress === 100 ? "complete" : ""}`}
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <div className="project-actions">
        <button className="edit-button" onClick={() => onEdit(project)}>
          <Pencil size={14} />
          Edit
        </button>

        <button className="delete-button" onClick={() => onDelete(project.id)}>
          <Trash2 size={14} />
          Delete
        </button>
      </div>
    </div>
  );
}

// Decorative illustration for the dashboard welcome banner (inline SVG, no download)
function HeroIllustration() {
  return (
    <svg className="hero-illustration" viewBox="0 0 260 170" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hero-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b6cff" />
          <stop offset="1" stopColor="#5b8cff" />
        </linearGradient>
        <linearGradient id="hero-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* back card: bar chart */}
      <g className="hero-float hero-float-1">
        <rect x="118" y="14" width="128" height="88" rx="14" fill="url(#hero-b)" stroke="rgba(255,255,255,0.10)" />
        <rect x="134" y="30" width="44" height="6" rx="3" fill="rgba(255,255,255,0.22)" />
        <rect x="136" y="72" width="12" height="18" rx="3" fill="rgba(139,108,255,0.45)" />
        <rect x="156" y="60" width="12" height="30" rx="3" fill="rgba(139,108,255,0.65)" />
        <rect x="176" y="50" width="12" height="40" rx="3" fill="url(#hero-a)" />
        <rect x="196" y="64" width="12" height="26" rx="3" fill="rgba(91,140,255,0.55)" />
        <rect x="216" y="44" width="12" height="46" rx="3" fill="rgba(91,140,255,0.8)" />
      </g>

      {/* front card: progress ring + list */}
      <g className="hero-float hero-float-2">
        <rect x="14" y="64" width="150" height="92" rx="14" fill="#151826" stroke="rgba(255,255,255,0.10)" />
        <circle cx="50" cy="110" r="22" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
        <circle
          cx="50"
          cy="110"
          r="22"
          stroke="url(#hero-a)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="138"
          strokeDashoffset="40"
          transform="rotate(-90 50 110)"
        />
        <rect x="86" y="92" width="60" height="6" rx="3" fill="rgba(255,255,255,0.22)" />
        <rect x="86" y="106" width="44" height="6" rx="3" fill="rgba(255,255,255,0.12)" />
        <rect x="86" y="120" width="52" height="6" rx="3" fill="rgba(52,211,153,0.5)" />
      </g>

      {/* status pill */}
      <g className="hero-float hero-float-3">
        <rect x="176" y="114" width="72" height="28" rx="14" fill="rgba(52,211,153,0.12)" stroke="rgba(52,211,153,0.35)" />
        <circle cx="192" cy="128" r="4" fill="#34d399" />
        <rect x="202" y="125" width="34" height="6" rx="3" fill="rgba(52,211,153,0.6)" />
      </g>
    </svg>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// ISO timestamp -> "19 Dec 2026"
function formatTimestamp(isoDate) {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// Task due-date state: "completed", "no-date", "overdue", "due-today" or "upcoming"
function getTaskDueStatus(task) {
  if (task.status === "Completed") return "completed";
  if (!task.dueDate) return "no-date";

  const todayString = localDateString();
  if (task.dueDate < todayString) return "overdue";
  if (task.dueDate === todayString) return "due-today";
  return "upcoming";
}

const DUE_STATUS_LABELS = {
  overdue: "Overdue",
  "due-today": "Due Today",
  upcoming: "Upcoming",
  completed: "Completed",
  "no-date": "No Date",
};

const TASK_STATUSES = ["Todo", "In Progress", "In Review", "Completed"];
const TASK_STATUS_TONES = { Todo: "amber", "In Progress": "blue", "In Review": "violet", Completed: "green" };

// Private pages: URL -> topbar title (also the list of protected routes)
const PAGE_TITLES = {
  "/dashboard": "Dashboard",
  "/projects": "My Projects",
  "/tasks": "My Tasks",
  "/deployments": "Deployments",
  "/profile": "My Profile",
  "/team-members": "Team Members",
  "/project-teams": "Project Teams",
};

// Sidebar links; `short` is the label used in the mobile bottom bar
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { to: "/projects", label: "My Projects", short: "Projects", icon: FolderKanban },
  { to: "/tasks", label: "My Tasks", short: "Tasks", icon: ListChecks },
  { to: "/deployments", label: "Deployments", short: "Deploys", icon: Rocket },
  { to: "/profile", label: "My Profile", short: "Profile", icon: CircleUserRound },
];

// Sidebar "Workspace" section
const WORKSPACE_NAV_ITEMS = [
  { to: "/team-members", label: "Team Members", short: "Team", icon: Users },
  { to: "/project-teams", label: "Project Teams", short: "Teams", icon: Network },
];

// Row of stat cards (used on the Projects, Tasks and Deployments pages)
function StatCards({ cards, isDataLoaded = true }) {
  return (
    <div className={`project-page-stats ${cards.length === 4 ? "cols-4" : ""}`}>
      {cards.map(({ label, value, hint, icon: Icon, tone }, index) => (
        <div className={`stat-card tone-${tone}`} key={label} style={{ "--stagger": index }}>
          <div className="stat-card-top">
            <p className="stat-label">{label}</p>
            <span className="stat-icon">
              <Icon size={18} strokeWidth={2} />
            </span>
          </div>
          <h2 className="stat-value">
            {isDataLoaded ? value : <span className="skeleton skeleton-number" />}
          </h2>
          <span className="stat-hint">{hint}</span>
        </div>
      ))}
    </div>
  );
}

// Page title block with icon, description and an optional action button
function PageHeading({ icon: Icon, title, text, action }) {
  return (
    <div className="page-heading">
      <div className="heading-title-group">
        <span className="heading-icon">
          <Icon size={22} strokeWidth={1.9} />
        </span>
        <div>
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
      </div>
      {action}
    </div>
  );
}


// My Projects Page

function ProjectsPage({
  projects,
  filteredProjects,
  projectSearch,
  setProjectSearch,
  projectStatusFilter,
  setProjectStatusFilter,
  getProjectProgress,
  getProjectTaskCount,
  isDataLoaded,
  handleEditProject,
  handleDeleteProject,
  setShowModal,
  setEditingProjectId,
  setNewProject,
}) {
  const openCreateProject = () => {
    setEditingProjectId(null);

    setNewProject({
      name: "",
      description: "",
    });

    setShowModal(true);
  };

  const projectStats = [
    {
      label: "Total Projects",
      value: projects.length,
      hint: "All registered projects",
      icon: FolderKanban,
      tone: "violet",
    },
    {
      label: "In Progress",
      value: projects.filter((project) => project.status === "In Progress").length,
      hint: "Currently active",
      icon: TrendingUp,
      tone: "blue",
    },
    {
      label: "Completed",
      value: projects.filter((project) => project.status === "Completed").length,
      hint: "Successfully completed",
      icon: CircleCheck,
      tone: "green",
    },
  ];

  return (
    <section className="projects-page page-enter">

      <div className="page-heading">
        <div className="heading-title-group">
          <span className="heading-icon">
            <FolderKanban size={22} strokeWidth={1.9} />
          </span>
          <div>
            <h1>My Projects</h1>
            <p>Manage and monitor all your projects in one place.</p>
          </div>
        </div>

        <button className="primary-button" onClick={openCreateProject}>
          <Plus size={16} strokeWidth={2.2} />
          Create Project
        </button>
      </div>

      {/* Project Statistics */}

      <div className="project-page-stats">
        {projectStats.map(({ label, value, hint, icon: Icon, tone }, index) => (
          <div className={`stat-card tone-${tone}`} key={label} style={{ "--stagger": index }}>
            <div className="stat-card-top">
              <p className="stat-label">{label}</p>
              <span className="stat-icon">
                <Icon size={18} strokeWidth={2} />
              </span>
            </div>
            <h2 className="stat-value">{value}</h2>
            <span className="stat-hint">{hint}</span>
          </div>
        ))}
      </div>

      {/* Search and Filters */}

      <div className="project-filters">

        <div className="project-search-box">
          <Search size={16} className="search-icon" />

          <input
            type="text"
            placeholder="Search projects..."
            value={projectSearch}
            onChange={(e) => setProjectSearch(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          value={projectStatusFilter}
          onChange={(e) => setProjectStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <button
          className="clear-filters-button"
          onClick={() => {
            setProjectSearch("");
            setProjectStatusFilter("All");
          }}
        >
          Clear Filters
        </button>

      </div>

      {/* Project Cards */}

      <div className="projects-grid">

        {!isDataLoaded && <SkeletonCards count={3} />}

        {filteredProjects.map((project, index) => (
          <ProjectCard
            key={project.id}
            index={index}
            project={project}
            progress={getProjectProgress(project.id)}
            taskCount={getProjectTaskCount(project.id)}
            onEdit={handleEditProject}
            onDelete={handleDeleteProject}
          />
        ))}

        {isDataLoaded && filteredProjects.length === 0 && (
          <div className="no-projects-message">
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No projects yet"
                text="Create your first project to start tracking tasks and deployments."
                action={
                  <button className="primary-button" onClick={openCreateProject}>
                    <Plus size={16} strokeWidth={2.2} />
                    Create Project
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No projects found"
                text="Try changing your search or filter criteria."
              />
            )}
          </div>
        )}

      </div>

    </section>
  );
}

// My Tasks Page

function TasksPage({
  tasks,
  filteredTasks,
  projects,
  teamMembers,
  isDataLoaded,
  statCards,
  filters,
  onClearFilters,
  onCreate,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  const projectName = (projectId) =>
    projects.find((project) => project.id === projectId)?.name ?? "Deleted Project";

  // Typed names on older tasks that are not linked to a team member
  const legacyNames = [
    ...new Set(tasks.filter((task) => !task.assignee && task.assignedTo).map((task) => task.assignedTo)),
  ].sort((a, b) => a.localeCompare(b));

  const createButton = (
    <button className="primary-button" onClick={onCreate} disabled={isDataLoaded && projects.length === 0}>
      <Plus size={16} strokeWidth={2.2} />
      Add New Task
    </button>
  );

  return (
    <section className="tasks-page page-enter">
      <PageHeading
        icon={ListChecks}
        title="My Tasks"
        text="Plan, assign and track every task across your projects."
        action={createButton}
      />

      <StatCards cards={statCards} isDataLoaded={isDataLoaded} />

      <section className="tasks-section">
        {/* Search and filters */}
        <div className="task-filters">
          <div className="task-search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search tasks by name..."
              aria-label="Search tasks"
              value={filters.searchTerm}
              onChange={(e) => filters.setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by status"
            value={filters.statusFilter}
            onChange={(e) => filters.setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="Filter by priority"
            value={filters.priorityFilter}
            onChange={(e) => filters.setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          <select
            className="filter-select"
            aria-label="Filter by project"
            value={filters.projectFilter}
            onChange={(e) => filters.setProjectFilter(e.target.value)}
          >
            <option value="All">All Projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>

          <select
            className="filter-select assignee-filter-select"
            aria-label="Filter by member"
            value={filters.assigneeFilter}
            onChange={(e) => filters.setAssigneeFilter(e.target.value)}
          >
            <option value="All">All Members</option>
            <option value="unassigned">Unassigned</option>
            {teamMembers.length > 0 && (
              <optgroup label="Team members">
                {teamMembers.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </optgroup>
            )}
            {legacyNames.length > 0 && (
              <optgroup label="Not linked to a member">
                {legacyNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </optgroup>
            )}
          </select>

          <button className="clear-filters-button" onClick={onClearFilters}>
            Clear Filters
          </button>
        </div>

        <div className="task-table">
          <div className="task-row task-header">
            <span>Task Name</span>
            <span>Project</span>
            <span>Assigned To</span>
            <span>Priority</span>
            <span>Due Date</span>
            <span>Status</span>
            <span>Actions</span>
          </div>

          {!isDataLoaded && <SkeletonRows count={4} />}

          {filteredTasks.map((task) => {
            const dueStatus = getTaskDueStatus(task);
            const PriorityIcon = PRIORITY_ICONS[task.priority] ?? Minus;
            const DueIcon =
              dueStatus === "overdue" ? TriangleAlert : dueStatus === "completed" ? CircleCheck : CalendarDays;

            return (
              <div className={`task-row ${task.status === "Completed" ? "is-completed" : ""}`} key={task.id}>
                <button
                  type="button"
                  className="task-name task-name-button"
                  data-label="Task"
                  onClick={() => onView(task)}
                  title="View task details"
                >
                  {task.name}
                </button>

                <span className="task-project" data-label="Project">
                  <FolderKanban size={14} />
                  {projectName(task.projectId)}
                </span>

                <div className="task-assignee" data-label="Assignee">
                  <TaskAssignee task={task} />
                </div>

                <span className={`priority ${task.priority.toLowerCase()}`} data-label="Priority">
                  <PriorityIcon size={13} strokeWidth={2.4} />
                  {task.priority}
                </span>

                <div className="task-due-date" data-label="Due">
                  <span className={`due-date-badge ${dueStatus}`}>
                    <DueIcon size={13} strokeWidth={2.2} />
                    {dueStatus === "no-date"
                      ? "No Date"
                      : dueStatus === "completed"
                      ? "Completed"
                      : formatDate(task.dueDate)}
                  </span>

                  {dueStatus !== "completed" && dueStatus !== "no-date" && (
                    <small className={`due-status-label ${dueStatus}`}>{DUE_STATUS_LABELS[dueStatus]}</small>
                  )}
                </div>

                <div className="task-status-cell" data-label="Status">
                  <select
                    className={`task-status ${task.status.toLowerCase().replace(" ", "-")}`}
                    value={task.status}
                    aria-label={`Status of ${task.name}`}
                    onChange={(e) => onStatusChange(task.id, e.target.value)}
                  >
                    {TASK_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="task-actions">
                  <button
                    className="icon-button view-deployment-button"
                    onClick={() => onView(task)}
                    aria-label={`View details of ${task.name}`}
                    title="View details"
                  >
                    <Eye size={15} />
                  </button>
                  <button
                    className="icon-button task-edit-button"
                    onClick={() => onEdit(task)}
                    aria-label={`Edit ${task.name}`}
                    title="Edit task"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-button task-delete-button"
                    onClick={() => onDelete(task.id)}
                    aria-label={`Delete ${task.name}`}
                    title="Delete task"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}

          {isDataLoaded && filteredTasks.length === 0 && (
            <div className="no-tasks-message">
              {tasks.length === 0 ? (
                <EmptyState
                  icon={ListChecks}
                  title="No tasks yet"
                  text={
                    projects.length
                      ? "Create a task to start tracking work."
                      : "Create a project first, then add tasks to it."
                  }
                  action={
                    projects.length ? (
                      createButton
                    ) : (
                      <Link className="primary-button" to="/projects">
                        <FolderKanban size={16} />
                        Go to My Projects
                      </Link>
                    )
                  }
                />
              ) : (
                <EmptyState
                  icon={Search}
                  title="No tasks found"
                  text="Try changing your search or filter criteria."
                  action={
                    <button className="cancel-button" onClick={onClearFilters}>
                      Clear Filters
                    </button>
                  }
                />
              )}
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

// Deployments Page

function DeploymentsPage({
  deployments,
  filteredDeployments,
  projects,
  isDataLoaded,
  statCards,
  segments,
  successRate,
  filters,
  onClearFilters,
  onCreate,
  onView,
  onEdit,
  onDelete,
}) {
  const projectName = (projectId) =>
    projects.find((project) => project.id === projectId)?.name ?? "Deleted Project";

  const createButton = (
    <button className="primary-button" onClick={onCreate} disabled={isDataLoaded && projects.length === 0}>
      <Plus size={16} strokeWidth={2.2} />
      New Deployment
    </button>
  );

  const hasDeployments = segments.some((segment) => segment.value > 0);

  return (
    <section className="deployments-page page-enter">
      <PageHeading
        icon={Rocket}
        title="Deployments"
        text="Track releases across development, staging and production."
        action={createButton}
      />

      <StatCards cards={statCards} isDataLoaded={isDataLoaded} />

      {/* Release health bar */}
      <section className="panel release-health">
        <div className="panel-header">
          <div>
            <h3>Release Health</h3>
            <p>Outcome of every recorded deployment</p>
          </div>
          <span className="panel-badge success">
            <TrendingUp size={13} />
            {successRate}% success
          </span>
        </div>

        <div className="segment-bar" aria-hidden="true">
          {segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <div
                key={segment.label}
                className={`segment tone-${segment.tone}`}
                style={{ flexGrow: segment.value }}
                title={`${segment.label}: ${segment.value}`}
              />
            ))}
        </div>

        <ul className="segment-legend">
          {segments.map((segment) => (
            <li key={segment.label} className={`tone-${segment.tone}`}>
              <span className="status-dot" />
              {segment.label}
              <strong>{segment.value}</strong>
            </li>
          ))}
        </ul>
        {!hasDeployments && isDataLoaded && (
          <p className="panel-note">No deployments recorded yet.</p>
        )}
      </section>

      <section className="deployments-section">
        <div className="section-heading">
          <div className="heading-title-group">
            <span className="heading-icon">
              <History size={20} strokeWidth={1.9} />
            </span>
            <div>
              <h2>Deployment History</h2>
              <p>Every release, newest first.</p>
            </div>
          </div>
        </div>

        <div className="deployment-table">
          <div className="deployment-filters">
            <div className="deployment-search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search version, project or developer..."
                aria-label="Search deployments"
                value={filters.deploymentSearch}
                onChange={(e) => filters.setDeploymentSearch(e.target.value)}
              />
            </div>

            <select
              className="deployment-filter-select"
              aria-label="Filter by environment"
              value={filters.environmentFilter}
              onChange={(e) => filters.setEnvironmentFilter(e.target.value)}
            >
              <option value="All">All Environments</option>
              <option value="Development">Development</option>
              <option value="Staging">Staging</option>
              <option value="Production">Production</option>
            </select>

            <select
              className="deployment-filter-select"
              aria-label="Filter by status"
              value={filters.deploymentStatusFilter}
              onChange={(e) => filters.setDeploymentStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Successful">Successful</option>
              <option value="Failed">Failed</option>
              <option value="Pending">Pending</option>
              <option value="Rolled Back">Rolled Back</option>
            </select>

            <select
              className="deployment-filter-select"
              aria-label="Filter by project"
              value={filters.projectFilter}
              onChange={(e) => filters.setProjectFilter(e.target.value)}
            >
              <option value="All">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>

            <button className="deployment-clear-button" onClick={onClearFilters}>
              Clear Filters
            </button>
          </div>

          <div className="deployment-row deployment-header">
            <span>Version</span>
            <span>Project</span>
            <span>Environment</span>
            <span>Status</span>
            <span>Developer</span>
            <span>Date</span>
            <span>Actions</span>
          </div>

          {!isDataLoaded && <SkeletonRows count={4} className="deployment-row" />}

          {filteredDeployments.map((deployment) => {
            const EnvironmentIcon = ENVIRONMENT_ICONS[deployment.environment] ?? Globe;
            const StatusIcon = DEPLOYMENT_STATUS_ICONS[deployment.status] ?? Clock3;

            return (
              <div className="deployment-row" key={deployment.id}>
                <span className="deployment-version" data-label="Version">
                  <Tag size={13} />
                  {deployment.version}
                </span>

                <span className="deployment-project" data-label="Project">
                  {projectName(deployment.projectId)}
                </span>

                <span className={`environment-badge ${deployment.environment.toLowerCase()}`} data-label="Environment">
                  <EnvironmentIcon size={13} strokeWidth={2.2} />
                  {deployment.environment}
                </span>

                <span
                  className={`deployment-status ${deployment.status.toLowerCase().replace(" ", "-")}`}
                  data-label="Status"
                >
                  <StatusIcon size={13} strokeWidth={2.2} />
                  {deployment.status}
                </span>

                <span className="deployment-developer" data-label="Developer">
                  <span className={`assignee-avatar small tone-${avatarTone(deployment.developer)}`}>
                    {initialsOf(deployment.developer)}
                  </span>
                  <span className="assignee-name">{deployment.developer}</span>
                </span>

                <span className="deployment-date" data-label="Date" title={deployment.date}>
                  {formatDate(deployment.date)}
                </span>

                <div className="deployment-actions">
                  <button
                    className="icon-button view-deployment-button"
                    onClick={() => onView(deployment)}
                    aria-label={`View details of ${deployment.version}`}
                    title="View details"
                  >
                    <Eye size={15} />
                  </button>
                  <button
                    className="icon-button deployment-edit-button"
                    onClick={() => onEdit(deployment)}
                    aria-label={`Edit ${deployment.version}`}
                    title="Edit deployment"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-button deployment-delete-button"
                    onClick={() => onDelete(deployment.id)}
                    aria-label={`Delete ${deployment.version}`}
                    title="Delete deployment"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}

          {isDataLoaded && filteredDeployments.length === 0 && (
            <div className="no-deployments-message">
              {deployments.length === 0 ? (
                <EmptyState
                  icon={Rocket}
                  title="No deployments yet"
                  text={
                    projects.length
                      ? "Record a deployment to build your release history."
                      : "Create a project first, then record its deployments."
                  }
                  action={
                    projects.length ? (
                      createButton
                    ) : (
                      <Link className="primary-button" to="/projects">
                        <FolderKanban size={16} />
                        Go to My Projects
                      </Link>
                    )
                  }
                />
              ) : (
                <EmptyState
                  icon={Search}
                  title="No deployments found"
                  text="Try changing your search or filter criteria."
                  action={
                    <button className="cancel-button" onClick={onClearFilters}>
                      Clear Filters
                    </button>
                  }
                />
              )}
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

// My Profile Page (shows only what GET /api/auth/me returns: name, email, dates)

function ProfilePage({ user, projectCount, taskCount, deploymentCount, isDataLoaded, onLogout }) {
  const name = user?.name?.trim() || "User";
  const memberSince = formatTimestamp(user?.createdAt);
  const lastUpdated = formatTimestamp(user?.updatedAt);

  const accountRows = [
    { label: "Full name", value: name, icon: UserRound },
    { label: "Email address", value: user?.email, icon: Mail },
    memberSince && { label: "Member since", value: memberSince, icon: CalendarPlus },
    lastUpdated && { label: "Profile last updated", value: lastUpdated, icon: Clock3 },
  ].filter(Boolean);

  const workspace = [
    { label: "Projects", value: projectCount, icon: FolderKanban, tone: "violet", to: "/projects" },
    { label: "Tasks", value: taskCount, icon: ListChecks, tone: "blue", to: "/tasks" },
    { label: "Deployments", value: deploymentCount, icon: Rocket, tone: "green", to: "/deployments" },
  ];

  return (
    <section className="profile-page page-enter">
      <PageHeading
        icon={CircleUserRound}
        title="My Profile"
        text="Your account details and workspace at a glance."
      />

      <div className="profile-hero">
        <div className="profile-avatar" aria-hidden="true">
          {initialsOf(name)}
        </div>
        <div className="profile-identity">
          <h2>{name}</h2>
          <p>
            <Mail size={14} />
            {user?.email}
          </p>
          <div className="profile-tags">
            <span className="status active-status">
              <span className="status-dot" />
              Active account
            </span>
            {memberSince && (
              <span className="profile-tag">
                <CalendarPlus size={13} />
                Joined {memberSince}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Account Information</h3>
              <p>Details from your DevTrack account</p>
            </div>
          </div>

          <dl className="profile-details">
            {accountRows.map(({ label, value, icon: Icon }) => (
              <div className="profile-detail-row" key={label}>
                <dt>
                  <Icon size={15} />
                  {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="profile-side">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Your Workspace</h3>
                <p>Records owned by your account</p>
              </div>
            </div>

            <div className="profile-workspace">
              {workspace.map(({ label, value, icon: Icon, tone, to }) => (
                <Link className={`profile-workspace-item tone-${tone}`} to={to} key={label}>
                  <span className="stat-icon">
                    <Icon size={16} strokeWidth={2} />
                  </span>
                  <strong>{isDataLoaded ? value : "–"}</strong>
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="panel profile-session">
            <div className="panel-header">
              <div>
                <h3>Session</h3>
                <p>Sign out of DevTrack on this device.</p>
              </div>
            </div>
            <button type="button" className="danger-button" onClick={onLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </section>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------
// Team Members (people in the user's workspace; not login accounts)
// Data: /api/team-members. The page loads and keeps its own data.
// ---------------------------------------------------------------

// Suggested roles (same list as the backend's TEAM_MEMBER_ROLES).
// Any other text is a custom role.
const TEAM_ROLES = [
  "Project Manager",
  "Team Lead",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "UI/UX Designer",
  "Tester / QA Engineer",
  "DevOps Engineer",
  "Database Administrator",
  "Business Analyst",
  "Other",
];
const CUSTOM_ROLE = "__custom__";
const MAX_MEMBER_SKILLS = 30;

const EMPTY_MEMBER_FORM = {
  name: "",
  email: "",
  roleChoice: "",
  customRole: "",
  department: "",
  designation: "",
  skills: [],
  skillDraft: "",
  status: "Active",
};

// Icon for a role badge, picked from keywords so custom roles get one too
const ROLE_ICONS = [
  { match: /manager|owner|director|head/i, icon: BriefcaseBusiness },
  { match: /lead|principal|architect/i, icon: Crown },
  { match: /design|ui|ux/i, icon: Palette },
  { match: /test|qa|quality/i, icon: Bug },
  { match: /devops|ops|infra|sre|cloud/i, icon: Server },
  { match: /database|dba|data/i, icon: Database },
  { match: /analyst|business/i, icon: ChartColumn },
  { match: /develop|engineer|programmer|stack|front|back/i, icon: CodeXml },
];

function roleIcon(role = "") {
  return ROLE_ICONS.find((entry) => entry.match.test(role))?.icon ?? IdCard;
}

// Member -> form state (custom roles go into the text field)
function memberToForm(member) {
  const isSuggested = TEAM_ROLES.includes(member.role);
  return {
    ...EMPTY_MEMBER_FORM,
    name: member.name,
    email: member.email ?? "",
    roleChoice: isSuggested ? member.role : CUSTOM_ROLE,
    customRole: isSuggested ? "" : member.role,
    department: member.department ?? "",
    designation: member.designation ?? "",
    skills: member.skills ?? [],
    status: member.status,
  };
}

// Adds skills from typed text ("React, Node" -> two skills), skipping
// blanks and case-insensitive duplicates
function addSkills(skills, text) {
  const next = [...skills];
  for (const part of text.split(",")) {
    const skill = part.trim().slice(0, 40);
    if (skill && !next.some((s) => s.toLowerCase() === skill.toLowerCase())) next.push(skill);
  }
  return next.slice(0, MAX_MEMBER_SKILLS);
}

function MemberAvatar({ name, size = "" }) {
  return (
    <span className={`member-avatar ${size} tone-${avatarTone(name)}`} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

function MemberStatus({ status }) {
  return (
    <span className={`status member-status ${status === "Active" ? "tone-green" : "tone-slate"}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function RoleBadge({ role }) {
  return (
    <span className="role-badge">
      {createElement(roleIcon(role), { size: 13, strokeWidth: 2.1 })}
      {role}
    </span>
  );
}

function SkillBadges({ skills, limit }) {
  const shown = limit ? skills.slice(0, limit) : skills;
  const hidden = skills.length - shown.length;
  return (
    <div className="skill-list">
      {shown.map((skill) => (
        <span className="skill-badge" key={skill}>{skill}</span>
      ))}
      {hidden > 0 && <span className="skill-badge more" title={skills.slice(limit).join(", ")}>+{hidden}</span>}
    </div>
  );
}

// Profile card; clicking it (or Enter) opens the details panel
function MemberCard({ member, index, onOpen, onEdit, onDelete }) {
  const open = () => onOpen(member);
  return (
    <article
      className={`member-card ${member.status === "Inactive" ? "is-inactive" : ""}`}
      style={{ "--stagger": index }}
      tabIndex={0}
      aria-label={`${member.name}, ${member.role}. Open details`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          open();
        }
      }}
    >
      <div className="member-card-top">
        <MemberAvatar name={member.name} />
        <MemberStatus status={member.status} />
      </div>

      <h3 className="member-name">{member.name}</h3>
      <p className="member-designation">{member.designation || member.role}</p>
      <RoleBadge role={member.role} />

      <div className="member-meta">
        <span className={member.department ? "" : "muted"}>
          <Building2 size={14} />
          {member.department || "No department"}
        </span>
        <span className={member.email ? "" : "muted"} title={member.email || undefined}>
          <Mail size={14} />
          {member.email || "No email"}
        </span>
      </div>

      {member.skills.length > 0 ? (
        <SkillBadges skills={member.skills} limit={4} />
      ) : (
        <p className="member-no-skills">No skills added</p>
      )}

      <div className="member-actions">
        <button
          type="button"
          className="edit-button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(member);
          }}
          aria-label={`Edit ${member.name}`}
        >
          <Pencil size={14} />
          Edit
        </button>
        <button
          type="button"
          className="delete-button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(member);
          }}
          aria-label={`Delete ${member.name}`}
        >
          <Trash2 size={14} />
          Delete
        </button>
      </div>
    </article>
  );
}

// Tag-style skills field: Enter or comma adds, Backspace removes the last
function SkillsInput({ skills, draft, onChange }) {
  const commitDraft = () => {
    if (draft.trim()) onChange({ skills: addSkills(skills, draft), skillDraft: "" });
  };

  return (
    <div className="skills-input">
      {skills.map((skill) => (
        <span className="skill-chip" key={skill}>
          {skill}
          <button
            type="button"
            aria-label={`Remove ${skill}`}
            onClick={() => onChange({ skills: skills.filter((s) => s !== skill) })}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id="member-skills"
        type="text"
        value={draft}
        placeholder={skills.length ? "Add another..." : "Type a skill and press Enter"}
        disabled={skills.length >= MAX_MEMBER_SKILLS}
        onChange={(e) => {
          const text = e.target.value;
          if (text.includes(",")) onChange({ skills: addSkills(skills, text), skillDraft: "" });
          else onChange({ skillDraft: text });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitDraft();
          } else if (e.key === "Backspace" && !draft && skills.length) {
            onChange({ skills: skills.slice(0, -1) });
          }
        }}
        onBlur={commitDraft}
      />
    </div>
  );
}

function TeamMembersPage() {
  const [members, setMembers] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MEMBER_FORM);
  const [isSaving, setIsSaving] = useState(false);

  // Details panel (selected member is kept while it animates out)
  const [selectedId, setSelectedId] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoadError("");
    try {
      const res = await api.get("/team-members");
      setMembers(res.data.members);
      setIsLoaded(true);
    } catch (error) {
      setLoadError(getApiError(error, "Could not load team members.").message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    loadMembers();
  }, [loadMembers]);

  // Search + filters run on the server (GET /api/team-members?...)
  const filteredMembers = useFilteredList({
    enabled: isLoaded,
    path: "/team-members",
    listKey: "members",
    params: { search: search.trim(), role: roleFilter, department: departmentFilter, status: statusFilter },
    fullList: members,
    onError: setLoadError,
  });

  // Filter options come from the members that exist (incl. custom roles)
  const roleOptions = [...new Set(members.map((m) => m.role))].sort((a, b) => {
    const ia = TEAM_ROLES.indexOf(a);
    const ib = TEAM_ROLES.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
  const departmentOptions = [...new Set(members.map((m) => m.department).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );

  // A filter value can disappear (e.g. its last member was deleted)
  const activeRoleFilter = roleFilter === "All" || roleOptions.includes(roleFilter) ? roleFilter : "All";
  const activeDepartmentFilter =
    departmentFilter === "All" || departmentOptions.includes(departmentFilter) ? departmentFilter : "All";
  if (activeRoleFilter !== roleFilter) setRoleFilter("All");
  if (activeDepartmentFilter !== departmentFilter) setDepartmentFilter("All");

  const activeCount = members.filter((m) => m.status === "Active").length;
  const statCards = [
    { label: "Total Members", value: members.length, hint: "People in your workspace", icon: Users, tone: "violet" },
    { label: "Active Members", value: activeCount, hint: "Currently working", icon: UserCheck, tone: "green" },
    { label: "Inactive Members", value: members.length - activeCount, hint: "Not currently active", icon: UserX, tone: "slate" },
    { label: "Different Roles", value: roleOptions.length, hint: "Distinct roles in the team", icon: Shapes, tone: "blue" },
  ];

  const isFiltered =
    search.trim() !== "" || roleFilter !== "All" || departmentFilter !== "All" || statusFilter !== "All";

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("All");
    setDepartmentFilter("All");
    setStatusFilter("All");
  };

  const updateForm = (changes) => setForm((current) => ({ ...current, ...changes }));

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_MEMBER_FORM);
    setShowForm(true);
  };

  const openEdit = (member) => {
    setShowDetails(false);
    setEditingId(member.id);
    setForm(memberToForm(member));
    setShowForm(true);
  };

  const closeForm = () => setShowForm(false);

  const openDetails = (member) => {
    setSelectedId(member.id);
    setShowDetails(true);
  };

  const closeDetails = () => setShowDetails(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving) return;

    const role = form.roleChoice === CUSTOM_ROLE ? form.customRole.trim() : form.roleChoice;
    const name = form.name.trim();

    if (name.length < 2) {
      notify("Please enter a full name (at least 2 characters).", "error");
      return;
    }
    if (!role) {
      notify(form.roleChoice === CUSTOM_ROLE ? "Please type the custom role." : "Please choose a role.", "error");
      return;
    }

    const payload = {
      name,
      email: form.email.trim() || null,
      role,
      department: form.department.trim() || null,
      designation: form.designation.trim() || null,
      skills: addSkills(form.skills, form.skillDraft),
      status: form.status,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        const res = await api.put(`/team-members/${editingId}`, payload);
        setMembers((list) => list.map((m) => (m.id === editingId ? res.data.member : m)));
        notify(`${res.data.member.name} updated`);
      } else {
        const res = await api.post("/team-members", payload);
        setMembers((list) => [res.data.member, ...list]);
        notify(`${res.data.member.name} added to your team`);
      }
      setShowForm(false);
    } catch (error) {
      showApiError(error, editingId ? "Could not update the team member." : "Could not add the team member.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(member) {
    if (!window.confirm(`Remove ${member.name} from your workspace? This cannot be undone.`)) return;

    try {
      await api.delete(`/team-members/${member.id}`);
      setMembers((list) => list.filter((m) => m.id !== member.id));
      if (selectedId === member.id) setShowDetails(false);
      notify(`${member.name} removed from your team`);
    } catch (error) {
      showApiError(error, "Could not delete the team member.");
    }
  }

  const selected = members.find((m) => m.id === selectedId);

  const addButton = (
    <button className="primary-button" onClick={openCreate}>
      <UserPlus size={16} strokeWidth={2.2} />
      Add Team Member
    </button>
  );

  return (
    <section className="team-page page-enter">
      <PageHeading
        icon={Users}
        title="Team Members"
        text="Manage the people in your workspace: managers, developers, testers and more."
        action={addButton}
      />

      {loadError && (
        <div className="data-status error team-error" role="alert">
          <CircleAlert size={16} />
          <span>{loadError}</span>
          <button type="button" onClick={loadMembers}>
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      <StatCards cards={statCards} isDataLoaded={isLoaded} />

      <div className="project-filters team-filters">
        <div className="project-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, email or skill..."
            aria-label="Search team members"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="All">All Roles</option>
          {roleOptions.map((role) => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>

        <select
          className="filter-select"
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="All">All Departments</option>
          {departmentOptions.map((department) => (
            <option key={department} value={department}>{department}</option>
          ))}
        </select>

        <select
          className="filter-select"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <button className="clear-filters-button" onClick={clearFilters} disabled={!isFiltered}>
          Clear Filters
        </button>
      </div>

      <div className="members-grid">
        {!isLoaded && !loadError && <SkeletonCards count={6} />}

        {!isLoaded && loadError && (
          <div className="no-projects-message">
            <EmptyState
              icon={CircleAlert}
              title="Team members could not be loaded"
              text="Check that the backend is running, then try again."
              action={
                <button className="primary-button" onClick={loadMembers}>
                  <RefreshCw size={16} />
                  Retry
                </button>
              }
            />
          </div>
        )}

        {filteredMembers.map((member, index) => (
          <MemberCard
            key={member.id}
            member={member}
            index={index}
            onOpen={openDetails}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        ))}

        {isLoaded && filteredMembers.length === 0 && (
          <div className="no-projects-message">
            {members.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No team members yet"
                text="Add the managers, developers, testers and designers you work with."
                action={addButton}
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No members found"
                text="Try changing your search or filter criteria."
                action={
                  <button className="cancel-button" onClick={clearFilters}>
                    Clear Filters
                  </button>
                }
              />
            )}
          </div>
        )}
      </div>

      {/* Add / Edit member */}
      <Modal
        open={showForm}
        onClose={closeForm}
        className="deployment-modal member-modal"
        label={editingId ? "Edit Team Member" : "Add Team Member"}
      >
        <ModalHeader
          icon={editingId ? UserPen : UserPlus}
          title={editingId ? "Edit Team Member" : "Add Team Member"}
          subtitle={
            editingId
              ? "Update this person's details."
              : "Team members don't need a DevTrack login."
          }
          onClose={closeForm}
        />

        <form onSubmit={handleSubmit} noValidate>
          <div className="deployment-form-grid">
            <div className="deployment-form-group form-span-2">
              <label htmlFor="member-name">
                Full Name <span className="required-mark">*</span>
              </label>
              <input
                id="member-name"
                type="text"
                placeholder="e.g. Priya Sharma"
                maxLength={100}
                value={form.name}
                onChange={(e) => updateForm({ name: e.target.value })}
                autoFocus
              />
            </div>

            <div className="deployment-form-group">
              <label htmlFor="member-email">Email</label>
              <input
                id="member-email"
                type="email"
                placeholder="name@company.com (optional)"
                maxLength={254}
                value={form.email}
                onChange={(e) => updateForm({ email: e.target.value })}
              />
            </div>

            <div className="deployment-form-group">
              <label htmlFor="member-role">
                Role <span className="required-mark">*</span>
              </label>
              <select
                id="member-role"
                value={form.roleChoice}
                onChange={(e) => updateForm({ roleChoice: e.target.value })}
              >
                <option value="">Select a role</option>
                {TEAM_ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
                <option value={CUSTOM_ROLE}>Custom role...</option>
              </select>
            </div>

            {form.roleChoice === CUSTOM_ROLE && (
              <div className="deployment-form-group form-span-2 custom-role-field">
                <label htmlFor="member-custom-role">
                  Custom Role <span className="required-mark">*</span>
                </label>
                <input
                  id="member-custom-role"
                  type="text"
                  placeholder="e.g. Scrum Master"
                  maxLength={60}
                  value={form.customRole}
                  onChange={(e) => updateForm({ customRole: e.target.value })}
                  autoFocus
                />
              </div>
            )}

            <div className="deployment-form-group">
              <label htmlFor="member-department">Department</label>
              <input
                id="member-department"
                type="text"
                placeholder="e.g. Engineering"
                maxLength={100}
                list="member-department-options"
                value={form.department}
                onChange={(e) => updateForm({ department: e.target.value })}
              />
              <datalist id="member-department-options">
                {departmentOptions.map((department) => (
                  <option key={department} value={department} />
                ))}
              </datalist>
            </div>

            <div className="deployment-form-group">
              <label htmlFor="member-designation">Designation</label>
              <input
                id="member-designation"
                type="text"
                placeholder="e.g. Senior Engineer"
                maxLength={100}
                value={form.designation}
                onChange={(e) => updateForm({ designation: e.target.value })}
              />
            </div>

            <div className="deployment-form-group form-span-2">
              <label htmlFor="member-skills">Skills</label>
              <SkillsInput skills={form.skills} draft={form.skillDraft} onChange={updateForm} />
              <small className="field-hint">Press Enter or comma to add. Up to {MAX_MEMBER_SKILLS} skills.</small>
            </div>

            <div className="deployment-form-group form-span-2">
              <span className="field-label" id="member-status-label">Status</span>
              <div className="segmented" role="radiogroup" aria-labelledby="member-status-label">
                {["Active", "Inactive"].map((status) => (
                  <button
                    type="button"
                    key={status}
                    role="radio"
                    aria-checked={form.status === status}
                    className={`segmented-option ${form.status === status ? "selected" : ""} ${status.toLowerCase()}`}
                    onClick={() => updateForm({ status })}
                  >
                    {status === "Active" ? <UserCheck size={15} /> : <UserX size={15} />}
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={isSaving}>
              {isSaving && <LoaderCircle size={16} className="spin" />}
              {isSaving ? "Saving..." : editingId ? "Save Changes" : "Add Member"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member details */}
      <Modal
        open={showDetails && Boolean(selected)}
        onClose={closeDetails}
        closeOnBackdrop
        overlayClassName="deployment-details-overlay"
        className="deployment-details-modal member-details-modal"
        label="Team member details"
      >
        {selected && (
          <>
            <div className="member-details-header">
              <MemberAvatar name={selected.name} size="large" />
              <div className="modal-header-text">
                <span className="deployment-details-label">Team member</span>
                <h2>{selected.name}</h2>
                <p>{selected.designation || selected.role}</p>
              </div>
              <button className="icon-button deployment-details-close" aria-label="Close" onClick={closeDetails}>
                <X size={18} />
              </button>
            </div>

            <div className="deployment-details-grid">
              <div className="deployment-detail-item">
                <span>
                  <Mail size={14} />
                  Email
                </span>
                <strong className={selected.email ? "" : "muted"}>{selected.email || "Not provided"}</strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <IdCard size={14} />
                  Role
                </span>
                <strong>
                  <RoleBadge role={selected.role} />
                </strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <Building2 size={14} />
                  Department
                </span>
                <strong className={selected.department ? "" : "muted"}>
                  {selected.department || "Not provided"}
                </strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <BriefcaseBusiness size={14} />
                  Designation
                </span>
                <strong className={selected.designation ? "" : "muted"}>
                  {selected.designation || "Not provided"}
                </strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <UserCheck size={14} />
                  Status
                </span>
                <strong>
                  <MemberStatus status={selected.status} />
                </strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <CalendarPlus size={14} />
                  Added
                </span>
                <strong>{formatTimestamp(selected.createdAt)}</strong>
              </div>
              <div className="deployment-detail-item">
                <span>
                  <Clock3 size={14} />
                  Last Updated
                </span>
                <strong title={new Date(selected.updatedAt).toLocaleString()}>
                  {formatTimestamp(selected.updatedAt)} · {timeAgo(selected.updatedAt)}
                </strong>
              </div>
            </div>

            <div className="deployment-detail-notes">
              <span>
                <Sparkles size={13} />
                Skills
              </span>
              {selected.skills.length ? (
                <SkillBadges skills={selected.skills} />
              ) : (
                <p className="muted">No skills added yet.</p>
              )}
            </div>

            <div className="deployment-details-footer">
              <button className="cancel-button" onClick={() => openEdit(selected)}>
                Edit Member
              </button>
              <button className="primary-button" onClick={closeDetails}>
                Close Details
              </button>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}

// ---------------------------------------------------------------
// Project Teams: each project's own team, built from workspace members.
// Data: /api/project-teams (assignments) + /api/team-members (people).
// An assignment is { id, project, teamMember: {...}, projectRole,
// isProjectManager, assignedAt }; one member can be on many projects.
// ---------------------------------------------------------------

const ROLE_TONES = ["violet", "blue", "cyan", "green", "amber", "pink", "orange"];

// Manager first, then in the order people joined
function sortTeam(rows) {
  return [...rows].sort(
    (a, b) =>
      Number(b.isProjectManager) - Number(a.isProjectManager) ||
      new Date(a.assignedAt) - new Date(b.assignedAt)
  );
}

// [{ role, count, tone }], most common role first
function roleDistribution(team) {
  const counts = new Map();
  for (const row of team) counts.set(row.projectRole, (counts.get(row.projectRole) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([role, count], index) => ({ role, count, tone: ROLE_TONES[index % ROLE_TONES.length] }));
}

function AvatarStack({ team, max = 5 }) {
  const shown = team.slice(0, max);
  const hidden = team.length - shown.length;
  return (
    <div className="avatar-stack">
      {shown.map((row) => (
        <span
          key={row.id}
          className={`member-avatar tiny tone-${avatarTone(row.teamMember.name)}`}
          title={`${row.teamMember.name} – ${row.projectRole}`}
        >
          {initialsOf(row.teamMember.name)}
        </span>
      ))}
      {hidden > 0 && (
        <span className="member-avatar tiny more" title={team.slice(max).map((r) => r.teamMember.name).join(", ")}>
          +{hidden}
        </span>
      )}
    </div>
  );
}

function RoleDistribution({ team, limit = 3 }) {
  const roles = roleDistribution(team);
  const hidden = roles.slice(limit);
  return (
    <div className="role-distribution">
      <div className="role-bar" aria-hidden="true">
        {roles.map(({ role, count, tone }) => (
          <span key={role} className={`tone-${tone}`} style={{ flex: count }} />
        ))}
      </div>
      <div className="role-legend">
        {roles.slice(0, limit).map(({ role, count, tone }) => (
          <span key={role} className={`tone-${tone}`}>
            <i aria-hidden="true" />
            {role}
            <b>{count}</b>
          </span>
        ))}
        {hidden.length > 0 && (
          <span className="more" title={hidden.map((r) => `${r.role} (${r.count})`).join(", ")}>
            +{hidden.length} more
          </span>
        )}
      </div>
    </div>
  );
}

function ProjectTeamCard({ project, team, assignedTasks, index, onView, onManage }) {
  const { icon: Icon, tone } = getProjectVisual(project.name);
  const manager = team.find((row) => row.isProjectManager);

  return (
    <article className={`project-card team-card tone-${tone}`} style={{ "--stagger": index }}>
      <div className="project-top">
        <span className="project-icon">
          <Icon size={20} strokeWidth={1.9} />
        </span>
        <span className={`status ${project.status === "Completed" ? "completed-status" : "active-status"}`}>
          <span className="status-dot" />
          {project.status}
        </span>
      </div>

      <h3>{project.name}</h3>

      <div className="team-card-manager">
        <span className="team-card-label">
          <Crown size={13} />
          Project Manager
        </span>
        {manager ? (
          <span className="team-card-manager-name">
            <MemberAvatar name={manager.teamMember.name} size="tiny" />
            {manager.teamMember.name}
          </span>
        ) : (
          <span className="team-card-muted">Not assigned</span>
        )}
      </div>

      {team.length > 0 ? (
        <>
          <div className="team-card-row">
            <span className="team-card-count">
              <Users size={14} />
              {team.length} {team.length === 1 ? "member" : "members"}
              <span className="team-card-tasks" title="Tasks assigned to this team">
                <ListChecks size={13} />
                {assignedTasks} {assignedTasks === 1 ? "task" : "tasks"}
              </span>
            </span>
            <AvatarStack team={team} />
          </div>
          <RoleDistribution team={team} />
        </>
      ) : (
        <div className="team-card-empty">
          <Users size={16} />
          No team members yet
        </div>
      )}

      <div className="project-actions">
        <button className="edit-button" onClick={() => onView(project.id)}>
          <Eye size={14} />
          View Team
        </button>
        <button className="edit-button manage-team-button" onClick={() => onManage(project.id)}>
          <UserCog size={14} />
          Manage Team
        </button>
      </div>
    </article>
  );
}

// One person on the project team. In manage mode the project role is an
// editable field (Enter saves, Escape resets).
// Task workload of one member on one project: counts + a stacked bar
function MemberWorkload({ workload }) {
  if (!workload || workload.total === 0) {
    return (
      <div className="member-workload empty">
        <ListChecks size={13} />
        No tasks assigned on this project
      </div>
    );
  }

  const { total, todo, inProgress, completed } = workload;
  const pct = (n) => `${(n / total) * 100}%`;
  const donePct = Math.round((completed / total) * 100);

  return (
    <div className="member-workload">
      <div className="workload-counts">
        <span className="workload-total">
          <ListChecks size={13} />
          {total} {total === 1 ? "task" : "tasks"}
        </span>
        <span className="workload-chip pending">{todo} pending</span>
        <span className="workload-chip progress">{inProgress} in progress</span>
        <span className="workload-chip done">{completed} completed</span>
        <span className="workload-percent">{donePct}% done</span>
      </div>
      <div
        className="workload-bar"
        role="img"
        aria-label={`${completed} of ${total} tasks completed, ${inProgress} in progress, ${todo} pending`}
      >
        <span className="done" style={{ width: pct(completed) }} />
        <span className="progress" style={{ width: pct(inProgress) }} />
        <span className="pending" style={{ width: pct(todo) }} />
      </div>
    </div>
  );
}

function TeamRow({ row, index, workload, canManage, isExpanded, isBusy, onToggle, onSaveRole, onMakeManager, onRemove }) {
  const member = row.teamMember;
  const [roleDraft, setRoleDraft] = useState(row.projectRole);
  const isDirty = roleDraft.trim() !== "" && roleDraft.trim() !== row.projectRole;
  const saveRole = () => {
    if (isDirty) onSaveRole(row, roleDraft.trim());
  };

  return (
    <li
      className={`team-row ${row.isProjectManager ? "is-manager" : ""} ${isExpanded ? "expanded" : ""}`}
      style={{ "--stagger": index }}
    >
      <div className="team-row-main">
        <MemberAvatar name={member.name} size="small" />

        <div className="team-row-identity">
          <strong>
            <span className="team-row-name">{member.name}</span>
            {row.isProjectManager && (
              <span className="manager-badge">
                <Crown size={11} />
                Manager
              </span>
            )}
            {member.status === "Inactive" && <span className="inactive-tag">Inactive</span>}
          </strong>
          <span>{member.email || member.role}</span>
        </div>

        <div className="team-row-role">
          {canManage ? (
            <div className={`role-editor ${isDirty ? "dirty" : ""}`}>
              <input
                type="text"
                value={roleDraft}
                list="project-role-options"
                maxLength={60}
                aria-label={`Project role for ${member.name}`}
                disabled={isBusy}
                onChange={(e) => setRoleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveRole();
                  } else if (e.key === "Escape" && isDirty) {
                    e.stopPropagation();
                    setRoleDraft(row.projectRole);
                  }
                }}
              />
              {isDirty && (
                <button
                  type="button"
                  className="role-save"
                  aria-label={`Save role for ${member.name}`}
                  title="Save role"
                  onClick={saveRole}
                  disabled={isBusy}
                >
                  {isBusy ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />}
                </button>
              )}
            </div>
          ) : (
            <RoleBadge role={row.projectRole} />
          )}
        </div>

        <div className="team-row-actions">
          <button
            type="button"
            className={`icon-button row-toggle ${isExpanded ? "open" : ""}`}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Hide" : "View"} details for ${member.name}`}
            title={isExpanded ? "Hide details" : "View details"}
            onClick={onToggle}
          >
            <ChevronDown size={16} />
          </button>
          {canManage && !row.isProjectManager && (
            <button
              type="button"
              className="icon-button row-manager"
              aria-label={`Make ${member.name} project manager`}
              title="Make project manager"
              onClick={() => onMakeManager(member)}
              disabled={isBusy}
            >
              <Crown size={15} />
            </button>
          )}
          {canManage && (
            <button
              type="button"
              className="icon-button row-remove"
              aria-label={`Remove ${member.name} from project`}
              title="Remove from project"
              onClick={() => onRemove(row)}
              disabled={isBusy}
            >
              <UserMinus size={15} />
            </button>
          )}
        </div>
      </div>

      <MemberWorkload workload={workload} />

      {isExpanded && (
        <div className="team-row-details">
          <dl>
            <div>
              <dt>Workspace role</dt>
              <dd>{member.role}</dd>
            </div>
            <div>
              <dt>Project role</dt>
              <dd>{row.projectRole}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd className={member.email ? "" : "muted"}>{member.email || "Not provided"}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd className={member.department ? "" : "muted"}>{member.department || "Not provided"}</dd>
            </div>
            <div>
              <dt>Designation</dt>
              <dd className={member.designation ? "" : "muted"}>{member.designation || "Not provided"}</dd>
            </div>
            <div>
              <dt>On this project since</dt>
              <dd>{formatTimestamp(row.assignedAt)}</dd>
            </div>
          </dl>
          {member.skills.length > 0 ? (
            <SkillBadges skills={member.skills} />
          ) : (
            <p className="member-no-skills">No skills added</p>
          )}
        </div>
      )}
    </li>
  );
}

// Picker for adding workspace members who are not on the project yet.
// Each person's project role starts as their workspace role.
function AddMembersPanel({ available, totalMembers, busyKey, onAdd, onClose }) {
  const [search, setSearch] = useState("");
  const [roles, setRoles] = useState({});

  const query = search.trim().toLowerCase();
  const list = query
    ? available.filter((m) =>
        [m.name, m.email, m.role, m.department, ...m.skills].some((value) => value?.toLowerCase().includes(query))
      )
    : available;

  return (
    <section className="add-members-panel" aria-label="Add team members">
      <div className="add-members-head">
        <h3>
          <UserPlus size={16} />
          Add team members
        </h3>
        <button type="button" className="icon-button" aria-label="Close add members" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {totalMembers === 0 ? (
        <p className="add-members-note">
          Your workspace has no team members yet. <Link to="/team-members">Add team members</Link> first, then
          assign them here.
        </p>
      ) : available.length === 0 ? (
        <p className="add-members-note">Everyone in your workspace is already on this project.</p>
      ) : (
        <>
          <div className="project-search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search by name, role or skill..."
              aria-label="Search workspace members"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <ul className="add-members-list">
            {list.map((member) => {
              const role = roles[member.id] ?? member.role;
              const isBusy = busyKey === `add-${member.id}`;
              return (
                <li key={member.id}>
                  <MemberAvatar name={member.name} size="small" />
                  <div className="team-row-identity">
                    <strong>
                      <span className="team-row-name">{member.name}</span>
                      {member.status === "Inactive" && <span className="inactive-tag">Inactive</span>}
                    </strong>
                    <span>
                      {member.role}
                      {member.department ? ` · ${member.department}` : ""}
                    </span>
                  </div>
                  <input
                    type="text"
                    className="add-member-role"
                    value={role}
                    list="project-role-options"
                    maxLength={60}
                    placeholder="Project role"
                    aria-label={`Project role for ${member.name}`}
                    onChange={(e) => setRoles((current) => ({ ...current, [member.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && role.trim() && !busyKey) onAdd(member, role.trim());
                    }}
                  />
                  <button
                    type="button"
                    className="primary-button add-member-button"
                    disabled={Boolean(busyKey) || !role.trim()}
                    onClick={() => onAdd(member, role.trim())}
                    aria-label={`Add ${member.name} to project`}
                  >
                    {isBusy ? <LoaderCircle size={15} className="spin" /> : <Plus size={15} />}
                    Add
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="add-members-empty">No members match "{search.trim()}".</li>}
          </ul>
        </>
      )}
    </section>
  );
}

function ProjectTeamsPage({ projects, isProjectsLoaded }) {
  const [assignments, setAssignments] = useState([]);
  const [members, setMembers] = useState([]);
  // [{ project, teamMember, total, todo, inProgress, completed }] from tasks
  const [workload, setWorkload] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [staffingFilter, setStaffingFilter] = useState("All");

  // Team modal
  const [openProjectId, setOpenProjectId] = useState(null);
  const [showTeam, setShowTeam] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [busyKey, setBusyKey] = useState("");

  const loadData = useCallback(async () => {
    setLoadError("");
    try {
      const [teamsRes, membersRes, workloadRes] = await Promise.all([
        api.get("/project-teams"),
        api.get("/team-members"),
        api.get("/project-teams/workload"),
      ]);
      setAssignments(teamsRes.data.assignments);
      setMembers(membersRes.data.members);
      setWorkload(workloadRes.data.workload);
      setIsLoaded(true);
    } catch (error) {
      setLoadError(getApiError(error, "Could not load project teams.").message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    loadData();
  }, [loadData]);

  const isReady = isLoaded && isProjectsLoaded;

  // projectId -> sorted team
  const teamsByProject = new Map();
  for (const row of assignments) {
    if (!teamsByProject.has(row.project)) teamsByProject.set(row.project, []);
    teamsByProject.get(row.project).push(row);
  }
  const teamOf = (projectId) => sortTeam(teamsByProject.get(projectId) ?? []);

  const workloadByKey = new Map(workload.map((w) => [`${w.project}:${w.teamMember}`, w]));
  const workloadOf = (projectId, memberId) => workloadByKey.get(`${projectId}:${memberId}`);
  const projectTaskCount = (projectId) =>
    workload.filter((w) => w.project === projectId).reduce((sum, w) => sum + w.total, 0);

  const staffedCount = projects.filter((p) => teamsByProject.has(p.id)).length;
  const withoutManager = projects.filter((p) => !teamOf(p.id).some((row) => row.isProjectManager)).length;
  const assignedPeople = new Set(assignments.map((row) => row.teamMember.id)).size;

  const statCards = [
    { label: "Total Projects", value: projects.length, hint: "Projects in your workspace", icon: FolderKanban, tone: "violet" },
    { label: "Projects With Teams", value: staffedCount, hint: "Have at least one member", icon: Network, tone: "blue" },
    { label: "Assigned Members", value: assignedPeople, hint: `Of ${members.length} in your workspace`, icon: UserCheck, tone: "green" },
    { label: "Without Manager", value: withoutManager, hint: "No project manager yet", icon: Crown, tone: "amber" },
  ];

  const query = search.trim().toLowerCase();
  const filteredProjects = projects.filter((project) => {
    const team = teamsByProject.get(project.id) ?? [];
    if (statusFilter !== "All" && project.status !== statusFilter) return false;
    if (staffingFilter === "With team" && team.length === 0) return false;
    if (staffingFilter === "No team" && team.length > 0) return false;
    if (staffingFilter === "No manager" && team.some((row) => row.isProjectManager)) return false;
    if (!query) return true;
    return (
      project.name.toLowerCase().includes(query) ||
      team.some((row) => row.teamMember.name.toLowerCase().includes(query) || row.projectRole.toLowerCase().includes(query))
    );
  });

  const isFiltered = query !== "" || statusFilter !== "All" || staffingFilter !== "All";
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setStaffingFilter("All");
  };

  // ----- team modal -----
  const openProject = projects.find((p) => p.id === openProjectId);
  const team = openProject ? teamOf(openProject.id) : [];
  const manager = team.find((row) => row.isProjectManager);
  const onTeam = new Set(team.map((row) => row.teamMember.id));
  const available = members.filter((m) => !onTeam.has(m.id));

  const openTeam = (projectId, manage) => {
    setOpenProjectId(projectId);
    setCanManage(manage);
    setShowAdd(false);
    setExpandedId(null);
    setShowTeam(true);
  };
  const closeTeam = useCallback(() => setShowTeam(false), []);

  const replaceProjectTeam = (projectId, rows) =>
    setAssignments((list) => [...list.filter((row) => row.project !== projectId), ...rows]);

  // Runs one team change; after a failure the data is reloaded, because
  // another tab may have changed the team in the meantime.
  async function runChange(key, request, fallback) {
    setBusyKey(key);
    try {
      await request();
      return true;
    } catch (error) {
      showApiError(error, fallback);
      if ([404, 409].includes(error.response?.status)) loadData();
      return false;
    } finally {
      setBusyKey("");
    }
  }

  const addMember = (member, projectRole) =>
    runChange(
      `add-${member.id}`,
      async () => {
        const res = await api.post(`/project-teams/${openProject.id}/members`, {
          teamMember: member.id,
          projectRole,
        });
        setAssignments((list) => [...list, res.data.assignment]);
        notify(`${member.name} added to ${openProject.name}`);
      },
      "Could not add the team member."
    );

  const saveRole = (row, projectRole) =>
    runChange(
      `row-${row.id}`,
      async () => {
        const res = await api.patch(`/project-teams/${openProject.id}/members/${row.teamMember.id}`, { projectRole });
        setAssignments((list) => list.map((r) => (r.id === row.id ? res.data.assignment : r)));
        notify(`${row.teamMember.name} is now ${projectRole} on ${openProject.name}`);
      },
      "Could not change the project role."
    );

  const removeMember = (row) => {
    const name = row.teamMember.name;
    const tasks = workloadOf(openProject.id, row.teamMember.id)?.total ?? 0;
    const note =
      (row.isProjectManager ? " The project will have no project manager." : "") +
      (tasks ? ` Their ${tasks} task${tasks === 1 ? "" : "s"} on this project will become unassigned.` : "");
    if (!window.confirm(`Remove ${name} from "${openProject.name}"? They stay in your workspace.${note}`)) return;

    runChange(
      `row-${row.id}`,
      async () => {
        await api.delete(`/project-teams/${openProject.id}/members/${row.teamMember.id}`);
        setAssignments((list) => list.filter((r) => r.id !== row.id));
        // the server unassigned their tasks on this project
        setWorkload((list) =>
          list.filter((w) => !(w.project === openProject.id && w.teamMember === row.teamMember.id))
        );
        if (expandedId === row.id) setExpandedId(null);
        notify(`${name} removed from ${openProject.name}`);
      },
      "Could not remove the team member."
    );
  };

  const makeManager = (member) => {
    if (manager?.teamMember.id === member.id) return;
    const steps = [];
    if (manager) steps.push(`This replaces ${manager.teamMember.name}, who stays on the team.`);
    if (!onTeam.has(member.id)) steps.push(`${member.name} will be added to the team.`);
    if (
      steps.length &&
      !window.confirm(`Make ${member.name} the project manager of "${openProject.name}"?\n\n${steps.join("\n")}`)
    ) {
      return;
    }

    runChange(
      "manager",
      async () => {
        const res = await api.put(`/project-teams/${openProject.id}/manager`, { teamMember: member.id });
        replaceProjectTeam(openProject.id, res.data.team);
        notify(`${member.name} is now the project manager`);
      },
      "Could not assign the project manager."
    );
  };

  const clearManager = () => {
    if (!manager) return;
    if (!window.confirm(`Remove the project manager role from ${manager.teamMember.name}? They stay on the team.`)) return;

    runChange(
      "manager",
      async () => {
        const res = await api.delete(`/project-teams/${openProject.id}/manager`);
        replaceProjectTeam(openProject.id, res.data.team);
        notify(`${openProject.name} has no project manager now`);
      },
      "Could not remove the project manager."
    );
  };

  const visual = openProject ? getProjectVisual(openProject.name) : null;

  return (
    <section className="project-teams-page page-enter">
      <PageHeading
        icon={Network}
        title="Project Teams"
        text="Give every project its own team, project roles and a project manager."
        action={
          <Link className="view-all-button" to="/team-members">
            <Users size={16} />
            Team Members
          </Link>
        }
      />

      {loadError && (
        <div className="data-status error team-error" role="alert">
          <CircleAlert size={16} />
          <span>{loadError}</span>
          <button type="button" onClick={loadData}>
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      <StatCards cards={statCards} isDataLoaded={isReady} />

      <div className="project-filters team-filters">
        <div className="project-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search projects, members or roles..."
            aria-label="Search project teams"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          aria-label="Filter by project status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          className="filter-select"
          aria-label="Filter by team"
          value={staffingFilter}
          onChange={(e) => setStaffingFilter(e.target.value)}
        >
          <option value="All">All Teams</option>
          <option value="With team">With team</option>
          <option value="No team">Without team</option>
          <option value="No manager">Without manager</option>
        </select>

        <button className="clear-filters-button" onClick={clearFilters} disabled={!isFiltered}>
          Clear Filters
        </button>
      </div>

      <div className="projects-grid team-cards-grid">
        {!isReady && !loadError && <SkeletonCards count={3} />}

        {!isLoaded && loadError && (
          <div className="no-projects-message">
            <EmptyState
              icon={CircleAlert}
              title="Project teams could not be loaded"
              text="Check that the backend is running, then try again."
              action={
                <button className="primary-button" onClick={loadData}>
                  <RefreshCw size={16} />
                  Retry
                </button>
              }
            />
          </div>
        )}

        {isReady &&
          filteredProjects.map((project, index) => (
            <ProjectTeamCard
              key={project.id}
              project={project}
              team={teamOf(project.id)}
              assignedTasks={projectTaskCount(project.id)}
              index={index}
              onView={(id) => openTeam(id, false)}
              onManage={(id) => openTeam(id, true)}
            />
          ))}

        {isReady && filteredProjects.length === 0 && (
          <div className="no-projects-message">
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No projects yet"
                text="Create a project first, then build its team here."
                action={
                  <Link className="primary-button" to="/projects">
                    <FolderKanban size={16} />
                    Go to My Projects
                  </Link>
                }
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No projects found"
                text="Try changing your search or filter criteria."
                action={
                  <button className="cancel-button" onClick={clearFilters}>
                    Clear Filters
                  </button>
                }
              />
            )}
          </div>
        )}
      </div>

      {/* Project team (view / manage) */}
      <Modal
        open={showTeam && Boolean(openProject)}
        onClose={closeTeam}
        closeOnBackdrop
        className="team-modal"
        label={openProject ? `${openProject.name} team` : "Project team"}
      >
        {openProject && (
          <>
            <div className="team-modal-header">
              <span className={`project-icon tone-${visual.tone}`}>
                {createElement(visual.icon, { size: 20, strokeWidth: 1.9 })}
              </span>
              <div className="modal-header-text">
                <span className="deployment-details-label">Project team</span>
                <h2>{openProject.name}</h2>
                <p>
                  {team.length} {team.length === 1 ? "member" : "members"} · {openProject.status}
                </p>
              </div>
              <button type="button" className="icon-button modal-close" aria-label="Close" onClick={closeTeam}>
                <X size={18} />
              </button>
            </div>

            <div className="segmented team-mode" role="tablist" aria-label="Team mode">
              <button
                type="button"
                role="tab"
                aria-selected={!canManage}
                className={`segmented-option ${!canManage ? "selected mode" : ""}`}
                onClick={() => {
                  setCanManage(false);
                  setShowAdd(false);
                }}
              >
                <Eye size={15} />
                View Team
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={canManage}
                className={`segmented-option ${canManage ? "selected mode" : ""}`}
                onClick={() => setCanManage(true)}
              >
                <UserCog size={15} />
                Manage Team
              </button>
            </div>

            <section className="team-manager-card">
              <span className="team-section-label">
                <Crown size={14} />
                Project Manager
              </span>

              {manager ? (
                <div className="team-manager-person">
                  <MemberAvatar name={manager.teamMember.name} size="small" />
                  <div className="team-row-identity">
                    <strong>
                      <span className="team-row-name">{manager.teamMember.name}</span>
                    </strong>
                    <span>{manager.projectRole}</span>
                  </div>
                </div>
              ) : (
                <p className="team-card-muted">No project manager assigned yet.</p>
              )}

              {canManage && (
                <div className="team-manager-controls">
                  <select
                    value=""
                    aria-label={manager ? "Change project manager" : "Assign project manager"}
                    disabled={busyKey === "manager" || members.length === 0}
                    onChange={(e) => {
                      const member = members.find((m) => m.id === e.target.value);
                      if (member) makeManager(member);
                    }}
                  >
                    <option value="">
                      {members.length === 0
                        ? "No team members in workspace"
                        : manager
                          ? "Change manager..."
                          : "Assign a manager..."}
                    </option>
                    {members
                      .filter((m) => m.id !== manager?.teamMember.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} – {m.role}
                          {onTeam.has(m.id) ? "" : " (not on team)"}
                          {m.status === "Inactive" ? " · Inactive" : ""}
                        </option>
                      ))}
                  </select>
                  {manager && (
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={clearManager}
                      disabled={busyKey === "manager"}
                    >
                      Remove manager role
                    </button>
                  )}
                </div>
              )}
            </section>

            <div className="team-section-head">
              <span className="team-section-label">
                <Users size={14} />
                Team Members ({team.length})
              </span>
              {canManage && !showAdd && team.length > 0 && (
                <button type="button" className="primary-button" onClick={() => setShowAdd(true)}>
                  <UserPlus size={16} />
                  Add Team Member
                </button>
              )}
            </div>

            {canManage && showAdd && (
              <AddMembersPanel
                available={available}
                totalMembers={members.length}
                busyKey={busyKey}
                onAdd={addMember}
                onClose={() => setShowAdd(false)}
              />
            )}

            {team.length > 0 ? (
              <ul className={`team-list ${canManage ? "managing" : ""}`}>
                {team.map((row, index) => (
                  <TeamRow
                    key={`${row.id}-${row.projectRole}`}
                    row={row}
                    index={index}
                    workload={workloadOf(openProject.id, row.teamMember.id)}
                    canManage={canManage}
                    isExpanded={expandedId === row.id}
                    isBusy={busyKey === `row-${row.id}` || busyKey === "manager"}
                    onToggle={() => setExpandedId((id) => (id === row.id ? null : row.id))}
                    onSaveRole={saveRole}
                    onMakeManager={makeManager}
                    onRemove={removeMember}
                  />
                ))}
              </ul>
            ) : (
              !showAdd && (
                <EmptyState
                  icon={Users}
                  title="No team yet"
                  text="Add people from your workspace and give each one a role on this project."
                  action={
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => {
                        setCanManage(true);
                        setShowAdd(true);
                      }}
                    >
                      <UserPlus size={16} />
                      Add Team Member
                    </button>
                  }
                />
              )
            )}

            <datalist id="project-role-options">
              {TEAM_ROLES.filter((role) => role !== "Other").map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
          </>
        )}
      </Modal>
    </section>
  );
}

// ---------------------------------------------------------------
// Task assignment (tasks are assigned to project team members)
// task.assignee = { id, name, role, status, projectRole } or null.
// Older tasks may only have a typed name in task.assignedTo.
// ---------------------------------------------------------------

function UnassignedAvatar() {
  return (
    <span className="unassigned-avatar" aria-hidden="true">
      <UserRound size={13} />
    </span>
  );
}

// Who a task is assigned to: member + project role, an old typed name, or
// "Unassigned"
function TaskAssignee({ task, compact = false }) {
  if (task.assignee) {
    return (
      <span className={`task-assignee-chip ${compact ? "compact" : ""}`}>
        <MemberAvatar name={task.assignee.name} size="tiny" />
        <span className="task-assignee-text">
          <span className="assignee-name">{task.assignee.name}</span>
          {!compact && task.assignee.projectRole && (
            <span className="assignee-role">{task.assignee.projectRole}</span>
          )}
        </span>
      </span>
    );
  }

  if (task.assignedTo) {
    return (
      <span className={`task-assignee-chip legacy ${compact ? "compact" : ""}`}>
        <MemberAvatar name={task.assignedTo} size="tiny" />
        <span className="task-assignee-text">
          <span className="assignee-name">{task.assignedTo}</span>
          {!compact && (
            <span className="assignee-role" title="Typed name from before team assignment; not linked to a team member">
              Not linked to a member
            </span>
          )}
        </span>
      </span>
    );
  }

  return (
    <span className="task-assignee-chip unassigned">
      <UnassignedAvatar />
      <span className="assignee-name">Unassigned</span>
    </span>
  );
}

// Searchable dropdown of the selected project's team (plus "Unassigned").
// value = TeamMember id or null.
function AssigneePicker({ team, isLoading, error, value, onChange, projectName, legacyName, notice, onLeave }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!boxRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const selected = team.find((row) => row.teamMember.id === value);
  const search = query.trim().toLowerCase();
  const options = search
    ? team.filter(
        (row) => row.teamMember.name.toLowerCase().includes(search) || row.projectRole.toLowerCase().includes(search)
      )
    : team;

  const choose = (member) => {
    onChange(member);
    setOpen(false);
    setQuery("");
  };

  return (
    <div
      className={`assignee-picker ${open ? "open" : ""}`}
      ref={boxRef}
      onKeyDown={(e) => {
        // Escape closes only the dropdown, not the whole modal
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        id="task-assignee"
        className="assignee-picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={isLoading}
        onClick={() => {
          setQuery("");
          setOpen((current) => !current);
        }}
      >
        {isLoading ? (
          <>
            <LoaderCircle size={15} className="spin" />
            <span className="picker-placeholder">Loading project team...</span>
          </>
        ) : selected ? (
          <>
            <MemberAvatar name={selected.teamMember.name} size="tiny" />
            <span className="picker-name">{selected.teamMember.name}</span>
            <span className="picker-role">{selected.projectRole}</span>
          </>
        ) : (
          <>
            <UnassignedAvatar />
            <span className="picker-placeholder">Unassigned</span>
          </>
        )}
        <ChevronDown size={16} className="picker-chevron" />
      </button>

      {open && (
        <div className="assignee-picker-menu" role="listbox" aria-label="Assign to a team member">
          {team.length > 0 && (
            <div className="picker-search">
              <Search size={14} />
              <input
                type="text"
                autoFocus
                value={query}
                placeholder="Search team by name or role..."
                aria-label="Search project team"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (options[0]) choose(options[0].teamMember);
                  }
                }}
              />
            </div>
          )}

          <div className="picker-options">
            <button
              type="button"
              role="option"
              aria-selected={!value}
              className={`picker-option ${!value ? "selected" : ""}`}
              onClick={() => choose(null)}
            >
              <UnassignedAvatar />
              <span className="picker-option-text">
                <span className="picker-name">Unassigned</span>
              </span>
              {!value && <Check size={15} className="picker-check" />}
            </button>

            {options.map((row) => (
              <button
                type="button"
                role="option"
                key={row.id}
                aria-selected={row.teamMember.id === value}
                className={`picker-option ${row.teamMember.id === value ? "selected" : ""}`}
                onClick={() => choose(row.teamMember)}
              >
                <MemberAvatar name={row.teamMember.name} size="tiny" />
                <span className="picker-option-text">
                  <span className="picker-name">
                    {row.teamMember.name}
                    {row.isProjectManager && <Crown size={12} className="picker-crown" />}
                    {row.teamMember.status === "Inactive" && <span className="inactive-tag">Inactive</span>}
                  </span>
                  <span className="picker-role">{row.projectRole}</span>
                </span>
                {row.teamMember.id === value && <Check size={15} className="picker-check" />}
              </button>
            ))}

            {team.length === 0 && (
              <p className="picker-empty">
                {projectName || "This project"} has no team yet.{" "}
                <Link to="/project-teams" onClick={onLeave}>
                  Add members in Project Teams
                </Link>
                .
              </p>
            )}
            {team.length > 0 && options.length === 0 && (
              <p className="picker-empty">No team members match "{query.trim()}".</p>
            )}
          </div>
        </div>
      )}

      {error && <p className="picker-note error">{error}</p>}
      {notice && <p className="picker-note">{notice}</p>}
      {legacyName && !value && (
        <p className="picker-note">
          Previously typed name: <strong>{legacyName}</strong> (not linked to a team member). Pick a team member to
          link it, or choose Unassigned to clear it.
        </p>
      )}
    </div>
  );
}

// Placeholder rows while table data loads
function SkeletonRows({ count = 3, className = "task-row" }) {
  return Array.from({ length: count }, (_, index) => (
    <div className={`${className} skeleton-row`} key={index} aria-hidden="true">
      <div className="skeleton skeleton-line wide" />
    </div>
  ));
}

// Signed-in area: sidebar, topbar, the current page and all modals.
// Data and handlers live here so every page shares them.
function Workspace() {
    const location = useLocation();
    const { user, logout } = useAuth();

    // Logged-in user's first name and initials for the topbar
    const userName = user?.name?.trim() || "User";
    const firstName = userName.split(/\s+/)[0];
    const userInitials = userName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
    // Loaded from the API for the logged-in user
    const [projects, setProjects] = useState([]);

  const [showModal, setShowModal] = useState(false);

  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Error from loading or filtering data (shown in a banner with Retry)
  const [dataError, setDataError] = useState("");

  // True while a create/update request is in flight (prevents double submits)
  const [isSaving, setIsSaving] = useState(false);

  // Start each page at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const [newProject, setNewProject] = useState({
    name: "",
    description: "",
  });

  const [editingProjectId, setEditingProjectId] = useState(null);

  // Projects Page Search and Filter States

  const [projectSearch, setProjectSearch] = useState("");

  const [projectStatusFilter, setProjectStatusFilter] = useState("All");

  // Workspace team members (task member filter)

  const [teamMembers, setTeamMembers] = useState([]);

  // Task Management State

    const [tasks, setTasks] = useState([]);

// Task Search and Filter States

  const [searchTerm, setSearchTerm] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");

  const [priorityFilter, setPriorityFilter] = useState("All");

  const [assigneeFilter, setAssigneeFilter] = useState("All");

  const [taskProjectFilter, setTaskProjectFilter] = useState("All");

  // Task Details State (kept after closing so the panel can animate out)

  const [selectedTask, setSelectedTask] = useState(null);

  const [showTaskDetails, setShowTaskDetails] = useState(false);

  const [showTaskModal, setShowTaskModal] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState(null);

  const [newTask, setNewTask] = useState(EMPTY_TASK_FORM);

  // Team of the project selected in the task form (fetched per project)
  const [formTeam, setFormTeam] = useState({ projectId: null, team: [], error: "" });

// Deployment Management State

const [deployments, setDeployments] = useState([]);

// Activity History State

const [activities, setActivities] = useState([]);

// Load the logged-in user's data from the API

const loadWorkspace = useCallback(async () => {
  setDataError("");

  try {
    const [projectsRes, tasksRes, deploymentsRes, activitiesRes, membersRes] = await Promise.all([
      api.get("/projects"),
      api.get("/tasks"),
      api.get("/deployments"),
      api.get("/activities", { params: { limit: 100 } }),
      api.get("/team-members"),
    ]);

    setProjects(projectsRes.data.projects);
    setTasks(tasksRes.data.tasks.map(fromApiTask));
    setTeamMembers(membersRes.data.members);
    setDeployments(deploymentsRes.data.deployments.map(fromApiDeployment));
    setActivities(activitiesRes.data.activities.map(fromApiActivity));
    setIsDataLoaded(true);
  } catch (error) {
    setDataError(getApiError(error, "Could not load your data.").message);
  }
}, []);

useEffect(() => {
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
  loadWorkspace();
}, [loadWorkspace]);

// Tasks and members can change on other pages (Team Members / Project
// Teams unassign tasks on the server), so re-read them when the user comes
// back to the Dashboard or My Tasks.
const refreshTaskData = useCallback(async () => {
  try {
    const [tasksRes, membersRes] = await Promise.all([api.get("/tasks"), api.get("/team-members")]);
    setTasks(tasksRes.data.tasks.map(fromApiTask));
    setTeamMembers(membersRes.data.members);
  } catch {
    // keep showing the data already loaded
  }
}, []);

useEffect(() => {
  if (!isDataLoaded) return;
  if (location.pathname === "/tasks" || location.pathname === "/dashboard") {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- background refresh
    refreshTaskData();
  }
}, [location.pathname, isDataLoaded, refreshTaskData]);

// Load the team of the project chosen in the task form. If the selected
// assignee is not on that team (project switched), the assignment is cleared.
useEffect(() => {
  if (!showTaskModal || !newTask.projectId) return;

  const projectId = newTask.projectId;
  let cancelled = false;

  api
    .get(`/project-teams/${projectId}`)
    .then((res) => {
      if (cancelled) return;
      const team = res.data.team;
      setFormTeam({ projectId, team, error: "" });
      setNewTask((current) =>
        current.assignee && !team.some((row) => row.teamMember.id === current.assignee)
          ? {
              ...current,
              assignee: null,
              notice: `${current.assigneeName || "The selected member"} is not on this project's team, so the task is now unassigned.`,
            }
          : current
      );
    })
    .catch((error) => {
      if (!cancelled) {
        setFormTeam({ projectId, team: [], error: getApiError(error, "Could not load the project team.").message });
      }
    });

  return () => {
    cancelled = true;
  };
}, [showTaskModal, newTask.projectId]);

const isFormTeamLoading = showTaskModal && Boolean(newTask.projectId) && formTeam.projectId !== newTask.projectId;

// Activities are recorded by the server; reload them after each change

const refreshActivities = async () => {
  try {
    const res = await api.get("/activities", { params: { limit: 100 } });
    setActivities(res.data.activities.map(fromApiActivity));
  } catch {
    // The change itself succeeded; the timeline updates on the next change
  }
};

// Deployment Modal State

const [showDeploymentModal, setShowDeploymentModal] = useState(false);

// Edit Deployment State

const [editingDeploymentId, setEditingDeploymentId] = useState(null);

const [newDeployment, setNewDeployment] = useState({
  version: "",
  projectId: "",
  environment: "Development",
  status: "Pending",
  developer: "",
  date: "",
  notes: "",
});

// Deployment Details State

const [selectedDeployment, setSelectedDeployment] = useState(null);

const [showDeploymentDetails, setShowDeploymentDetails] = useState(false);

// Deployment Search and Filter States

const [deploymentSearch, setDeploymentSearch] = useState("");

const [environmentFilter, setEnvironmentFilter] = useState("All");

const [deploymentStatusFilter, setDeploymentStatusFilter] = useState("All");

const [deploymentProjectFilter, setDeploymentProjectFilter] = useState("All");

  async function handleCreateProject(e) {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    try {
      const res = await api.post("/projects", {
        name: newProject.name,
        description: newProject.description,
      });

      setProjects((previousProjects) => [
        res.data.project,
        ...previousProjects,
      ]);

      refreshActivities();

      setNewProject({
        name: "",
        description: "",
      });

      setShowModal(false);
      notify(`Project "${res.data.project.name}" created`);
    } catch (error) {
      showApiError(error, "Could not create the project.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleEditProject(project) {
  setEditingProjectId(project.id);

  setNewProject({
    name: project.name,
    description: project.description,
  });

  setShowModal(true);
}

async function handleUpdateProject(e) {
  e.preventDefault();
  if (isSaving) return;
  setIsSaving(true);

  try {
    const res = await api.put(`/projects/${editingProjectId}`, {
      name: newProject.name,
      description: newProject.description,
    });

    setProjects((previousProjects) =>
      previousProjects.map((project) =>
        project.id === editingProjectId ? res.data.project : project
      )
    );

    refreshActivities();

    setEditingProjectId(null);

    setNewProject({
      name: "",
      description: "",
    });

    setShowModal(false);
    notify("Project updated");
  } catch (error) {
    showApiError(error, "Could not update the project.");
  } finally {
    setIsSaving(false);
  }
}

async function handleDeleteProject(projectId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this project? Its tasks and deployments will also be deleted."
  );

  if (!confirmDelete) return;

  try {
    await api.delete(`/projects/${projectId}`);

    // The server also deleted the project's tasks and deployments
    setProjects((previousProjects) =>
      previousProjects.filter((project) => project.id !== projectId)
    );
    setTasks((previousTasks) =>
      previousTasks.filter((task) => task.projectId !== projectId)
    );
    setDeployments((previousDeployments) =>
      previousDeployments.filter((deployment) => deployment.projectId !== projectId)
    );

    // Drop filters that pointed at the deleted project
    setTaskProjectFilter((current) => (current === projectId ? "All" : current));
    setDeploymentProjectFilter((current) => (current === projectId ? "All" : current));

    refreshActivities();
    notify("Project and its related records deleted");
  } catch (error) {
    showApiError(error, "Could not delete the project.");
  }
}
async function handleCreateTask(e) {
  e.preventDefault();
  if (isSaving) return;
  setIsSaving(true);

  try {
    const res = await api.post("/tasks", {
      name: newTask.name,
      project: newTask.projectId,
      priority: newTask.priority,
      dueDate: newTask.dueDate,
      assignee: newTask.assignee,
    });

    setTasks((previousTasks) => [
      fromApiTask(res.data.task),
      ...previousTasks,
    ]);

    refreshActivities();

    setNewTask(EMPTY_TASK_FORM);

    setShowTaskModal(false);
    notify(res.data.task.assignee ? `Task created and assigned to ${res.data.task.assignee.name}` : "Task created");
  } catch (error) {
    showApiError(error, "Could not create the task.");
  } finally {
    setIsSaving(false);
  }
}
function handleEditTask(task) {
  setEditingTaskId(task.id);

  setNewTask({
    ...EMPTY_TASK_FORM,
    name: task.name,
    projectId: String(task.projectId),
    priority: task.priority,
    dueDate: task.dueDate || "",
    assignee: task.assignee?.id ?? null,
    assigneeName: task.assignee?.name ?? "",
    initialAssignee: task.assignee?.id ?? null,
    // an old typed name (no linked member)
    assignedTo: task.assignee ? "" : task.assignedTo || "",
    initialAssignedTo: task.assignee ? "" : task.assignedTo || "",
  });

  setShowTaskModal(true);
}

// Assignment picked in the task form (member object or null)
function chooseTaskAssignee(member) {
  setNewTask((current) => ({
    ...current,
    assignee: member?.id ?? null,
    assigneeName: member?.name ?? "",
    // choosing "Unassigned" also clears an old typed name
    assignedTo: member ? current.assignedTo : "",
    notice: "",
  }));
}
async function handleUpdateTask(e) {
  e.preventDefault();
  if (isSaving) return;
  setIsSaving(true);

  try {
    const payload = {
      name: newTask.name,
      project: newTask.projectId,
      priority: newTask.priority,
      dueDate: newTask.dueDate,
    };
    // Only send the assignment when it changed, so untouched old tasks keep
    // their typed name
    if (newTask.assignee !== newTask.initialAssignee) payload.assignee = newTask.assignee;
    if (!newTask.assignee && newTask.assignedTo !== newTask.initialAssignedTo) {
      payload.assignedTo = newTask.assignedTo;
    }

    const res = await api.put(`/tasks/${editingTaskId}`, payload);

    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === editingTaskId ? fromApiTask(res.data.task) : task
      )
    );

    refreshActivities();

    setEditingTaskId(null);

    setNewTask(EMPTY_TASK_FORM);

    setShowTaskModal(false);
    notify("Task updated");
  } catch (error) {
    showApiError(error, "Could not update the task.");
  } finally {
    setIsSaving(false);
  }
}
async function handleDeleteTask(taskId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this task?"
  );

  if (!confirmDelete) return;

  try {
    await api.delete(`/tasks/${taskId}`);
    setTasks((previousTasks) =>
      previousTasks.filter(
        (task) => task.id !== taskId
      )
    );
    refreshActivities();
    notify("Task deleted");
  } catch (error) {
    showApiError(error, "Could not delete the task.");
  }
}
async function handleUpdateTaskStatus(taskId, newStatus) {
  // Find the current task
  const currentTask = tasks.find(
    (task) => task.id === taskId
  );

  // Prevent unnecessary API call
  if (currentTask && currentTask.status === newStatus) {
    return;
  }

  try {
    const res = await api.patch(
      `/tasks/${taskId}/status`,
      { status: newStatus }
    );

    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === taskId
          ? fromApiTask(res.data.task)
          : task
      )
    );

    refreshActivities();
    notify(`Status changed to ${newStatus}`);
  } catch (error) {
    showApiError(error, "Could not update the task status.");
  }
}

// Handle Create Deployment

// Close the deployment modal and leave edit mode (Cancel / ×)
const closeDeploymentModal = () => {
  setShowDeploymentModal(false);
  setEditingDeploymentId(null);
  setNewDeployment(EMPTY_DEPLOYMENT_FORM);
};

// Deployment form state -> API request body
const toDeploymentPayload = (form) => ({
  version: form.version,
  project: form.projectId,
  environment: form.environment,
  status: form.status,
  developer: form.developer,
  date: form.date,
  notes: form.notes || "",
});

const handleCreateDeployment = async (e) => {
  e.preventDefault();
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(newDeployment.date)) {
      notify("Please enter a valid date with a 4-digit year.", "error");
      return;
    }

  if (
    !newDeployment.version.trim() ||
    !newDeployment.projectId ||
    !newDeployment.developer.trim() ||
    !newDeployment.date
  ) {
    notify("Please fill in all required fields.", "error");
    return;
  }

  if (isSaving) return;
  setIsSaving(true);

  try {
    const res = await api.post("/deployments", toDeploymentPayload(newDeployment));

    setDeployments((prevDeployments) => [
      fromApiDeployment(res.data.deployment),
      ...prevDeployments,
    ]);

    refreshActivities();

    setNewDeployment({
      version: "",
      projectId: "",
      environment: "Development",
      status: "Pending",
      developer: "",
      date: "",
      notes: "",
    });

    setShowDeploymentModal(false);
    notify(`Deployment ${res.data.deployment.version} recorded`);
  } catch (error) {
    showApiError(error, "Could not create the deployment.");
  } finally {
    setIsSaving(false);
  }
};

// Handle Edit Deployment

const handleEditDeployment = (deployment) => {
  setEditingDeploymentId(deployment.id);

  setNewDeployment({
    version: deployment.version,
    projectId: String(deployment.projectId),
    environment: deployment.environment,
    status: deployment.status,
    developer: deployment.developer,
    date: deployment.date,
    notes: deployment.notes,
  });

  setShowDeploymentModal(true);
};


// Handle Update Deployment

const handleUpdateDeployment = async (e) => {
  e.preventDefault();
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(newDeployment.date)) {
      notify("Please enter a valid date with a 4-digit year.", "error");
      return;
    }

  if (
    !newDeployment.version.trim() ||
    !newDeployment.projectId ||
    !newDeployment.developer.trim() ||
    !newDeployment.date
  ) {
    notify("Please fill in all required fields.", "error");
    return;
  }

  if (isSaving) return;
  setIsSaving(true);

  try {
    const res = await api.put(
      `/deployments/${editingDeploymentId}`,
      toDeploymentPayload(newDeployment)
    );

    setDeployments((prevDeployments) =>
      prevDeployments.map((deployment) =>
        deployment.id === editingDeploymentId
          ? fromApiDeployment(res.data.deployment)
          : deployment
      )
    );

    refreshActivities();

    setEditingDeploymentId(null);

    setNewDeployment({
      version: "",
      projectId: "",
      environment: "Development",
      status: "Pending",
      developer: "",
      date: "",
      notes: "",
    });

    setShowDeploymentModal(false);
    notify("Deployment updated");
  } catch (error) {
    showApiError(error, "Could not update the deployment.");
  } finally {
    setIsSaving(false);
  }
};

// Handle Delete Deployment

const handleDeleteDeployment = async (deploymentId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this deployment?"
  );

  if (!confirmDelete) return;

  try {
    await api.delete(`/deployments/${deploymentId}`);

    setDeployments((prevDeployments) =>
      prevDeployments.filter(
        (deployment) => deployment.id !== deploymentId
      )
    );

    refreshActivities();
    notify("Deployment deleted");
  } catch (error) {
    showApiError(error, "Could not delete the deployment.");
  }
};

// Filter Projects

  const filteredProjects = useFilteredList({
    enabled: isDataLoaded,
    path: "/projects",
    listKey: "projects",
    params: { search: projectSearch.trim(), status: projectStatusFilter },
    fullList: projects,
    onError: setDataError,
  });


// Filter Tasks

const filteredTasks = useFilteredList({
  enabled: isDataLoaded,
  path: "/tasks",
  listKey: "tasks",
  params: {
    search: searchTerm.trim(),
    status: statusFilter,
    priority: priorityFilter,
    assignee: assigneeFilter,
    project: taskProjectFilter,
  },
  map: fromApiTask,
  fullList: tasks,
  onError: setDataError,
});
// Filter Deployments (search also matches project names)

const filteredDeployments = useFilteredList({
  enabled: isDataLoaded,
  path: "/deployments",
  listKey: "deployments",
  params: {
    search: deploymentSearch.trim(),
    environment: environmentFilter,
    status: deploymentStatusFilter,
    project: deploymentProjectFilter,
  },
  map: fromApiDeployment,
  fullList: deployments,
  relatedData: projects,
  onError: setDataError,
});

// Dynamic Dashboard Statistics (from GET /api/dashboard/stats)
//
// Reloaded whenever projects, tasks or deployments change, so every
// create / edit / delete / status update refreshes the cards and progress
// bars. The local calculations below are only used until the first
// response arrives.

const [dashboardStats, setDashboardStats] = useState(null);

useEffect(() => {
  if (!isDataLoaded) return;

  let cancelled = false;
  api
    .get("/dashboard/stats", { params: { today: localDateString() } })
    .then((res) => {
      if (!cancelled) setDashboardStats(res.data.stats);
    })
    .catch((error) => {
      if (!cancelled) setDataError(getApiError(error, "Could not load dashboard statistics.").message);
    });

  return () => {
    cancelled = true;
  };
}, [isDataLoaded, projects, tasks, deployments]);

const stats = dashboardStats;

const overdueTasks = stats ? stats.tasks.overdue : tasks.filter(
  (task) => getTaskDueStatus(task) === "overdue"
).length;

const totalProjects = stats ? stats.projects.total : projects.length;

// Project progress calculated by the backend
const serverProgress = new Map(
  (stats?.projectProgress ?? []).map((entry) => [String(entry.project), entry.progress])
);

// Calculate automatic project progress
const getProjectProgress = (projectId) => {
  if (serverProgress.has(String(projectId))) {
    return serverProgress.get(String(projectId));
  }

  // Fallback (e.g. a project created a moment ago, before stats reload)
  const projectTasks = tasks.filter(
    (task) => String(task.projectId) === String(projectId)
  );

  if (projectTasks.length === 0) {
    return 0;
  }

  const statusProgress = {
    "Todo": 0,
    "In Progress": 50,
    "In Review": 75,
    "Completed": 100,
  };

  const totalProgress = projectTasks.reduce(
    (total, task) => total + (statusProgress[task.status] ?? 0),
    0
  );

  return Math.round(totalProgress / projectTasks.length);
};

// Number of tasks in a project (shown on project cards)
const getProjectTaskCount = (projectId) =>
  tasks.filter((task) => String(task.projectId) === String(projectId)).length;

// Task counts per status (Task Overview panel)
const taskStatusCounts = ["Todo", "In Progress", "In Review", "Completed"].map((status) => ({
  status,
  count: tasks.filter((task) => task.status === status).length,
}));

// Close the project / task modals (same resets as their Cancel buttons)
const closeProjectModal = () => setShowModal(false);

const closeTaskModal = () => {
  setShowTaskModal(false);
  setEditingTaskId(null);

  setNewTask(EMPTY_TASK_FORM);
};

const closeDeploymentDetails = () => {
  // selectedDeployment is kept so the panel can animate out
  setShowDeploymentDetails(false);
};

const activeTasks = stats ? stats.tasks.active : tasks.filter(
  (task) => task.status === "In Progress" || task.status === "In Review"
).length;

const completedTasks = stats ? stats.tasks.completed : tasks.filter(
  (task) => task.status === "Completed"
).length;

const pendingTasks = stats ? stats.tasks.pending : tasks.filter(
  (task) => task.status === "Todo"
).length;
// Dynamic Deployment Statistics

const totalDeployments = stats ? stats.deployments.total : deployments.length;

const successfulDeployments = stats ? stats.deployments.successful : deployments.filter(
  (deployment) => deployment.status === "Successful"
).length;

const failedDeployments = stats ? stats.deployments.failed : deployments.filter(
  (deployment) => deployment.status === "Failed"
).length;

const pendingDeployments = stats ? stats.deployments.pending : deployments.filter(
  (deployment) => deployment.status === "Pending"
).length;

const rolledBackDeployments = stats ? stats.deployments.rolledBack : deployments.filter(
  (deployment) => deployment.status === "Rolled Back"
).length;

// Share of finished deployments that succeeded (Deployment Summary panel)
const finishedDeployments = successfulDeployments + failedDeployments + rolledBackDeployments;
const deploymentSuccessRate = finishedDeployments
  ? Math.round((successfulDeployments / finishedDeployments) * 100)
  : 0;

const deploymentSegments = [
  { label: "Successful", value: successfulDeployments, tone: "green" },
  { label: "Pending", value: pendingDeployments, tone: "amber" },
  { label: "Failed", value: failedDeployments, tone: "red" },
  { label: "Rolled Back", value: rolledBackDeployments, tone: "orange" },
];

const totalTasks = tasks.length;

const taskStatCards = [
  { label: "Total Projects", value: totalProjects, hint: "All your projects", icon: FolderKanban, tone: "violet" },
  { label: "Active Tasks", value: activeTasks, hint: "Currently in progress", icon: TrendingUp, tone: "blue" },
  { label: "Completed Tasks", value: completedTasks, hint: "Successfully completed", icon: CircleCheck, tone: "green" },
  { label: "Pending Tasks", value: pendingTasks, hint: "Waiting to be started", icon: CircleDashed, tone: "amber" },
  { label: "Overdue Tasks", value: overdueTasks, hint: "Tasks past their due date", icon: TriangleAlert, tone: "red", extraClass: "overdue-task-stat-card" },
];

const deploymentStatCards = [
  { label: "Total Deployments", value: totalDeployments, hint: "All deployment records", icon: Rocket, tone: "violet", extraClass: "total-deployments" },
  { label: "Successful Deployments", value: successfulDeployments, hint: "Successfully released", icon: CircleCheck, tone: "green", extraClass: "successful-deployments" },
  { label: "Failed Deployments", value: failedDeployments, hint: "Deployments requiring attention", icon: CircleX, tone: "red", extraClass: "failed-deployments" },
  { label: "Pending Deployments", value: pendingDeployments, hint: "Awaiting completion", icon: Clock3, tone: "amber", extraClass: "pending-deployments" },
];

const pageTitle = PAGE_TITLES[location.pathname] ?? "Dashboard";
const todayLabel = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// Stats for the My Tasks page
const myTaskStatCards = [
  { label: "Total Tasks", value: totalTasks, hint: "Across all your projects", icon: ListChecks, tone: "violet" },
  { label: "Completed", value: completedTasks, hint: "Successfully completed", icon: CircleCheck, tone: "green" },
  { label: "Pending", value: pendingTasks, hint: "Waiting to be started", icon: CircleDashed, tone: "amber" },
  { label: "Overdue", value: overdueTasks, hint: "Past their due date", icon: TriangleAlert, tone: "red" },
];

// Projects shown on the Dashboard (newest first; the full list is on /projects)
const DASHBOARD_PROJECT_LIMIT = 3;
const recentProjects = projects.slice(0, DASHBOARD_PROJECT_LIMIT);

const openCreateProject = () => {
  setEditingProjectId(null);

  setNewProject({
    name: "",
    description: "",
  });

  setShowModal(true);
};

const openCreateTask = () => {
  setEditingTaskId(null);

  setNewTask({
    ...EMPTY_TASK_FORM,
    // Default to the project being filtered, else the first project
    projectId: taskProjectFilter !== "All" ? taskProjectFilter : projects[0]?.id ?? "",
  });

  setShowTaskModal(true);
};

const openCreateDeployment = () => {
  // Always open a blank form (not the last edited deployment)
  setEditingDeploymentId(null);
  setNewDeployment(
    deploymentProjectFilter !== "All"
      ? { ...EMPTY_DEPLOYMENT_FORM, projectId: deploymentProjectFilter }
      : EMPTY_DEPLOYMENT_FORM
  );
  setShowDeploymentModal(true);
};

const openTaskDetails = (task) => {
  setSelectedTask(task);
  setShowTaskDetails(true);
};

const closeTaskDetails = () => setShowTaskDetails(false);

const openDeploymentDetails = (deployment) => {
  setSelectedDeployment(deployment);
  setShowDeploymentDetails(true);
};

const clearTaskFilters = () => {
  setSearchTerm("");
  setStatusFilter("All");
  setPriorityFilter("All");
  setAssigneeFilter("All");
  setTaskProjectFilter("All");
};

const clearDeploymentFilters = () => {
  setDeploymentSearch("");
  setEnvironmentFilter("All");
  setDeploymentStatusFilter("All");
  setDeploymentProjectFilter("All");
};

// Latest copy of the task shown in the details panel (status may have changed)
const detailsTask = tasks.find((task) => task.id === selectedTask?.id) ?? selectedTask;

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">
            <Layers size={20} strokeWidth={2.2} />
          </span>
          <h2>DevTrack</h2>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-heading">Menu</p>

          <nav aria-label="Main" className="main-nav">
            {NAV_ITEMS.map(({ to, label, short, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                title={label}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span className="nav-label">{label}</span>
                <span className="nav-label-short">{short}</span>
              </NavLink>
            ))}
          </nav>

          <p className="sidebar-heading workspace-heading">Workspace</p>

          <nav aria-label="Workspace" className="workspace-nav">
            {WORKSPACE_NAV_ITEMS.map(({ to, label, short, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                title={label}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span className="nav-label">{label}</span>
                <span className="nav-label-short">{short}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <p className="sidebar-heading">Account</p>
          <button type="button" className="nav-link sidebar-logout" onClick={logout} title="Logout">
            <LogOut size={18} strokeWidth={1.9} />
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">
            <h2>{pageTitle}</h2>
            <p className="welcome-text">{todayLabel}</p>
          </div>

          <div className="profile">
            <Link to="/profile" className="user-chip" title="My Profile">
              <div className="avatar">{userInitials}</div>
              <div className="user-chip-text">
                <span className="user-chip-name">{userName}</span>
                <span className="user-chip-email">{user?.email}</span>
              </div>
            </Link>
            {/* Phones only: the sidebar (with its Logout) is a bottom bar there */}
            <button type="button" className="logout-button topbar-logout" onClick={logout} aria-label="Log out">
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* API loading / error status */}
        {!isDataLoaded && !dataError && (
          <div className="data-status" role="status">
            <LoaderCircle size={16} className="spin" />
            <span>Loading your workspace...</span>
          </div>
        )}
        {dataError && (
          <div className="data-status error" role="alert">
            <CircleAlert size={16} />
            <span>{dataError}</span>
            <button type="button" onClick={loadWorkspace}>
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        {location.pathname === "/projects" ? (
          <ProjectsPage
            projects={projects}
            filteredProjects={filteredProjects}
            projectSearch={projectSearch}
            setProjectSearch={setProjectSearch}
            projectStatusFilter={projectStatusFilter}
            setProjectStatusFilter={setProjectStatusFilter}
            getProjectProgress={getProjectProgress}
            getProjectTaskCount={getProjectTaskCount}
            isDataLoaded={isDataLoaded}
            handleEditProject={handleEditProject}
            handleDeleteProject={handleDeleteProject}
            setShowModal={setShowModal}
            setEditingProjectId={setEditingProjectId}
            setNewProject={setNewProject}
          />
        ) : location.pathname === "/tasks" ? (
          <TasksPage
            tasks={tasks}
            filteredTasks={filteredTasks}
            projects={projects}
            teamMembers={teamMembers}
            isDataLoaded={isDataLoaded}
            statCards={myTaskStatCards}
            filters={{
              searchTerm,
              setSearchTerm,
              statusFilter,
              setStatusFilter,
              priorityFilter,
              setPriorityFilter,
              assigneeFilter,
              setAssigneeFilter,
              projectFilter: taskProjectFilter,
              setProjectFilter: setTaskProjectFilter,
            }}
            onClearFilters={clearTaskFilters}
            onCreate={openCreateTask}
            onView={openTaskDetails}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            onStatusChange={handleUpdateTaskStatus}
          />
        ) : location.pathname === "/deployments" ? (
          <DeploymentsPage
            deployments={deployments}
            filteredDeployments={filteredDeployments}
            projects={projects}
            isDataLoaded={isDataLoaded}
            statCards={deploymentStatCards}
            segments={deploymentSegments}
            successRate={deploymentSuccessRate}
            filters={{
              deploymentSearch,
              setDeploymentSearch,
              environmentFilter,
              setEnvironmentFilter,
              deploymentStatusFilter,
              setDeploymentStatusFilter,
              projectFilter: deploymentProjectFilter,
              setProjectFilter: setDeploymentProjectFilter,
            }}
            onClearFilters={clearDeploymentFilters}
            onCreate={openCreateDeployment}
            onView={openDeploymentDetails}
            onEdit={handleEditDeployment}
            onDelete={handleDeleteDeployment}
          />
        ) : location.pathname === "/team-members" ? (
          <TeamMembersPage />
        ) : location.pathname === "/project-teams" ? (
          <ProjectTeamsPage projects={projects} isProjectsLoaded={isDataLoaded} />
        ) : location.pathname === "/profile" ? (
          <ProfilePage
            user={user}
            projectCount={projects.length}
            taskCount={tasks.length}
            deploymentCount={deployments.length}
            isDataLoaded={isDataLoaded}
            onLogout={logout}
          />
        ) : (
          <section className="dashboard-content page-enter">

          {/* Welcome banner */}

          <div className="hero-card">
            <div className="hero-content">
              <span className="hero-eyebrow">
                <LayoutDashboard size={14} />
                Dashboard
              </span>
              <h1>
                {greeting()}, {firstName}
              </h1>
              <p>
                {isDataLoaded ? (
                  <>
                    You have <strong>{activeTasks}</strong> active{" "}
                    {activeTasks === 1 ? "task" : "tasks"}
                    {overdueTasks > 0 ? (
                      <>
                        {" "}and <strong className="text-danger">{overdueTasks} overdue</strong>
                      </>
                    ) : null}{" "}
                    across <strong>{totalProjects}</strong>{" "}
                    {totalProjects === 1 ? "project" : "projects"}.
                  </>
                ) : (
                  "Here's what's happening with your projects today."
                )}
              </p>

              <div className="hero-metrics">
                <div>
                  <span className="hero-metric-value">{completedTasks}/{totalTasks}</span>
                  <span className="hero-metric-label">Tasks completed</span>
                </div>
                <div>
                  <span className="hero-metric-value">{deploymentSuccessRate}%</span>
                  <span className="hero-metric-label">Deployment success</span>
                </div>
              </div>
            </div>

            <HeroIllustration />
          </div>

          <div className="stats-grid">
            {taskStatCards.map(({ label, value, hint, icon: Icon, tone, extraClass = "" }, index) => (
              <div className={`stat-card tone-${tone} ${extraClass}`} key={label} style={{ "--stagger": index }}>
                <div className="stat-card-top">
                  <p className="stat-label">{label}</p>
                  <span className="stat-icon">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                </div>
                <h2 className="stat-value">{isDataLoaded ? value : <span className="skeleton skeleton-number" />}</h2>
                <span className="stat-hint">{hint}</span>
              </div>
            ))}
          </div>

          {/* Task Overview + Deployment Summary */}

          <div className="overview-grid">
            <section className="panel task-overview">
              <div className="panel-header">
                <div>
                  <h3>Task Overview</h3>
                  <p>Tasks by current status</p>
                </div>
                <span className="panel-badge">{totalTasks} total</span>
              </div>

              <div className="task-overview-list">
                {taskStatusCounts.map(({ status, count }) => {
                  const share = totalTasks ? Math.round((count / totalTasks) * 100) : 0;
                  return (
                    <div className={`task-overview-row tone-${TASK_STATUS_TONES[status]}`} key={status}>
                      <div className="task-overview-label">
                        <span className="status-dot" />
                        <span>{status}</span>
                        <strong>{count}</strong>
                      </div>
                      <div className="mini-bar">
                        <div className="mini-bar-fill" style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="panel deployment-summary">
              <div className="panel-header">
                <div>
                  <h3>Deployment Summary</h3>
                  <p>Release health across environments</p>
                </div>
                <span className="panel-badge success">
                  <TrendingUp size={13} />
                  {deploymentSuccessRate}% success
                </span>
              </div>

              <div className="segment-bar" aria-hidden="true">
                {deploymentSegments
                  .filter((segment) => segment.value > 0)
                  .map((segment) => (
                    <div
                      key={segment.label}
                      className={`segment tone-${segment.tone}`}
                      style={{ flexGrow: segment.value }}
                      title={`${segment.label}: ${segment.value}`}
                    />
                  ))}
              </div>

              <div className="deployment-stats-grid">
                {deploymentStatCards.map(({ label, value, hint, icon: Icon, tone, extraClass }) => (
                  <div className={`stat-card deployment-stat-card compact tone-${tone} ${extraClass}`} key={label}>
                    <span className="stat-icon">
                      <Icon size={16} strokeWidth={2} />
                    </span>
                    <div>
                      <p className="stat-label">{label}</p>
                      <h2 className="stat-value">{value}</h2>
                      <span className="stat-hint">{hint}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Recent tasks with their assignees */}

          <section className="panel recent-tasks">
            <div className="panel-header">
              <div>
                <h3>Recent Tasks</h3>
                <p>Latest tasks and who is working on them</p>
              </div>
              <Link className="view-all-button" to="/tasks">
                View All
                <ArrowRight size={14} />
              </Link>
            </div>

            {!isDataLoaded ? (
              <SkeletonRows count={3} className="recent-task-row" />
            ) : tasks.length === 0 ? (
              <p className="panel-note">No tasks yet. Create one from My Tasks.</p>
            ) : (
              <ul className="recent-task-list">
                {tasks.slice(0, 5).map((task, index) => (
                  <li className="recent-task-row" key={task.id} style={{ "--stagger": index }}>
                    <button
                      type="button"
                      className="recent-task-name"
                      onClick={() => openTaskDetails(task)}
                      title="View task details"
                    >
                      {task.name}
                      <small>{projects.find((p) => p.id === task.projectId)?.name ?? "Deleted Project"}</small>
                    </button>
                    <TaskAssignee task={task} />
                    <span className={`status tone-${TASK_STATUS_TONES[task.status]}`}>
                      <span className="status-dot" />
                      {task.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="projects-section">
            <div className="section-heading">
              <div className="heading-title-group">
                <span className="heading-icon">
                  <FolderKanban size={20} strokeWidth={1.9} />
                </span>

                <div>
                  <h2>My Projects</h2>
                  <p>
                    {projects.length > DASHBOARD_PROJECT_LIMIT
                      ? `Your ${DASHBOARD_PROJECT_LIMIT} most recent of ${projects.length} projects.`
                      : "Track progress across your projects."}
                  </p>
                </div>
              </div>

              <div className="section-actions">
                <button className="primary-button" onClick={openCreateProject}>
                  <Plus size={16} strokeWidth={2.2} />
                  Create Project
                </button>
                <Link to="/projects" className="view-all-button">
                  View All
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="projects-grid">
              {!isDataLoaded && <SkeletonCards count={3} />}

              {recentProjects.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  index={index}
                  project={project}
                  progress={getProjectProgress(project.id)}
                  taskCount={getProjectTaskCount(project.id)}
                  onEdit={handleEditProject}
                  onDelete={handleDeleteProject}
                />
              ))}

              {isDataLoaded && projects.length === 0 && (
                <div className="no-projects-message">
                  <EmptyState
                    icon={FolderOpen}
                    title="No projects yet"
                    text="Create your first project to start tracking tasks and deployments."
                    action={
                      <button className="primary-button" onClick={openCreateProject}>
                        <Plus size={16} strokeWidth={2.2} />
                        Create Project
                      </button>
                    }
                  />
                </div>
              )}
            </div>
          </section>

      {/* Activity History Section */}

<section className="activity-section">

  <div className="activity-section-header">
    <div className="heading-title-group">
      <span className="heading-icon">
        <History size={20} strokeWidth={1.9} />
      </span>

      <div>
        <h2>Recent Activity</h2>
        <p>Track everything happening across your workspace.</p>
      </div>
    </div>

    <span className="activity-count">
      {activities.length} Activities
    </span>
  </div>

  <div className="activity-timeline">

    {activities.length > 0 ? (
      activities.map((activity) => {
        const ActivityIcon = ACTIVITY_ICONS[activity.type] ?? Info;

        return (
          <div className={`activity-item ${activityAction(activity.title)}`} key={activity.id}>

            <div className={`activity-icon ${activity.type}`}>
              <ActivityIcon size={17} strokeWidth={2} />
            </div>

            <div className="activity-content">

              <div className="activity-title-row">
                <h3>{activity.title}</h3>
                <time className="activity-date" dateTime={activity.createdAt} title={activity.date}>
                  {timeAgo(activity.createdAt)}
                </time>
              </div>

              <p>{activity.description}</p>

            </div>

          </div>
        );
      })
    ) : (
      <div className="activity-empty">
        <EmptyState
          icon={Inbox}
          title="No Activities Yet"
          text="Your recent project activities will appear here."
        />
      </div>
    )}

  </div>

        </section>
      </section>
      )}
    </main>
      <Modal
        open={showModal}
        onClose={closeProjectModal}
        label={editingProjectId ? "Edit Project" : "Create New Project"}
      >
            <ModalHeader
              icon={FolderKanban}
              title={editingProjectId ? "Edit Project" : "Create New Project"}
              subtitle={editingProjectId ? "Update the project details." : "Projects group your tasks and deployments."}
              onClose={closeProjectModal}
            />

              <form
                onSubmit={
                  editingProjectId
                    ? handleUpdateProject
                    : handleCreateProject
                }
              >
              <label>Project Name</label>

              <input
                type="text"
                placeholder="Enter project name"
                value={newProject.name}
                onChange={(e) =>
                  setNewProject({
                    ...newProject,
                    name: e.target.value,
                  })
                }
                required
              />

              <label>Description</label>

              <textarea
                placeholder="Enter project description"
                value={newProject.description}
                onChange={(e) =>
                  setNewProject({
                    ...newProject,
                    description: e.target.value,
                  })
                }
                required
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeProjectModal}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button" disabled={isSaving}>
                  {isSaving && <LoaderCircle size={16} className="spin" />}
                  {isSaving ? "Saving..." : editingProjectId ? "Update Project" : "Create Project"}
                </button>
              </div>
            </form>
      </Modal>

      {/* Create Task Modal */}

<Modal
  open={showTaskModal}
  onClose={closeTaskModal}
  label={editingTaskId ? "Edit Task" : "Create New Task"}
>
      <ModalHeader
        icon={ListChecks}
        title={editingTaskId ? "Edit Task" : "Create New Task"}
        subtitle={editingTaskId ? "Update the task details." : "Add a task to one of your projects."}
        onClose={closeTaskModal}
      />

      <form
        onSubmit={
          editingTaskId
            ? handleUpdateTask
            : handleCreateTask
        }
      >
        <label>Task Name</label>

        <input
          type="text"
          placeholder="Enter task name"
          value={newTask.name}
          onChange={(e) =>
            setNewTask({
              ...newTask,
              name: e.target.value,
            })
          }
          required
        />

        <label>Select Project</label>

        <select
          value={newTask.projectId}
          onChange={(e) =>
            setNewTask({
              ...newTask,
              projectId: e.target.value,
            })
          }
          required
        >
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <label>Priority</label>

        <select
          value={newTask.priority}
          onChange={(e) =>
            setNewTask({
              ...newTask,
              priority: e.target.value,
            })
          }
        >
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <label>Due Date</label>

          <input
            type="date"
            value={newTask.dueDate}
            max="9999-12-31"
            onChange={(e) =>
              setNewTask({
                ...newTask,
                dueDate: e.target.value,
              })
            }
            required
          />

          <div className="form-group">
          <label htmlFor="task-assignee">Assign To</label>

          <AssigneePicker
            team={formTeam.projectId === newTask.projectId ? formTeam.team : []}
            isLoading={isFormTeamLoading}
            error={formTeam.projectId === newTask.projectId ? formTeam.error : ""}
            value={newTask.assignee}
            onChange={chooseTaskAssignee}
            projectName={projects.find((p) => p.id === newTask.projectId)?.name}
            legacyName={newTask.assignedTo}
            notice={newTask.notice}
            onLeave={closeTaskModal}
          />
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={closeTaskModal}
          >
            Cancel
          </button>

          <button type="submit" className="primary-button" disabled={isSaving || isFormTeamLoading}>
            {isSaving && <LoaderCircle size={16} className="spin" />}
            {isSaving ? "Saving..." : editingTaskId ? "Update Task" : "Create Task"}
          </button>
        </div>
      </form>
</Modal>
{/* Create Deployment Modal */}

<Modal
  open={showDeploymentModal}
  onClose={closeDeploymentModal}
  className="deployment-modal"
  label={editingDeploymentId ? "Edit Deployment" : "New Deployment"}
>

      <div className="deployment-modal-header">
        <span className="modal-header-icon">
          <Rocket size={20} strokeWidth={1.9} />
        </span>
        <div className="modal-header-text">
          <h2>
            {editingDeploymentId ? "Edit Deployment" : "New Deployment"}
          </h2>
          <p>{editingDeploymentId ? "Update this deployment record." : "Record a new application deployment."}</p>
        </div>

        <button
          type="button"
          className="icon-button deployment-close-button"
          aria-label="Close"
          onClick={closeDeploymentModal}
        >
          <X size={18} />
        </button>
      </div>

      <form
        onSubmit={
          editingDeploymentId
            ? handleUpdateDeployment
            : handleCreateDeployment
        }
      >

        <div className="deployment-form-grid">

          {/* Version */}

          <div className="deployment-form-group">
            <label>Version</label>
            <input
              type="text"
              placeholder="e.g. v1.2.0"
              value={newDeployment.version}
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  version: e.target.value,
                })
              }
              required
            />
          </div>

          {/* Project */}

          <div className="deployment-form-group">
            <label>Select Project</label>

            <select
              value={newDeployment.projectId}
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  projectId: e.target.value,
                })
              }
              required
            >
              <option value="">Choose Project</option>

              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Environment */}

          <div className="deployment-form-group">
            <label>Environment</label>

            <select
              value={newDeployment.environment}
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  environment: e.target.value,
                })
              }
            >
              <option value="Development">Development</option>
              <option value="Staging">Staging</option>
              <option value="Production">Production</option>
            </select>
          </div>

          {/* Status */}

          <div className="deployment-form-group">
            <label>Deployment Status</label>

            <select
              value={newDeployment.status}
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  status: e.target.value,
                })
              }
            >
              <option value="Pending">Pending</option>
              <option value="Successful">Successful</option>
              <option value="Failed">Failed</option>
              <option value="Rolled Back">Rolled Back</option>
            </select>
          </div>

          {/* Developer */}

          <div className="deployment-form-group">
            <label>Developer Name</label>

            <input
              type="text"
              placeholder="Enter developer name"
              value={newDeployment.developer}
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  developer: e.target.value,
                })
              }
              required
            />
          </div>

          {/* Date */}

          <div className="deployment-form-group">
            <label>Deployment Date</label>

            <input
              type="date"
              value={newDeployment.date}
              max="9999-12-31"
              onChange={(e) =>
                setNewDeployment({
                  ...newDeployment,
                  date: e.target.value,
                })
              }
              required
            />
          </div>

        </div>

        {/* Notes */}

        <div className="deployment-form-group deployment-notes">
          <label>Deployment Notes</label>

          <textarea
            placeholder="Describe the deployment..."
            rows="3"
            value={newDeployment.notes}
            onChange={(e) =>
              setNewDeployment({
                ...newDeployment,
                notes: e.target.value,
              })
            }
          />
        </div>

        {/* Buttons */}

        <div className="modal-actions">

          <button
            type="button"
            className="cancel-button"
            onClick={closeDeploymentModal}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={isSaving}
          >
            {isSaving && <LoaderCircle size={16} className="spin" />}
            {isSaving ? "Saving..." : editingDeploymentId ? "Update Deployment" : "Create Deployment"}
          </button>

        </div>

      </form>

</Modal>
{/* Deployment Details Modal */}

<Modal
  open={showDeploymentDetails && Boolean(selectedDeployment)}
  onClose={closeDeploymentDetails}
  closeOnBackdrop
  overlayClassName="deployment-details-overlay"
  className="deployment-details-modal"
  label="Deployment details"
>
  {selectedDeployment && (() => {
    const EnvironmentIcon = ENVIRONMENT_ICONS[selectedDeployment.environment] ?? Globe;
    const StatusIcon = DEPLOYMENT_STATUS_ICONS[selectedDeployment.status] ?? Clock3;
    const statusClass = selectedDeployment.status.toLowerCase().replace(" ", "-");

    return (
      <>
      <div className="deployment-details-header">
        <span className="modal-header-icon">
          <Rocket size={20} strokeWidth={1.9} />
        </span>

        <div className="modal-header-text">
          <span className="deployment-details-label">
            Deployment details
          </span>

          <h2>{selectedDeployment.version}</h2>
        </div>

        <span className={`deployment-status ${statusClass}`}>
          <StatusIcon size={13} strokeWidth={2.2} />
          {selectedDeployment.status}
        </span>

        <button
          className="icon-button deployment-details-close"
          aria-label="Close"
          onClick={closeDeploymentDetails}
        >
          <X size={18} />
        </button>
      </div>

      <div className="deployment-details-grid">

        <div className="deployment-detail-item">
          <span>
            <FolderKanban size={14} />
            Project Name
          </span>
          <strong>
            {projects.find(
              (p) => p.id === selectedDeployment.projectId
            )?.name || "Unknown Project"}
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <Tag size={14} />
            Version
          </span>
          <strong className="mono">{selectedDeployment.version}</strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <EnvironmentIcon size={14} />
            Environment
          </span>
          <strong>
            <span className={`environment-badge ${selectedDeployment.environment.toLowerCase()}`}>
              {selectedDeployment.environment}
            </span>
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <StatusIcon size={14} />
            Status
          </span>
          <strong className={`deployment-detail-status ${statusClass}`}>
            {selectedDeployment.status}
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <UserRound size={14} />
            Developer
          </span>
          <strong className="deployment-developer">
            <span className={`assignee-avatar small tone-${avatarTone(selectedDeployment.developer)}`}>
              {initialsOf(selectedDeployment.developer)}
            </span>
            {selectedDeployment.developer}
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <CalendarDays size={14} />
            Deployment Date
          </span>
          <strong>{formatDate(selectedDeployment.date)}</strong>
        </div>

      </div>

      <div className="deployment-detail-notes">
        <span>Deployment Notes</span>

        <p className={selectedDeployment.notes ? "" : "muted"}>
          {selectedDeployment.notes || "No deployment notes available."}
        </p>
      </div>

      <div className="deployment-details-footer">
        <button className="primary-button" onClick={closeDeploymentDetails}>
          Close Details
        </button>
      </div>
      </>
    );
  })()}
</Modal>

{/* Task Details Modal */}

<Modal
  open={showTaskDetails && Boolean(detailsTask)}
  onClose={closeTaskDetails}
  closeOnBackdrop
  overlayClassName="deployment-details-overlay"
  className="deployment-details-modal task-details-modal"
  label="Task details"
>
  {detailsTask && (() => {
    const PriorityIcon = PRIORITY_ICONS[detailsTask.priority] ?? Minus;
    const dueStatus = getTaskDueStatus(detailsTask);
    const project = projects.find((p) => p.id === detailsTask.projectId);

    return (
      <>
      <div className="deployment-details-header">
        <span className="modal-header-icon">
          <ListChecks size={20} strokeWidth={1.9} />
        </span>

        <div className="modal-header-text">
          <span className="deployment-details-label">Task details</span>
          <h2>{detailsTask.name}</h2>
        </div>

        <span className={`status tone-${TASK_STATUS_TONES[detailsTask.status] ?? "slate"}`}>
          <span className="status-dot" />
          {detailsTask.status}
        </span>

        <button
          className="icon-button deployment-details-close"
          aria-label="Close"
          onClick={closeTaskDetails}
        >
          <X size={18} />
        </button>
      </div>

      <div className="deployment-details-grid">
        <div className="deployment-detail-item">
          <span>
            <FolderKanban size={14} />
            Project
          </span>
          <strong>{project?.name || "Deleted Project"}</strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <PriorityIcon size={14} />
            Priority
          </span>
          <strong>
            <span className={`priority ${detailsTask.priority.toLowerCase()}`}>
              <PriorityIcon size={13} strokeWidth={2.4} />
              {detailsTask.priority}
            </span>
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <UserRound size={14} />
            Assigned To
          </span>
          <strong>
            <TaskAssignee task={detailsTask} />
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>
            <CalendarDays size={14} />
            Due Date
          </span>
          <strong>
            {detailsTask.dueDate ? formatDate(detailsTask.dueDate) : "No date"}
            {(dueStatus === "overdue" || dueStatus === "due-today") && (
              <small className={`due-status-label ${dueStatus}`}> · {DUE_STATUS_LABELS[dueStatus]}</small>
            )}
          </strong>
        </div>

        {detailsTask.createdAt && (
          <div className="deployment-detail-item">
            <span>
              <CalendarPlus size={14} />
              Created
            </span>
            <strong>{formatTimestamp(detailsTask.createdAt)}</strong>
          </div>
        )}

        {detailsTask.updatedAt && (
          <div className="deployment-detail-item">
            <span>
              <Clock3 size={14} />
              Last Updated
            </span>
            <strong>{timeAgo(detailsTask.updatedAt)}</strong>
          </div>
        )}
      </div>

      <div className="deployment-details-footer">
        <button
          className="cancel-button"
          onClick={() => {
            closeTaskDetails();
            handleEditTask(detailsTask);
          }}
        >
          Edit Task
        </button>
        <button className="primary-button" onClick={closeTaskDetails}>
          Close Details
        </button>
      </div>
      </>
    );
  })()}
</Modal>

      <Toaster />
      </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages (logged-in users are sent on to the app) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Everything else requires login. Workspace is a shared layout
              (sidebar, data, modals) that stays mounted between pages; it
              picks the page to show from the URL. */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Workspace />}>
              {Object.keys(PAGE_TITLES).map((path) => (
                <Route key={path} path={path} />
              ))}
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;