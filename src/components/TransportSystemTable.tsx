import { Link } from 'react-router-dom';
import type { TransportSystem } from '@/content/buyer-comparisons';

const columns = [
  ['price', 'Pris'], ['audience', 'Målgrupp'], ['app', 'Chaufförsapp'], ['invoicing', 'Fakturering'],
] as const;

export function TransportSystemTable({ systems }: { systems: TransportSystem[] }) {
  return (
    <div className="not-prose my-6 overflow-x-auto rounded-xl border bg-background focus-visible:outline-primary" tabIndex={0} role="region" aria-label="Jämförelsetabell för transportledningssystem">
      <table className="w-full border-collapse text-left text-sm leading-6">
        <caption className="sr-only">Pris, målgrupp, chaufförsapp och fakturering per system</caption>
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="p-4">System</th>
            {columns.map(([key, label]) => <th key={key} scope="col" className="min-w-52 p-4 lg:min-w-36">{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {systems.map(system => (
            <tr key={system.name} className="border-t align-top">
              <th scope="row" className="p-4">{system.name}</th>
              {columns.map(([key]) => (
                <td key={key} className="p-4">
                  {system[key]}
                  {key === 'invoicing' && system.invoicingGuide && (
                    <Link to={system.invoicingGuide.href} className="mt-2 block underline underline-offset-2">
                      {system.invoicingGuide.label}
                    </Link>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
