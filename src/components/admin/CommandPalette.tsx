import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Briefcase, Building, Users, FileText, CircleOff, ArrowUpRight } from 'lucide-react';
import { useDemoMode } from '@/hooks/useDemoMode';
import { adminNavigation, OPEN_ADMIN_COMMAND_EVENT } from '@/lib/admin-navigation';

const quickActions = [
  { label: 'Nytt uppdrag', href: '/admin/assignments/new', icon: Briefcase },
  { label: 'Lägg till kund', href: '/admin/customers/new', icon: Building },
  { label: 'Lägg till förare', href: '/admin/drivers', icon: Users },
  { label: 'Skapa faktura', href: '/admin/invoices/new', icon: FileText },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { enabled: demoOn, disable: disableDemo } = useDemoMode();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(value => !value);
      }
    };
    const openPalette = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_ADMIN_COMMAND_EVENT, openPalette);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_ADMIN_COMMAND_EVENT, openPalette);
    };
  }, []);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <DialogTitle className="sr-only">Sök funktioner</DialogTitle>
      <DialogDescription className="sr-only">Hitta en sida eller välj en snabbåtgärd. Använd piltangenterna och Enter för att välja.</DialogDescription>
      <CommandInput aria-label="Sök funktioner" placeholder="Vad vill du göra?" />
      <CommandList className="max-h-[min(60dvh,480px)]">
        <CommandEmpty>Ingen funktion matchar. Prova till exempel faktura, förare eller kalender.</CommandEmpty>
        <CommandGroup heading="Snabbåtgärder">
          {quickActions.map(action => (
            <CommandItem key={action.href} value={`åtgärd ${action.label}`} onSelect={() => go(action.href)} className="gap-3">
              <action.icon className="h-4 w-4 text-primary" />
              <span className="flex-1">{action.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
            </CommandItem>
          ))}
          {demoOn && (
            <CommandItem onSelect={() => { disableDemo(); setOpen(false); }} className="gap-3">
              <CircleOff className="h-4 w-4 text-muted-foreground" />
              <span>Ta bort exempeldata</span>
            </CommandItem>
          )}
        </CommandGroup>
        <CommandSeparator />
        {adminNavigation.map(section => (
          <CommandGroup key={section.label} heading={section.label}>
            {section.items.map(item => (
              <CommandItem key={item.url} value={`${section.label} ${item.title}`} onSelect={() => go(item.url)} className="gap-3">
                <item.icon className="h-4 w-4 text-muted-foreground" />
                <span>{item.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground" aria-hidden="true">
        <span>↑ ↓ Välj · Enter Öppna</span><span>Esc Stäng</span>
      </div>
    </CommandDialog>
  );
}
