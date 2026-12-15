import { Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const views = [
  { file: 'uppdrag', label: 'Uppdrag', alt: 'Föraren ser nästa körning med start klockan 12 och adresser för hämtning och leverans.' },
  { file: 'starta-korning', label: 'Körning', alt: 'Körordern visar kund, planerad tid och knappen Starta körning.' },
  { file: 'tidrapport', label: 'Tidrapport', alt: 'Tidrapporten visar en avslutad körning på två timmar och veckans summering.' },
];

export function DriverViewPreview() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Smartphone className="mr-1.5 h-4 w-4" aria-hidden="true" />Visa som förare
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm p-4">
        <DialogHeader>
          <DialogTitle>Förarvyn i mobilen</DialogTitle>
          <DialogDescription>Skärmbilder med exempeldata. Du är kvar som administratör och kan inte ändra några uppdrag här.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="uppdrag" className="min-w-0">
          <TabsList aria-label="Exempel från förarvyn" className="grid w-full grid-cols-3">
            {views.map(view => <TabsTrigger key={view.file} value={view.file} className="px-1 text-xs">{view.label}</TabsTrigger>)}
          </TabsList>
          {views.map(view => (
            <TabsContent key={view.file} value={view.file}>
              <img src={`/images/tidrapport/${view.file}.webp`} alt={view.alt} width="780" height="1520"
                className="mx-auto h-auto max-h-[64dvh] w-auto max-w-full rounded-xl border" />
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
