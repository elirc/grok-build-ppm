// =============================================================================
// TASKS PAGE
// =============================================================================
//
// This is an example feature page using modern React patterns.
//
// Key concepts demonstrated (important for mid-level React):
// - Data fetching is handled by TanStack Query (not useEffect + useState)
// - We separate concerns: data fetching lives in the api/ layer
// - The component focuses on rendering and user interaction
// - In later phases we will add: filtering, pagination, optimistic updates,
//   drag & drop for status changes, and proper loading skeletons.
//
// How this interacts with the rest of the system:
// - Calls taskApi from ../../api/client.ts
// - Will eventually receive the current user's permissions from auth context
// - Will use React Router for navigation to task detail
// =============================================================================

import { useQuery } from '@tanstack/react-query';
import { taskApi, Task } from '../../../api/client';

export function TasksPage() {
  const { data: tasks = [], isLoading, error } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: taskApi.list,
  });

  if (isLoading) {
    return <div className="p-8">Loading tasks...</div>;
  }

  if (error) {
    return <div className="p-8 text-red-600">Failed to load tasks</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <button 
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          // TODO: Open create modal in Phase 1 completion
        >
          New Task
        </button>
      </div>

      <div className="bg-white rounded-lg border">
        {tasks.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No tasks yet. Create your first task to get started.
          </div>
        ) : (
          <div className="divide-y">
            {tasks.map((task) => (
              <div key={task.id} className="p-4 hover:bg-gray-50 cursor-pointer">
                <div className="font-medium">{task.title}</div>
                {task.description && (
                  <div className="text-sm text-gray-600 mt-1">{task.description}</div>
                )}
                <div className="text-xs text-gray-500 mt-2">
                  Status: {task.status} • Due: {task.dueDate || 'No due date'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 text-xs text-gray-500">
        Note: This is a skeleton page. See PHASE_PLANS.md for what will be added in later phases.
      </div>
    </div>
  );
}
