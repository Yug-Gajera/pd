"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import {
  addTask,
  deleteTask,
  renameTask,
  setImportant,
  toggleTask,
} from "@/lib/actions/tasks";

export type TaskItem = {
  id: string;
  title: string;
  important: boolean;
  done: boolean;
};

type OptimisticAction =
  | { kind: "add"; task: TaskItem }
  | { kind: "toggle"; id: string; done: boolean }
  | { kind: "important"; id: string; important: boolean }
  | { kind: "rename"; id: string; title: string }
  | { kind: "delete"; id: string };

function applyAction(tasks: TaskItem[], action: OptimisticAction): TaskItem[] {
  switch (action.kind) {
    case "add":
      return [...tasks, action.task];
    case "toggle":
      return tasks.map((t) =>
        t.id === action.id ? { ...t, done: action.done } : t,
      );
    case "important":
      return tasks.map((t) =>
        t.id === action.id ? { ...t, important: action.important } : t,
      );
    case "rename":
      return tasks.map((t) =>
        t.id === action.id ? { ...t, title: action.title } : t,
      );
    case "delete":
      return tasks.filter((t) => t.id !== action.id);
  }
}

function sortTasks(tasks: TaskItem[]): TaskItem[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.important !== b.important) return a.important ? -1 : 1;
    return 0; // stable: keeps creation order within groups
  });
}

export function TaskList({ initial }: { initial: TaskItem[] }) {
  const [tasks, dispatch] = useOptimistic(initial, applyAction);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function quickAdd(raw: string) {
    // Prefix "!" marks the task important: "!call dentist"
    const important = raw.trimStart().startsWith("!");
    const title = raw.trimStart().replace(/^!\s*/, "").trim();
    if (!title) return;
    startTransition(async () => {
      dispatch({
        kind: "add",
        task: { id: `tmp-${Date.now()}`, title, important, done: false },
      });
      await addTask(title, important);
    });
  }

  return (
    <section aria-label="Today's tasks" className="flex flex-col gap-3">
      <form
        action={() => {
          const value = inputRef.current?.value ?? "";
          if (inputRef.current) inputRef.current.value = "";
          quickAdd(value);
          inputRef.current?.focus();
        }}
      >
        <input
          ref={inputRef}
          type="text"
          name="title"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Add a task — start with ! to pin it"
          className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-[15px] placeholder:text-faint focus:border-border-strong"
        />
      </form>

      {tasks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-faint">
          Nothing yet. Type above and hit enter.
        </p>
      ) : (
        <ul className="flex flex-col">
          {sortTasks(tasks).map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={(done) =>
                startTransition(async () => {
                  dispatch({ kind: "toggle", id: task.id, done });
                  await toggleTask(task.id, done);
                })
              }
              onImportant={(important) =>
                startTransition(async () => {
                  dispatch({ kind: "important", id: task.id, important });
                  await setImportant(task.id, important);
                })
              }
              onRename={(title) =>
                startTransition(async () => {
                  dispatch({ kind: "rename", id: task.id, title });
                  await renameTask(task.id, title);
                })
              }
              onDelete={() =>
                startTransition(async () => {
                  dispatch({ kind: "delete", id: task.id });
                  await deleteTask(task.id);
                })
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function TaskRow({
  task,
  onToggle,
  onImportant,
  onRename,
  onDelete,
}: {
  task: TaskItem;
  onToggle: (done: boolean) => void;
  onImportant: (important: boolean) => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const pending = task.id.startsWith("tmp-");

  function commitRename(value: string) {
    setEditing(false);
    const title = value.trim();
    if (title && title !== task.title) onRename(title);
  }

  return (
    <li
      className={`group flex min-h-12 items-center gap-3 border-b border-border/60 px-1 py-2 ${
        pending ? "opacity-60" : ""
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
        onClick={() => onToggle(!task.done)}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
          task.done
            ? "border-good bg-good-soft text-good"
            : "border-border-strong text-transparent hover:border-muted"
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </button>

      {editing ? (
        <input
          autoFocus
          defaultValue={task.title}
          onBlur={(e) => commitRename(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename(e.currentTarget.value);
            if (e.key === "Escape") setEditing(false);
          }}
          className="min-w-0 flex-1 rounded border border-border-strong bg-raised px-2 py-1 text-[15px]"
        />
      ) : (
        <button
          type="button"
          onClick={() => !task.done && setEditing(true)}
          className={`min-w-0 flex-1 truncate text-left text-[15px] ${
            task.done ? "text-faint line-through" : ""
          }`}
        >
          {task.important && !task.done && (
            <span className="mr-1.5 text-amber" aria-hidden="true">
              ●
            </span>
          )}
          {task.title}
        </button>
      )}

      <button
        type="button"
        aria-label={task.important ? "Unpin task" : "Pin as important"}
        aria-pressed={task.important}
        onClick={() => onImportant(!task.important)}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-lg leading-none transition-colors ${
          task.important
            ? "text-amber"
            : "text-faint opacity-100 hover:bg-surface hover:text-muted sm:opacity-0 sm:group-hover:opacity-100"
        }`}
      >
        {task.important ? "●" : "○"}
      </button>

      <button
        type="button"
        aria-label={`Delete "${task.title}"`}
        onClick={onDelete}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-faint opacity-100 transition-colors hover:bg-danger-soft hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );
}
