import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { Truck, Users, MapPin, ClipboardList, Clock, FileText } from 'lucide-react';
import { AdsLanding, type AdsLandingContent } from '@/components/AdsLanding';

const content: AdsLandingContent = {
  title: "Åkerisystem för fordon och förare | Aurora Transport",
  description: `Samla åkeriets fordon, körorder och fakturaunderlag. ${SUBSCRIPTION_PRICE}`,
  path: "/ads/akeri",
  breadcrumb: "Åkerisystem",
  eyebrow: "För åkerier och transportföretag",
  headline: ["Ditt åkeri,", "på ett ställe."],
  lead: "Samla fordon, förare och uppdrag. Från dagens planering till underlaget för fakturan.",
  featuresTitle: "Byggt för arbetsdagen på åkeriet.",
  preview: "dispatch",
  chapterTitle: "Få grepp om dagen. Direkt.",
  chapterBody: "Se vad som är planerat, fördela uppdragen och följ status från kontoret. Förarna hittar körorder, adresser och instruktioner i mobilen.",
  detailPath: "/akeri-system",
  detailLabel: "Läs mer om åkerisystemet",
  features: [
    { icon: Truck, title: "Fordonsregister", description: "Samla registreringsnummer, fordonsuppgifter och servicehistorik." },
    { icon: Users, title: "Förare och bemanning", description: "Hantera förare, fordonskoppling och frånvaro." },
    { icon: MapPin, title: "Gemensam karta", description: "Se positioner när förarna har aktiverat platsdelning." },
    { icon: ClipboardList, title: "Planering och körorder", description: "Skapa uppdrag och tilldela förare med rätt information." },
    { icon: Clock, title: "Tidrapportering", description: "Registrera start och stopp och granska arbetstiden på uppdraget." },
    { icon: FileText, title: "Fakturaunderlag", description: "Samla utförda körningar, priser och tillägg inför fakturering." },
  ],
};

export default function AdsAkeriPage() {
  return <AdsLanding content={content} />;
}
