// =============================================================================
// APP.TSX
// =============================================================================
//
// This is the root component.
//
// Key architectural notes:
// - We wrap everything with QueryClientProvider so TanStack Query is available
//   throughout the app. This is the recommended pattern for server state.
// - We use React Router for client-side routing.
// - The actual UI is organized by features (see src/features/).
//
// In a larger mid-level app you would typically also see:
// - Auth context or provider
// - Layout components
// - Error boundaries
// - Toast/notification system
// =============================================================================

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { PortfoliosPage } from './features/portfolios/pages/PortfoliosPage';
import { ProjectsPage } from './features/projects/pages/ProjectsPage';
import { TasksPage } from './features/tasks/pages/TasksPage';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="font-semibold text-xl">grokbuildppm</div>
            <div className="flex gap-4 text-sm">
              <a href="/" className="hover:text-blue-600">Portfolios</a>
              <a href="/projects" className="hover:text-blue-600">Projects</a>
              <a href="/tasks" className="hover:text-blue-600">Tasks</a>
            </div>
          </div>
        </nav>

        <main className="max-w-6xl mx-auto p-6">
          <Routes>
            <Route path="/" element={<PortfoliosPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
