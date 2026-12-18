import { useMemo, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";
import { TaskDetails } from "../components/TaskDetails";
import { TaskEditorModal } from "../components/TaskEditorModal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { TASK_PRIORITIES, TASK_STATUSES } from "../services/taskStorage";

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function displayDate(value) {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function TasksPage({ tasks, employees, metrics, onCreate, onEdit, onDelete, onReply }) {
  const [query, setQuery] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [deadlineFilter, setDeadlineFilter] = useState("All");
  const [editorTask, setEditorTask] = useState(undefined);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [deleteTaskRecord, setDeleteTaskRecord] = useState(null);

  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const searchMatches = `${task.title} ${task.employeeName} ${task.employeeId} ${task.description}`
      .toLowerCase().includes(query.toLowerCase());
    const deadlineMatches = deadlineFilter === "All"
      || deadlineFilter === "With queries"
      || (deadlineFilter === "Overdue" && task.status !== "Completed" && task.dueDate < todayString())
      || (deadlineFilter === "Due today" && task.dueDate === todayString())
      || (deadlineFilter === "Upcoming" && task.dueDate >= todayString() && task.status !== "Completed");
    const hasQueries = task.discussions.length > 0;
    return searchMatches
      && (employeeFilter === "All" || task.employeeId === employeeFilter)
      && (statusFilter === "All" || task.status === statusFilter)
      && (priorityFilter === "All" || task.priority === priorityFilter)
      && deadlineMatches
      && (deadlineFilter !== "With queries" || hasQueries);
  }), [tasks, query, employeeFilter, statusFilter, priorityFilter, deadlineFilter]);

  const progress = employees.map((employee) => {
    const assigned = tasks.filter((task) => task.employeeId === employee.employeeId);
    const completed = assigned.filter((task) => task.status === "Completed").length;
    return {
      employee,
      total: assigned.length,
      completed,
      percentage: assigned.length ? Math.round((completed / assigned.length) * 100) : 0,
    };
  }).filter((entry) => entry.total);
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);

  function saveTask(values) {
    const assignee = employees.find((employee) => employee.employeeId === values.employeeId);
    if (!assignee) return false;
    const success = editorTask
      ? onEdit(editorTask.id, values, assignee)
      : onCreate(values, assignee);
    if (success) setEditorTask(undefined);
    return success;
  }

  function deleteSelectedTask() {
    if (!deleteTaskRecord) return;
    const success = onDelete(deleteTaskRecord.id);
    if (success) setDeleteTaskRecord(null);
  }

  return (
    <>
      <PageHeader
        eyebrow="Work management"
        title="Tasks"
        description="Create assignments, review progress, and respond to employee queries."
        action={<button className="primary-button" onClick={() => setEditorTask(null)}>Create task</button>}
      />

      <section className="stats-grid task-metrics-grid">
        <StatCard label="Total tasks" value={metrics.total} detail="Saved assignments" />
        <StatCard label="To Do" value={metrics["To Do"]} detail="Not yet started" />
        <StatCard label="In Progress" value={metrics["In Progress"]} detail="Being worked on" />
        <StatCard label="Blocked" value={metrics.Blocked} detail="Needs attention" />
        <StatCard label="Completed" value={metrics.Completed} detail={`${metrics.completionPercentage}% complete`} />
        <StatCard label="Overdue" value={metrics.overdue} detail="Past due, not completed" />
        <StatCard label="Unanswered queries" value={metrics.unansweredQueries} detail="Awaiting Admin reply" />
      </section>

      <section className="panel">
        <div className="panel-heading"><h2>All tasks</h2><span>{filteredTasks.length} tasks</span></div>
        <div className="toolbar task-filters">
          <label className="search-box">
            Search tasks
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, description, employee..." />
          </label>
          <label className="field">
            Employee
            <select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
              <option value="All">All employees</option>
              {employees.map((employee) => <option value={employee.employeeId} key={employee.id}>{employee.fullName}</option>)}
            </select>
          </label>
          <label className="field">
            Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="All">All statuses</option>
              {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
          <label className="field">
            Priority
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
              <option value="All">All priorities</option>
              {TASK_PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
            </select>
          </label>
          <label className="field">
            Deadline
            <select value={deadlineFilter} onChange={(event) => setDeadlineFilter(event.target.value)}>
              <option value="All">All deadlines</option>
              <option>Overdue</option>
              <option>Due today</option>
              <option>Upcoming</option>
              <option>With queries</option>
            </select>
          </label>
        </div>
        {filteredTasks.length ? (
          <div className="task-card-list">
            {filteredTasks.map((task) => {
              const unanswered = task.discussions.filter((item) => item.replies.length === 0).length;
              return (
                <article className="task-card" key={task.id}>
                  <div className="task-card-main">
                    <div className="task-card-title">
                      <h3>{task.title}</h3>
                      <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      <span className={`status-pill task-status-${task.status.toLowerCase().replaceAll(" ", "-")}`}>{task.status}</span>
                    </div>
                    <p>{task.description}</p>
                    <div className="task-card-meta">
                      <span>{task.employeeName} · {task.employeeId}</span>
                      <span>Due {displayDate(task.dueDate)}</span>
                      <span>{task.discussions.length} quer{task.discussions.length === 1 ? "y" : "ies"} · {unanswered} unanswered</span>
                    </div>
                  </div>
                  <div className="row-actions task-card-actions">
                    <button className="secondary-button" onClick={() => setSelectedTaskId(task.id)}>Details &amp; queries</button>
                    <button className="secondary-button" onClick={() => setEditorTask(task)}>Edit</button>
                    <button className="icon-button danger" onClick={() => setDeleteTaskRecord(task)}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : <div className="empty-state">No tasks match these filters. Create a task or adjust the filters.</div>}
      </section>

      <section className="panel task-progress-panel">
        <div className="panel-heading"><h2>Employee progress</h2><span>Completed tasks per employee</span></div>
        {progress.length ? (
          <div className="task-progress-list">
            {progress.map(({ employee, total, completed, percentage }) => (
              <div className="task-progress-row" key={employee.id}>
                <div><strong>{employee.fullName}</strong><small>{completed} of {total} completed</small></div>
                <div className="bar-track"><div style={{ width: `${percentage}%` }} /></div>
                <strong>{percentage}%</strong>
              </div>
            ))}
          </div>
        ) : <div className="empty-state">Progress appears after tasks are assigned.</div>}
      </section>

      {editorTask !== undefined && (
        <TaskEditorModal
          task={editorTask || null}
          employees={employees}
          onClose={() => setEditorTask(undefined)}
          onSave={saveTask}
        />
      )}
      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          canManage
          onClose={() => setSelectedTaskId("")}
          onReply={onReply}
          onStatusChange={() => false}
          onSubmitQuery={() => false}
        />
      )}
      {deleteTaskRecord && (
        <ConfirmDialog
          task={deleteTaskRecord}
          onCancel={() => setDeleteTaskRecord(null)}
          onConfirm={deleteSelectedTask}
        />
      )}
    </>
  );
}
