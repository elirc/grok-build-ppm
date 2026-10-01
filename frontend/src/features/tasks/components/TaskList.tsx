// =============================================================================
// TASK LIST COMPONENT
// =============================================================================
//
// This is a reusable presentational component.
//
// Design notes:
// - It receives data as props (doesn't fetch itself).
// - This makes it easy to test and reuse (e.g. in a dashboard or board view).
// - In real apps this would often be paired with a container or page that handles data fetching.
//
// Future enhancements (Phase 2+):
// - Drag and drop for status changes
// - Inline editing
// - Filtering UI
// =============================================================================

export interface Task {
  id: string;
  title: string;
  status: string;
  dueDate?: string | null;
}

interface TaskListProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
}

export function TaskList({ tasks, onTaskClick }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No tasks yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <div
          key={task.id}
          onClick={() => onTaskClick?.(task)}
          className="bg-white border rounded p-3 hover:shadow-sm cursor-pointer flex justify-between"
        >
          <span>{task.title}</span>
          <span className="text-xs text-gray-500 self-center">{task.status}</span>
        </div>
      ))}
    </div>
  );
}
