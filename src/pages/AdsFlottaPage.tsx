import { Truck, MapPin, Users, Wrench, Clock, BarChart3 } from 'lucide-react';
import { AdsLanding, type AdsLandingContent } from '@/components/AdsLanding';

const content: AdsLandingContent = {
  title: "Fordonshantering & Flottaöversikt — GPS & service | Aurora Transport",
  description: "Hantera din fordonsflotta digitalt. GPS-spårning, serviceplanering, förarschema och kostnadsanalys. 449 kr/mån.",
  schemaDescription: "Fordonshantering med GPS-spårning, serviceplanering och kostnadsanalys.",
  path: "/ads/flotta",
  breadcrumb: "Fordonshantering",
  eyebrow: "För transportföretag med egen fordonsflotta",
  headline: ["Fordon och förare.", "Samma överblick."],
  lead: "Samla fordonsuppgifter, förarkoppling och dagens körningar i samma transportledningssystem.",
  featuresTitle: "Ordning på fordonen. Nära till uppdragen.",
  preview: "dispatch",
  chapterTitle: "Fordon, förare och uppdrag hör ihop.",
  chapterBody: "Koppla rätt förare till rätt fordon och följ de planerade uppdragen. Kartan visar positioner som förarna delar, medan fordonsregistret håller ordning på uppgifterna.",
  detailPath: "/tjanster",
  detailLabel: "Utforska funktionerna",
  features: [
    { icon: Truck, title: "Fordonsregister", description: "Samla registreringsnummer, typ, modell och årsmodell." },
    { icon: MapPin, title: "Platsdelning", description: "Se förarpositioner på kartan när platsdelning är aktiverad." },
    { icon: Users, title: "Förarkoppling", description: "Koppla förare till fordon i verksamhetens planering." },
    { icon: Wrench, title: "Servicehistorik", description: "Håll fordonsuppgifter och registrerad service samlade." },
    { icon: Clock, title: "Tidrapportering", description: "Följ arbetstiden per uppdrag och förare." },
    { icon: BarChart3, title: "Uppföljning", description: "Använd registrerade uppgifter i verksamhetens rapporter." },
  ],
};

export default function AdsFlottaPage() {
  return <AdsLanding content={content} />;
}
