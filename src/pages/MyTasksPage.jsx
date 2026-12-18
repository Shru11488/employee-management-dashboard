import { useMemo, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";
import { TaskDetails } from "../components/TaskDetails";
import { TASK_STATUSES } from "../services/taskStorage";

function displayDate(value) {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function MyTasksPage({ tasks, metrics, onStatusChange, onSubmitQuery }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const filteredTasks = useMemo(() => tasks.filter((task) =>
    statusFilter === "All" || task.status === statusFilter,
  ), [tasks, statusFilter]);
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);

  return (
    <>
      <PageHeader
        eyebrow="My work"
        title="My tasks"
        description="Review assignments, update progress, and discuss task-specific questions."
      />
      <section className="stats-grid task-metrics-grid">
        <StatCard label="My total tasks" value={metrics.total} detail="Assigned tasks" />
        <StatCard label="Completed" value={metrics.Completed} detail={`${metrics.completionPercentage}% complete`} />
        <StatCard label="Pending" value={metrics["To Do"]} detail="To Do tasks" />
        <StatCard label="In progress" value={metrics["In Progress"]} detail="Currently active" />
        <StatCard label="Blocked" value={metrics.Blocked} detail="Needs attention" />
        <StatCard label="Overdue" value={metrics.overdue} detail="Past due, not completed" />
      </section>

      <section className="panel">
        <div className="panel-heading"><h2>Assigned tasks</h2><span>{filteredTasks.length} tasks</span></div>
        <div className="toolbar">
          <label className="field">
            Filter by status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="All">All statuses</option>
              {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>
        {filteredTasks.length ? (
          <div className="task-card-list">
            {filteredTasks.map((task) => {
              const unanswered = task.discussions.filter((query) => query.replies.length === 0).length;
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
                      <span>Due {displayDate(task.dueDate)}</span>
                      <span>{task.discussions.length} quer{task.discussions.length === 1 ? "y" : "ies"} · {unanswered} awaiting reply</span>
                    </div>
                  </div>
                  <button className="secondary-button" onClick={() => setSelectedTaskId(task.id)}>Open task</button>
                </article>
              );
            })}
          </div>
        ) : <div className="empty-state">No tasks assigned to you{statusFilter === "All" ? "." : ` with status ${statusFilter}.`}</div>}
      </section>

      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          canManage={false}
          onClose={() => setSelectedTaskId("")}
          onStatusChange={onStatusChange}
          onSubmitQuery={onSubmitQuery}
          onReply={() => false}
        />
      )}
    </>
  );
}
