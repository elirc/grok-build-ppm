import { usePortfolios } from '../../../hooks/usePortfolios';

export function PortfoliosPage() {
  const { data: portfolios = [], isLoading } = usePortfolios();

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Portfolios</h1>
      <div className="grid gap-4">
        {portfolios.map((p: any) => (
          <div key={p.id} className="bg-white border p-4 rounded">
            <div className="font-medium">{p.name}</div>
            {p.description && <div className="text-sm text-gray-600">{p.description}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
