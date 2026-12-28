import { Link } from 'react-router-dom';
import { ChevronRight, Container as ContainerIcon } from 'lucide-react';
import { containerPath, jobContainers, statusInfo } from './container';
import { useContainers } from './use-containers';

/** Links a container job to the containers it names, with the right step chosen. */
export function DriverJobContainers({ assignment }: { assignment: { id: string; service_type?: string | null; instructions?: string | null } }) {
  const jobs = jobContainers(assignment.service_type, assignment.instructions);
  const { data } = useContainers();
  const found = jobs.flatMap(job => {
    const container = data?.find(c => c.number.toLocaleLowerCase('sv') === job.number.toLocaleLowerCase('sv'));
    return container ? [{ ...job, container }] : [];
  });
  if (!found.length) return null;
  return (
    <section aria-label="Containrar i uppdraget" className="divide-y overflow-hidden rounded-2xl border bg-card">
      {found.map(({ container, action }) => (
        <Link key={container.id} to={`${containerPath('driver', container.id)}?uppdrag=${assignment.id}&steg=${action}`} className="flex min-h-16 items-center gap-3 p-4">
          <ContainerIcon aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1"><strong className="block break-words font-semibold">{action === 'delivered' ? 'Lämna' : 'Hämta'} {container.number}</strong><span className="block text-sm text-muted-foreground">{statusInfo[container.status].label}</span></span>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>
      ))}
    </section>
  );
}
