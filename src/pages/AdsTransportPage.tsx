import { ClipboardList, MapPin, Globe, FileText, BarChart3, CalendarDays } from 'lucide-react';
import { AdsLanding, type AdsLandingContent } from '@/components/AdsLanding';

const content: AdsLandingContent = {
  title: "Transportledningssystem — Planera, spåra & fakturera | Aurora Transport",
  description: "Komplett transportledningssystem med uppdragsplanering, GPS-spårning, kundportal och fakturering. Allt i ett. 449 kr/mån.",
  schemaDescription: "Transportledningssystem med uppdragsplanering, GPS-spårning, kundportal och fakturering.",
  path: "/ads/transport",
  breadcrumb: "Transportledningssystem",
  eyebrow: "Transportledning för små åkerier",
  headline: ["Planera. Kör.", "Följ upp."],
  lead: "Ett sammanhängande flöde för kontoret, förarna och kunderna. Från förfrågan till fakturaunderlag.",
  featuresTitle: "Hela transportdagen i samma system.",
  preview: "booking",
  chapterTitle: "Från kundens förfrågan till ert nästa uppdrag.",
  chapterBody: "Kunden lämnar kontaktuppgifter, adresser och önskemål i bokningsformuläret eller kundportalen. Kontoret granskar förfrågan och planerar nästa steg.",
  detailPath: "/transportledningssystem",
  detailLabel: "Se transportledningssystemet",
  features: [
    { icon: ClipboardList, title: "Uppdragsplanering", description: "Skapa, prioritera och tilldela uppdrag till verksamhetens förare." },
    { icon: MapPin, title: "Gemensam karta", description: "Följ positioner som förarna delar under arbetet." },
    { icon: Globe, title: "Kundportal", description: "Samla bokningsförfrågningar, transporter, underlag och chatt." },
    { icon: FileText, title: "Fakturaunderlag", description: "Granska tider, priser och tillägg för utförda uppdrag." },
    { icon: BarChart3, title: "Rapporter", description: "Följ upp den information som registrerats i verksamheten." },
    { icon: CalendarDays, title: "Kalender och bemanning", description: "Planera dagen med uppdrag, förare och frånvaro i samma arbetsyta." },
  ],
};

export default function AdsTransportPage() {
  return <AdsLanding content={content} />;
}
