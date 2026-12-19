import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  ListChecks,
  Rocket,
  Activity,
} from "lucide-react"; 
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
} from "react-router-dom";
import "./App.css";


// My Projects Page

function ProjectsPage({
  projects,
  filteredProjects,
  projectSearch,
  setProjectSearch,
  projectStatusFilter,
  setProjectStatusFilter,
  getProjectProgress,
  handleEditProject,
  handleDeleteProject,
  setShowModal,
  setEditingProjectId,
  setNewProject,
}) {
  return (
    <section className="projects-page">

      <div className="page-heading">
        <div>
          <h1>My Projects</h1>
          <p>Manage and monitor all your projects in one place.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setEditingProjectId(null);

            setNewProject({
              name: "",
              description: "",
            });

            setShowModal(true);
          }}
        >
          + Create Project
        </button>
      </div>

      {/* Project Statistics */}

      <div className="project-page-stats">

        <div className="stat-card">
          <p>Total Projects</p>
          <h2>{projects.length}</h2>
          <span>All registered projects</span>
        </div>

        <div className="stat-card">
          <p>In Progress</p>
          <h2>
            {projects.filter(
              (project) => project.status === "In Progress"
            ).length}
          </h2>
          <span>Currently active</span>
        </div>

        <div className="stat-card">
          <p>Completed</p>
          <h2>
            {projects.filter(
              (project) => project.status === "Completed"
            ).length}
          </h2>
          <span>Successfully completed</span>
        </div>

      </div>

      {/* Search and Filters */}

      <div className="project-filters">

        <div className="project-search-box">
          <span>⌕</span>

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

        {filteredProjects.map((project) => (

          <div className="project-card" key={project.id}>

            <div className="project-top">

              <span className="project-icon purple">
                {project.name.charAt(0).toUpperCase()}
              </span>

              <span
                className={`status ${
                  project.status === "Completed"
                    ? "completed-status"
                    : "active-status"
                }`}
              >
                {project.status}
              </span>

            </div>

            <h3>{project.name}</h3>

            <p>{project.description}</p>

            <div className="progress-info">
              <span>Project Progress</span>
              <span>{getProjectProgress(project.id)}%</span>
            </div>

            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{
                  width: `${getProjectProgress(project.id)}%`,
                }}
              ></div>
            </div>

            <div className="project-actions">

              <button
                className="edit-button"
                onClick={() => handleEditProject(project)}
              >
                Edit
              </button>

              <button
                className="delete-button"
                onClick={() => handleDeleteProject(project.id)}
              >
                Delete
              </button>

            </div>

          </div>

        ))}

        {filteredProjects.length === 0 && (
          <div className="no-projects-message">
            <h3>No projects found</h3>
            <p>Try changing your search or filter criteria.</p>
          </div>
        )}

      </div>

    </section>
  );
}

function Dashboard() {
    const location = useLocation();
    const [projects, setProjects] = useState([
    {
      id: 1,
      name: "Website Redesign",
      description: "Redesigning the company website.",
      progress: 75,
      status: "In Progress",
    },
    {
      id: 2,
      name: "Mobile Application",
      description: "Building a task management app.",
      progress: 45,
      status: "In Progress",
    },
    {
      id: 3,
      name: "Analytics Dashboard",
      description: "Project analytics and reporting.",
      progress: 100,
      status: "Completed",
    },
  ]);

  const [showModal, setShowModal] = useState(false);

  const [isDataLoaded, setIsDataLoaded] = useState(false);

  const [newProject, setNewProject] = useState({
    name: "",
    description: "",
  });

  const [editingProjectId, setEditingProjectId] = useState(null);

  // Projects Page Search and Filter States

  const [projectSearch, setProjectSearch] = useState("");

  const [projectStatusFilter, setProjectStatusFilter] = useState("All");

  // Developers List

  const developers = [
    "Shivam Jadhav",
    "Kapil Jadhav",
    "Vaishnavi Darekar",
    "Alex Morgan",
    "Sarah Wilson",
    "David Chen",
    "Emily Johnson",
  ];

  // Task Management State

    const [tasks, setTasks] = useState([
    {
      id: 1,
      name: "Design homepage",
      projectId: 1,
      priority: "High",
      status: "In Progress",
      dueDate: "2026-12-20",
      assignedTo: "Shivam Jadhav",
    },
    {
      id: 2,
      name: "Fix login issue",
      projectId: 2,
      priority: "Medium",
      status: "Todo",
      dueDate: "2026-12-15",
      assignedTo: "Kapil Jadhav",
    },
    {
      id: 3,
      name: "Create reports",
      projectId: 3,
      priority: "Low",
      status: "Completed",
      dueDate: "2026-12-25",
      assignedTo: "Vaishnavi Darekar",
    },
  ]);

// Task Search and Filter States

  const [searchTerm, setSearchTerm] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");

  const [priorityFilter, setPriorityFilter] = useState("All");

  const [assigneeFilter, setAssigneeFilter] = useState("All");

  const [showTaskModal, setShowTaskModal] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState(null);

  const [newTask, setNewTask] = useState({
    name: "",
    projectId: "1",
    priority: "Medium",
    assignedTo: "",
    dueDate: "",
  });

// Deployment Management State

const [deployments, setDeployments] = useState([
  {
    id: 1,
    version: "v1.0.0",
    projectId: 1,
    environment: "Production",
    status: "Successful",
    developer: "Shivam",
    date: "2026-12-17",
    notes: "Initial production release",
  },
  {
    id: 2,
    version: "v1.0.1",
    projectId: 2,
    environment: "Staging",
    status: "Failed",
    developer: "Shivam",
    date: "2026-12-16",
    notes: "API connection issue",
  },
  {
    id: 3,
    version: "v1.1.0",
    projectId: 3,
    environment: "Development",
    status: "Pending",
    developer: "Shivam",
    date: "2026-12-18",
    notes: "Testing new dashboard features",
  },
]);

// Activity History State

const [activities, setActivities] = useState([
  {
    id: 1,
    type: "deployment",
    title: "Deployment Successful",
    description: "Version v1.0.0 was deployed to Production.",
    date: new Date().toLocaleString()
  },
  {
    id: 2,
    type: "task",
    title: "Task Completed",
    description: "Initial project setup completed.",
    date: new Date().toLocaleString()
  },
  {
    id: 3,
    type: "project",
    title: "Project Created",
    description: "Welcome to DevTrack!",
    date: new Date().toLocaleString()
  }
]);

// Load saved data from Local Storage

useEffect(() => {
  const savedProjects = localStorage.getItem("devtrack_projects");
  const savedTasks = localStorage.getItem("devtrack_tasks");
  const savedDeployments = localStorage.getItem("devtrack_deployments");
  const savedActivities = localStorage.getItem("devtrack_activities");

  if (savedProjects) setProjects(JSON.parse(savedProjects));
  if (savedTasks) setTasks(JSON.parse(savedTasks));
  if (savedDeployments) setDeployments(JSON.parse(savedDeployments));
  if (savedActivities) setActivities(JSON.parse(savedActivities));

  setIsDataLoaded(true);
}, []);

// Save data whenever application state changes

useEffect(() => {
  if (!isDataLoaded) return;

  localStorage.setItem("devtrack_projects", JSON.stringify(projects));
  localStorage.setItem("devtrack_tasks", JSON.stringify(tasks));
  localStorage.setItem("devtrack_deployments", JSON.stringify(deployments));
  localStorage.setItem("devtrack_activities", JSON.stringify(activities));
}, [projects, tasks, deployments, activities, isDataLoaded]);

// Reusable Activity Logger

const addActivity = (type, title, description) => {
  const newActivity = {
    id: Date.now(),
    type,
    title,
    description,
    date: new Date().toLocaleString()
  };

  setActivities((prevActivities) => [
    newActivity,
    ...prevActivities
  ]);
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

  function handleCreateProject(e) {
    e.preventDefault();

    const project = {
      id: Date.now(),
      name: newProject.name,
      description: newProject.description,
      progress: 0,
      status: "In Progress",
    };

    setProjects((previousProjects) => [
      ...previousProjects,
      project,
    ]);

    addActivity(
      "project",
      "Project Created",
      `New project "${project.name}" was created successfully.`
    );

    setNewProject({
      name: "",
      description: "",
    });

    setShowModal(false);
  }

  function handleEditProject(project) {
  setEditingProjectId(project.id);

  setNewProject({
    name: project.name,
    description: project.description,
  });

  setShowModal(true);
}

function handleUpdateProject(e) {
  e.preventDefault();

  setProjects((previousProjects) =>
    previousProjects.map((project) =>
      project.id === editingProjectId
        ? {
            ...project,
            name: newProject.name,
            description: newProject.description,
          }
        : project
    )
  );

  addActivity(
    "project",
    "Project Updated",
    `Project "${newProject.name}" was updated successfully.`
  );

  setEditingProjectId(null);

  setNewProject({
    name: "",
    description: "",
  });

  setShowModal(false);
}

function handleDeleteProject(projectId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this project?"
  );

  if (confirmDelete) {
  const deletedProject = projects.find(
    (project) => project.id === projectId
  );

  setProjects((previousProjects) =>
    previousProjects.filter(
      (project) => project.id !== projectId
    )
  );

  addActivity(
    "project",
    "Project Deleted",
    `Project "${deletedProject?.name || "Unknown Project"}" was deleted.`
  );
}
}
function handleCreateTask(e) {
  e.preventDefault();

  const task = {
    id: Date.now(),
    name: newTask.name,
    projectId: Number(newTask.projectId),
    priority: newTask.priority,
    assignedTo: newTask.assignedTo,
    status: "Todo",
    dueDate: newTask.dueDate,
  };

  setTasks((previousTasks) => [
    ...previousTasks,
    task,
  ]);

  addActivity(
    "task",
    "Task Created",
    `New task "${task.name}" was created successfully.`
  );

  setNewTask({
    name: "",
    projectId: "1",
    priority: "Medium",
    assignedTo: "",
    dueDate: "",
  });

  setShowTaskModal(false);
}
function handleEditTask(task) {
  setEditingTaskId(task.id);

  setNewTask({
    name: task.name,
    projectId: String(task.projectId),
    priority: task.priority,
    dueDate: task.dueDate || "",
    assignedTo: task.assignedTo || "",
  });

  setShowTaskModal(true);
}
function handleUpdateTask(e) {
  e.preventDefault();

  setTasks((previousTasks) =>
    previousTasks.map((task) =>
      task.id === editingTaskId
        ? {
            ...task,
            name: newTask.name,
            projectId: Number(newTask.projectId),
            priority: newTask.priority,
            dueDate: newTask.dueDate,
            assignedTo: newTask.assignedTo,
          }
        : task
    )
  );

  addActivity(
    "task",
    "Task Updated",
    `Task "${newTask.name}" was updated successfully.`
  );

  setEditingTaskId(null);

  setNewTask({
    name: "",
    projectId: "1",
    priority: "Medium",
    assignedTo: "",
    dueDate: "",
  });

  setShowTaskModal(false);
}
function handleDeleteTask(taskId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this task?"
  );

  if (confirmDelete) {
    const deletedTask = tasks.find(
      (task) => task.id === taskId
    );
    setTasks((previousTasks) =>
      previousTasks.filter(
        (task) => task.id !== taskId
      )
    );
    addActivity(
      "task",
      "Task Deleted",
      `Task "${deletedTask?.name || "Unknown Task"}" was deleted.`
    );
  }
}
function handleUpdateTaskStatus(taskId, newStatus) {
  const updatedTask = tasks.find(
    (task) => task.id === taskId
  );
  setTasks((previousTasks) =>
    previousTasks.map((task) =>
      task.id === taskId
        ? { ...task, status: newStatus }
        : task
    )
  );
  addActivity(
    "task",
    "Task Status Updated",
    `Task "${updatedTask?.name || "Unknown Task"}" status changed to ${newStatus}.`
  );
}

// Handle Create Deployment

const handleCreateDeployment = (e) => {
  e.preventDefault();
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(newDeployment.date)) {
      alert("Please enter a valid date with a 4-digit year.");
      return;
    }

  if (
    !newDeployment.version.trim() ||
    !newDeployment.projectId ||
    !newDeployment.developer.trim() ||
    !newDeployment.date
  ) {
    alert("Please fill in all required fields.");
    return;
  }

  const deployment = {
    ...newDeployment,
    id: Date.now(),
    projectId: Number(newDeployment.projectId),
  };

  setDeployments((prevDeployments) => [
    deployment,
    ...prevDeployments,
  ]);

  addActivity(
    "deployment",
    "Deployment Created",
    `Version ${deployment.version} was deployed to ${deployment.environment} with status ${deployment.status}.`
  );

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

const handleUpdateDeployment = (e) => {
  e.preventDefault();
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(newDeployment.date)) {
      alert("Please enter a valid date with a 4-digit year.");
      return;
    }

  if (
    !newDeployment.version.trim() ||
    !newDeployment.projectId ||
    !newDeployment.developer.trim() ||
    !newDeployment.date
  ) {
    alert("Please fill in all required fields.");
    return;
  }

  setDeployments((prevDeployments) =>
    prevDeployments.map((deployment) =>
      deployment.id === editingDeploymentId
        ? {
            ...deployment,
            ...newDeployment,
            projectId: Number(newDeployment.projectId),
          }
        : deployment
    )
  );

  addActivity(
    "deployment",
    "Deployment Updated",
    `Version ${newDeployment.version} was updated successfully.`
  );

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
};

// Handle Delete Deployment

const handleDeleteDeployment = (deploymentId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this deployment?"
  );

  if (confirmDelete) {
    const deletedDeployment = deployments.find(
      (deployment) => deployment.id === deploymentId
    );

    setDeployments((prevDeployments) =>
      prevDeployments.filter(
        (deployment) => deployment.id !== deploymentId
      )
    );

    addActivity(
      "deployment",
      "Deployment Deleted",
      `Deployment ${deletedDeployment?.version || "Unknown"} was deleted successfully.`
    );
  }
};

// Filter Projects

  const filteredProjects = projects.filter((project) => {

    const matchesSearch =
      project.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
      project.description.toLowerCase().includes(projectSearch.toLowerCase());

    const matchesStatus =
      projectStatusFilter === "All" ||
      project.status === projectStatusFilter;

    return matchesSearch && matchesStatus;
  });


// Filter Tasks

const filteredTasks = tasks.filter((task) => {

  const matchesSearch = task.name
    .toLowerCase()
    .includes(searchTerm.toLowerCase());

  const matchesStatus =
    statusFilter === "All" ||
    task.status === statusFilter;

  const matchesPriority =
    priorityFilter === "All" ||
    task.priority === priorityFilter;

  const matchesAssignee =
  assigneeFilter === "All" ||
  task.assignedTo === assigneeFilter;

  return (
  matchesSearch &&
  matchesStatus &&
  matchesPriority &&
  matchesAssignee
);

});
// Filter Deployments

const filteredDeployments = deployments.filter((deployment) => {

  const project = projects.find(
    (project) => project.id === deployment.projectId
  );

  const matchesSearch =
    deployment.version.toLowerCase().includes(deploymentSearch.toLowerCase()) ||
    deployment.developer.toLowerCase().includes(deploymentSearch.toLowerCase()) ||
    (project && project.name.toLowerCase().includes(deploymentSearch.toLowerCase()));

  const matchesEnvironment =
    environmentFilter === "All" ||
    deployment.environment === environmentFilter;

  const matchesStatus =
    deploymentStatusFilter === "All" ||
    deployment.status === deploymentStatusFilter;

  return matchesSearch && matchesEnvironment && matchesStatus;
});

// Task Due Date Status

const getTaskDueStatus = (task) => {
  if (task.status === "Completed") {
    return "completed";
  }

  if (!task.dueDate) {
    return "no-date";
  }

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  if (task.dueDate < todayString) {
    return "overdue";
  }

  if (task.dueDate === todayString) {
    return "due-today";
  }

  return "upcoming";
};

// Dynamic Dashboard Statistics

const overdueTasks = tasks.filter(
  (task) => getTaskDueStatus(task) === "overdue"
).length;

const totalProjects = projects.length;

// Calculate automatic project progress
const getProjectProgress = (projectId) => {
  const projectTasks = tasks.filter(
    (task) => Number(task.projectId) === Number(projectId)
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

const activeTasks = tasks.filter(
  (task) => task.status === "In Progress" || task.status === "In Review"
).length;

const completedTasks = tasks.filter(
  (task) => task.status === "Completed"
).length;

const pendingTasks = tasks.filter(
  (task) => task.status === "Todo"
).length;
// Dynamic Deployment Statistics

const totalDeployments = deployments.length;

const successfulDeployments = deployments.filter(
  (deployment) => deployment.status === "Successful"
).length;

const failedDeployments = deployments.filter(
  (deployment) => deployment.status === "Failed"
).length;

const pendingDeployments = deployments.filter(
  (deployment) => deployment.status === "Pending"
).length;
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">D</span>
          <h2>DevTrack</h2>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-heading">MENU</p>

          <nav>
            <Link
              to="/"
              className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
            >
              <span>▦</span> Dashboard
            </Link>

            <Link
              to="/projects"
              className={`nav-link ${location.pathname === "/projects" ? "active" : ""}`}
            >
              <span>▣</span> My Projects
            </Link>

            <Link to="/tasks" className="nav-link">
              <span>✓</span> My Tasks
            </Link>

            <Link to="/team" className="nav-link">
              <span>♧</span> Team
            </Link>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <p>DevTrack v1.0</p>
          <p>Made for productive teams.</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="welcome-text">Welcome back,</p>
            <h2>Shivam 👋</h2>
          </div>

          <div className="profile">
            <span className="notification">♧</span>
            <div className="avatar">SJ</div>
          </div>
        </header>

        {location.pathname === "/projects" ? (
          <ProjectsPage
            projects={projects}
            filteredProjects={filteredProjects}
            projectSearch={projectSearch}
            setProjectSearch={setProjectSearch}
            projectStatusFilter={projectStatusFilter}
            setProjectStatusFilter={setProjectStatusFilter}
            getProjectProgress={getProjectProgress}
            handleEditProject={handleEditProject}
            handleDeleteProject={handleDeleteProject}
            setShowModal={setShowModal}
            setEditingProjectId={setEditingProjectId}
            setNewProject={setNewProject}
          />
        ) : (
          <section className="dashboard-content">
          <div className="page-heading">
            <div className="heading-title-group">
              <span className="heading-icon dashboard-icon">
                <LayoutDashboard />
              </span>

              <div>
                <h1>Dashboard</h1>
                <p>Here's what's happening with your projects today.</p>
              </div>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <p>Total Projects</p>
              <h2>{totalProjects}</h2>
              <span>All your projects</span>
            </div>

            <div className="stat-card">
              <p>Active Tasks</p>
              <h2>{activeTasks}</h2>
              <span>Currently in progress</span>
            </div>

            <div className="stat-card">
              <p>Completed Tasks</p>
              <h2>{completedTasks}</h2>
              <span>Successfully completed</span>
            </div>

            <div className="stat-card">
              <p>Pending Tasks</p>
              <h2>{pendingTasks}</h2>
              <span>Waiting to be started</span>
            </div>

            <div className="stat-card overdue-task-stat-card">
              <div className="stat-card-header">
                <div className="stat-icon overdue-icon">!</div>
                <span className="stat-label">Overdue Tasks</span>
              </div>

              <h2 className="stat-value">{overdueTasks}</h2>

              <p className="stat-description">
                Tasks past their due date
              </p>
            </div>

            {/* Deployment Statistics */}

            <div className="stat-card deployment-stat-card total-deployments">
              <p>Total Deployments</p>
              <h2>{totalDeployments}</h2>
              <span>All deployment records</span>
            </div>

            <div className="stat-card deployment-stat-card successful-deployments">
              <p>Successful Deployments</p>
              <h2>{successfulDeployments}</h2>
              <span>Successfully released</span>
            </div>

            <div className="stat-card deployment-stat-card failed-deployments">
              <p>Failed Deployments</p>
              <h2>{failedDeployments}</h2>
              <span>Deployments requiring attention</span>
            </div>

            <div className="stat-card deployment-stat-card pending-deployments">
              <p>Pending Deployments</p>
              <h2>{pendingDeployments}</h2>
              <span>Awaiting completion</span>
            </div>
          </div>

          <section className="projects-section">
            <div className="section-heading">
              <div className="heading-title-group">
                <span className="heading-icon">✓</span>

                <div>
                  <h2>Recent Tasks</h2>
                  <p>Your latest assigned tasks.</p>
                </div>
              </div>

              <button
                className="primary-button"
                onClick={() => {
                  setEditingProjectId(null);

                  setNewProject({
                    name: "",
                    description: "",
                  });

                  setShowModal(true);
                }}
              >
                + Create Project
              </button>
            </div>

            <div className="projects-grid">
             {projects.map((project) => (
              <div className="project-card" key={project.id}>
                 <div className="project-top">
                    <span className="project-icon purple">
                   {project.name.charAt(0).toUpperCase()}
                     </span>

                    <span
                    className={`status ${
                      project.status === "Completed"
                        ? "completed-status"
                        : "active-status"
                    }`}
                  >
                    {project.status}
                  </span>
                  </div>

                 <h3>{project.name}</h3>

                 <p>{project.description}</p>

                <div className="progress-info">
                  <span>Progress</span>
                  <span>{getProjectProgress(project.id)}%</span>
                </div>

                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${getProjectProgress(project.id)}%`,
                    }}
                  ></div>
                </div>
                <div className="project-actions">
                <button
                  className="edit-button"
                  onClick={() => handleEditProject(project)}
                >
                  Edit
                </button>

                <button
                  className="delete-button"
                  onClick={() => handleDeleteProject(project.id)}
                >
                  Delete
                </button>
              </div>
              </div>
            ))}
          </div>
          </section>

          <section className="tasks-section">
            <div className="section-heading">
              <div>
                <h2>Recent Tasks</h2>
                <p>Your latest assigned tasks.</p>
              </div>

              <button
                className="primary-button"
                onClick={() => {
                  setEditingTaskId(null);

                  setNewTask({
                    name: "",
                    projectId: "1",
                    priority: "Medium",
                    assignedTo: "",
                    dueDate: "",
                  });

                  setShowTaskModal(true);
                }}
              >
                + Create Task
              </button>
            </div>

            {/* Task Search and Filters */}

            <div className="task-filters">

              {/* Search Input */}

              <div className="task-search-box">

                <span className="search-icon">⌕</span>

                <input
                  type="text"
                  placeholder="Search tasks by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

              </div>

              {/* Status Filter */}

              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >

                <option value="All">All Statuses</option>
                <option value="Todo">Todo</option>
                <option value="In Progress">In Progress</option>
                <option value="In Review">In Review</option>
                <option value="Completed">Completed</option>

              </select>

              {/* Priority Filter */}

              <select
                className="filter-select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >

                <option value="All">All Priorities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>

              </select>

              {/* Assigned Developer Filter */}

                <select
                  className="filter-select assignee-filter-select"
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                >
                  <option value="All">All Developers</option>

                  {developers.map((developer, index) => (
                    <option key={index} value={developer}>
                      {developer}
                    </option>
                  ))}
                </select>

              {/* Clear Filters */}

              <button
                className="clear-filters-button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("All");
                  setPriorityFilter("All");
                  setAssigneeFilter("All");
                }}
              >
                Clear Filters
              </button>

            </div>
            
            <div className="task-table">

            {/* Table Header */}

            <div className="task-row task-header">
              <span>Task Name</span>
              <span>Project</span>
              <span>Assigned Developer</span>
              <span>Priority</span>
              <span>Due Date</span>
              <span>Status</span>
              <span>Actions</span>
            </div>

            {/* Task Records */}

            {filteredTasks.map((task) => {

              const project = projects.find(
                (project) => project.id === task.projectId
              );

              const dueStatus = getTaskDueStatus(task);

              const dueStatusLabel = {
                overdue: "Overdue",
                "due-today": "Due Today",
                upcoming: "Upcoming",
                completed: "Completed",
                "no-date": "No Date",
              };

              return (
                <div className="task-row" key={task.id}>

                  {/* Task Name */}

                  <span>{task.name}</span>

                  {/* Project Name */}

                  <span>
                    {project ? project.name : "Deleted Project"}
                  </span>

                  {/* Assigned Developer */}

                    <div className="task-assignee">
                      <span className="assignee-avatar">
                        {task.assignedTo
                          ? task.assignedTo.charAt(0).toUpperCase()
                          : "?"}
                      </span>

                      <span className="assignee-name">
                        {task.assignedTo || "Unassigned"}
                      </span>
                    </div>

                  {/* Priority */}

                  <span className={`priority ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>

                  {/* Due Date */}

                  <div className="task-due-date">

                    <span className={`due-date-badge ${dueStatus}`}>
                      {dueStatus === "overdue" && "● "}
                      {dueStatus === "due-today" && "● "}
                      {dueStatus === "upcoming" && "● "}

                      {dueStatus === "no-date"
                        ? "No Date"
                        : dueStatus === "completed"
                        ? "Completed"
                        : new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                    </span>

                    {dueStatus !== "completed" &&
                      dueStatus !== "no-date" && (
                        <small className={`due-status-label ${dueStatus}`}>
                          {dueStatusLabel[dueStatus]}
                        </small>
                      )}

                  </div>

                  {/* Task Status */}

                  <select
                    className={`task-status ${
                      task.status.toLowerCase().replace(" ", "-")
                    }`}
                    value={task.status}
                    onChange={(e) =>
                      handleUpdateTaskStatus(task.id, e.target.value)
                    }
                  >
                    <option value="Todo">Todo</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>

                  {/* Actions */}

                  <div className="task-actions">

                    <button
                      className="task-edit-button"
                      onClick={() => handleEditTask(task)}
                    >
                      Edit
                    </button>

                    <button
                      className="task-delete-button"
                      onClick={() => handleDeleteTask(task.id)}
                    >
                      Delete
                    </button>

                  </div>

                </div>
              );
            })}

            {/* No Tasks Message */}

            {filteredTasks.length === 0 && (
              <div className="no-tasks-message">
                <h3>No tasks found</h3>
                <p>
                  Try changing your search or filter criteria.
                </p>
              </div>
            )}

          </div>
      </section>
      {/* Deployment History Section */}

      <section className="deployments-section">

        <div className="section-heading">
          <div className="heading-title-group">
            <span className="heading-icon">🚀</span>

            <div>
              <h2>Deployment History</h2>
              <p>Monitor your recent application deployments.</p>
            </div>
          </div>

          <button
            className="primary-button"
            onClick={() => setShowDeploymentModal(true)}
          >
            + New Deployment
          </button>
        </div>

        <div className="deployment-table">
          {/* Deployment Search and Filters */}

          <div className="deployment-filters">

            {/* Search */}

            <div className="deployment-search-box">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search version, project or developer..."
                value={deploymentSearch}
                onChange={(e) => setDeploymentSearch(e.target.value)}
              />
            </div>

            {/* Environment Filter */}

            <select
              className="deployment-filter-select"
              value={environmentFilter}
              onChange={(e) => setEnvironmentFilter(e.target.value)}
            >
              <option value="All">All Environments</option>
              <option value="Development">Development</option>
              <option value="Staging">Staging</option>
              <option value="Production">Production</option>
            </select>

            {/* Status Filter */}

            <select
              className="deployment-filter-select"
              value={deploymentStatusFilter}
              onChange={(e) => setDeploymentStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Successful">Successful</option>
              <option value="Failed">Failed</option>
              <option value="Pending">Pending</option>
              <option value="Rolled Back">Rolled Back</option>
            </select>

            {/* Clear Filters */}

            <button
              className="deployment-clear-button"
              onClick={() => {
                setDeploymentSearch("");
                setEnvironmentFilter("All");
                setDeploymentStatusFilter("All");
              }}
            >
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

          {filteredDeployments.map((deployment) => {

            const project = projects.find(
              (project) => project.id === deployment.projectId
            );

            return (
              <div className="deployment-row" key={deployment.id}>

                <span className="deployment-version">
                  {deployment.version}
                </span>

                <span>
                  {project ? project.name : "Deleted Project"}
                </span>

                <span className={`environment-badge ${deployment.environment.toLowerCase()}`}>
                  {deployment.environment}
                </span>

                <span className={`deployment-status ${deployment.status.toLowerCase().replace(" ", "-")}`}>
                  {deployment.status}
                </span>

                <span>{deployment.developer}</span>

                <span>{deployment.date}</span>

                <div className="deployment-actions">
                  <button
                    className="deployment-edit-button"
                    onClick={() => handleEditDeployment(deployment)}
                  >
                    Edit
                  </button>

                  <button
                    className="deployment-delete-button"
                    onClick={() => handleDeleteDeployment(deployment.id)}
                  >
                    Delete
                  </button>

                  <button
                    className="view-deployment-button"
                    onClick={() => {
                      setSelectedDeployment(deployment);
                      setShowDeploymentDetails(true);
                    }}
                  >
                    View Details
                  </button>
                </div>

              </div>
            );
          })}
          {filteredDeployments.length === 0 && (
            <div className="no-deployments-message">
              <h3>No deployments found</h3>
              <p>Try changing your search or filter criteria.</p>
            </div>
          )}

        </div>

      </section>
      {/* Activity History Section */}

<section className="activity-section">

  <div className="activity-section-header">
    <div className="heading-title-group">
      <span className="heading-icon">📋</span>

      <div>
        <h2>Activity History</h2>
        <p>Track everything happening across your workspace.</p>
      </div>
    </div>

    <span className="activity-count">
      {activities.length} Activities
    </span>
  </div>

  <div className="activity-timeline">

    {activities.length > 0 ? (
      activities.map((activity) => (

        <div className="activity-item" key={activity.id}>

          <div className={`activity-icon ${activity.type}`}>
            {activity.type === "project" && "📁"}
            {activity.type === "task" && "✓"}
            {activity.type === "deployment" && "🚀"}
          </div>

          <div className="activity-content">

            <div className="activity-title-row">
              <h3>{activity.title}</h3>
              <span className="activity-date">
                {activity.date}
              </span>
            </div>

            <p>{activity.description}</p>

          </div>

        </div>

      ))
    ) : (
      <div className="activity-empty">
        <span>📋</span>
        <h3>No Activities Yet</h3>
        <p>Your recent project activities will appear here.</p>
      </div>
    )}

  </div>

        </section>
      </section>
      )}
    </main>
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>
              {editingProjectId ? "Edit Project" : "Create New Project"}
            </h2>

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
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingProjectId ? "Update Project" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Task Modal */}

{showTaskModal && (
  <div className="modal-overlay">
    <div className="modal">
      <h2>
        {editingTaskId ? "Edit Task" : "Create New Task"}
      </h2>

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
          <label>Assign Developer</label>

          <select
            value={newTask.assignedTo}
            onChange={(e) =>
              setNewTask({
                ...newTask,
                assignedTo: e.target.value,
              })
            }
            required
          >
            <option value="">Select Developer</option>

            {developers.map((developer, index) => (
              <option key={index} value={developer}>
                {developer}
              </option>
            ))}
          </select>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={() => {
              setShowTaskModal(false);
              setEditingTaskId(null);

              setNewTask({
                name: "",
                projectId: "1",
                priority: "Medium",
                assignedTo: "",
                dueDate: "",
              });
            }}
          >
            Cancel
          </button>

          <button type="submit" className="primary-button">
            {editingTaskId ? "Update Task" : "Create Task"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
{/* Create Deployment Modal */}

{showDeploymentModal && (
  <div className="modal-overlay">
    <div className="modal deployment-modal">

      <div className="deployment-modal-header">
        <div>
          <h2>
            {editingDeploymentId ? "Edit Deployment" : "New Deployment"}
          </h2>
          <p>Record a new application deployment.</p>
        </div>

        <button
          type="button"
          className="deployment-close-button"
          onClick={() => setShowDeploymentModal(false)}
        >
          ×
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
            onClick={() => setShowDeploymentModal(false)}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
          >
            {editingDeploymentId ? "Update Deployment" : "Create Deployment"}
          </button>

        </div>

      </form>

    </div>
  </div>
)}
{/* Deployment Details Modal */}

{showDeploymentDetails && selectedDeployment && (
  <div
    className="deployment-details-overlay"
    onClick={() => {
      setShowDeploymentDetails(false);
      setSelectedDeployment(null);
    }}
  >
    <div
      className="deployment-details-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="deployment-details-header">
        <div>
          <span className="deployment-details-label">
            DEPLOYMENT DETAILS
          </span>

          <h2>{selectedDeployment.version}</h2>
        </div>

        <button
          className="deployment-details-close"
          onClick={() => {
            setShowDeploymentDetails(false);
            setSelectedDeployment(null);
          }}
        >
          ×
        </button>
      </div>

      <div className="deployment-details-grid">

        <div className="deployment-detail-item">
          <span>Project Name</span>
          <strong>
            {projects.find(
              (p) => p.id === selectedDeployment.projectId
            )?.name || "Unknown Project"}
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>Version</span>
          <strong>{selectedDeployment.version}</strong>
        </div>

        <div className="deployment-detail-item">
          <span>Environment</span>
          <strong>{selectedDeployment.environment}</strong>
        </div>

        <div className="deployment-detail-item">
          <span>Status</span>
          <strong
            className={`deployment-detail-status ${selectedDeployment.status
              .toLowerCase()
              .replace(" ", "-")}`}
          >
            {selectedDeployment.status}
          </strong>
        </div>

        <div className="deployment-detail-item">
          <span>Developer</span>
          <strong>{selectedDeployment.developer}</strong>
        </div>

        <div className="deployment-detail-item">
          <span>Deployment Date</span>
          <strong>{selectedDeployment.date}</strong>
        </div>

      </div>

      <div className="deployment-detail-notes">
        <span>Deployment Notes</span>

        <p>
          {selectedDeployment.notes || "No deployment notes available."}
        </p>
      </div>

      <div className="deployment-details-footer">
        <button
          onClick={() => {
            setShowDeploymentDetails(false);
            setSelectedDeployment(null);
          }}
        >
          Close Details
        </button>
      </div>

    </div>
  </div>
)}
      </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;