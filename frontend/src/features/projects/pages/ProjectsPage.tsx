// Projects page (nested under portfolios conceptually)

import { useQuery } from '@tanstack/react-query';
import { projectApi } from '../../../api/client';

export function ProjectsPage() {
  const { data: projects = [], isLoading } = useQuery<Array<{ id: string; name: string; description?: string | null }>>({
    queryKey: ['projects'],
    queryFn: () => projectApi.list(),
  });

  if (isLoading) return <div className="p-8">Loading projects...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Projects</h1>
      <div className="space-y-3">
        {projects.map((project) => (
          <div key={project.id} className="bg-white border p-4 rounded">
            <div className="font-medium">{project.name}</div>
            <div className="text-sm text-gray-500">{project.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
