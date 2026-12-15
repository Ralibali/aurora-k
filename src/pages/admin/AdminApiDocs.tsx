import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminApiDocs() {
  return (
    <AdminLayout title="API och integrationer">
      <div className="max-w-3xl space-y-4">
        <Card>
          <CardHeader><CardTitle>Anslut Fortnox</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ol className="list-decimal space-y-2 pl-5">
              <li>Öppna Anslutningar och kontrollera företagets organisationsnummer.</li>
              <li>När anslutningen är tillgänglig kan du godkänna åtkomst i Fortnox.</li>
              <li>Granska fakturan i Aurora Transport och exportera den som utkast. Bokför och skicka den i Fortnox.</li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <Button asChild><Link to="/admin/settings?section=integrations">Öppna anslutningar</Link></Button>
              <Button variant="outline" asChild><Link to="/admin/invoices">Visa fakturor</Link></Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Andra system och API</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Behöver du koppla ett annat system till Aurora Transport? Beskriv vilket system det gäller, vilka uppgifter ni vill överföra och åt vilket håll. Vi hjälper er att kontrollera vilka anslutningar som finns.</p>
            <p className="text-muted-foreground">Skicka aldrig lösenord, inloggningsuppgifter eller privata nycklar.</p>
            <Button asChild variant="outline"><Link to="/kontakt">Fråga om en integration</Link></Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
