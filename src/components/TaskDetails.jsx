import { useState } from "react";
import { TASK_STATUSES } from "../services/taskStorage";

function displayDate(value) {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function displayTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

export function TaskDetails({
  task,
  canManage,
  onClose,
  onStatusChange,
  onSubmitQuery,
  onReply,
}) {
  const [question, setQuestion] = useState("");
  const [replies, setReplies] = useState({});
  const [error, setError] = useState("");

  function submitQuery(event) {
    event.preventDefault();
    setError("");
    try {
      if (onSubmitQuery(task.id, question) === false) return;
      setQuestion("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit query.");
    }
  }

  function submitReply(event, queryId) {
    event.preventDefault();
    setError("");
    try {
      if (onReply(task.id, queryId, replies[queryId] || "") === false) return;
      setReplies((previous) => ({ ...previous, [queryId]: "" }));
    } catch (replyError) {
      setError(replyError instanceof Error ? replyError.message : "Could not send reply.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Task details">
      <section className="modal task-details-modal">
        <div className="modal-header">
          <div><p className="eyebrow">{task.employeeName} · {task.employeeId}</p><h2>{task.title}</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close task details">Close</button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="task-detail-meta">
          <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
          <span className={`status-pill task-status-${task.status.toLowerCase().replaceAll(" ", "-")}`}>{task.status}</span>
          <span>Due {displayDate(task.dueDate)}</span>
          <span>Started {displayDate(task.startDate)}</span>
        </div>
        <section className="task-description">
          <h3>Description</h3>
          <p>{task.description}</p>
          <h3>Additional instructions</h3>
          <p>{task.instructions || "No additional instructions."}</p>
        </section>
        {!canManage && (
          <label className="field task-status-control">
            Update task status
            <select value={task.status} onChange={(event) => {
              setError("");
              try {
                onStatusChange(task.id, event.target.value);
              } catch (statusError) {
                setError(statusError instanceof Error ? statusError.message : "Could not update task.");
              }
            }}>
              {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        )}

        <section className="task-discussion">
          <div className="panel-heading">
            <h3>Task queries &amp; discussion</h3>
            <span>{task.discussions.length} queries</span>
          </div>
          {task.discussions.length ? task.discussions.map((query) => (
            <article className="discussion-thread" key={query.id}>
              <div className="discussion-message">
                <strong>{query.employee?.name || task.employeeName || "Employee"} <small>· {displayTimestamp(query.createdAt)}</small></strong>
                <p>{query.question}</p>
              </div>
              {query.replies.map((reply) => (
                <div className="discussion-message admin-reply" key={reply.id}>
                  <strong>{reply.author?.name || "Admin"} <small>· {displayTimestamp(reply.createdAt)}</small></strong>
                  <p>{reply.body}</p>
                </div>
              ))}
              <span className={`status-pill ${query.replies.length ? "status-approved" : "status-pending"}`}>
                {query.replies.length ? "Answered" : "Awaiting response"}
              </span>
              {canManage && (
                <form className="discussion-reply-form" onSubmit={(event) => submitReply(event, query.id)}>
                  <label className="field">
                    Reply
                    <textarea required rows="2" maxLength="2000" value={replies[query.id] || ""} onChange={(event) => setReplies((previous) => ({
                      ...previous,
                      [query.id]: event.target.value,
                    }))} />
                  </label>
                  <button className="secondary-button" type="submit">Send reply</button>
                </form>
              )}
            </article>
          )) : <div className="empty-state">No queries have been submitted for this task.</div>}
          {!canManage && (
            <form className="discussion-query-form" onSubmit={submitQuery}>
              <label className="field">
                Ask a question or describe a problem
                <textarea required rows="3" maxLength="2000" value={question} onChange={(event) => setQuestion(event.target.value)} />
              </label>
              <button className="primary-button" type="submit">Submit query</button>
            </form>
          )}
        </section>

        <section className="task-history">
          <h3>Status history</h3>
          {(task.history || []).length ? (
            <ul>
              {task.history.map((entry, index) => (
                <li key={`${entry.createdAt}-${index}`}>
                  <strong>{entry.status}</strong> · {entry.actorName} · {displayTimestamp(entry.createdAt)}
                </li>
              ))}
            </ul>
          ) : <p className="muted">No status changes recorded.</p>}
        </section>
      </section>
    </div>
  );
}
