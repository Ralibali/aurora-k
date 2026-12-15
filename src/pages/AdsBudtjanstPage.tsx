import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { ClipboardList, MapPin, Camera, PenTool, Clock, FileText } from 'lucide-react';
import { AdsLanding, type AdsLandingContent } from '@/components/AdsLanding';

const content: AdsLandingContent = {
  title: "Budtjänst med digital kvittens | Aurora Transport",
  description: `Hantera buduppdrag, signaturer och tidrapporter i mobilen. ${SUBSCRIPTION_PRICE}`,
  path: "/ads/budtjanst",
  breadcrumb: "Budtjänst-app",
  eyebrow: "För budtjänster och leveransföretag",
  headline: ["Från uppdrag", "till levererat."],
  lead: "Ge buden tydliga körorder i mobilen. Samla tider, leveransbevis och underlag för kontoret.",
  featuresTitle: "Håll ihop varje leverans.",
  preview: "route",
  chapterTitle: "Nästa stopp. Nästa steg. Helt tydligt.",
  chapterBody: "Buden har adresser och instruktioner nära till hands. Kontoret följer uppdragets status, och foto och signatur följer med i leveransunderlaget.",
  detailPath: "/budtjanst-app",
  detailLabel: "Se budtjänst-appen",
  features: [
    { icon: ClipboardList, title: "Körorder i mobilen", description: "Skapa en leverans och tilldela budet adresser och instruktioner." },
    { icon: MapPin, title: "Position och spårning", description: "Se delade förarpositioner och ge kunden en spårningslänk." },
    { icon: Camera, title: "Foto vid leverans", description: "Spara ett foto tillsammans med uppdragets leveransbevis." },
    { icon: PenTool, title: "Digital signatur", description: "Låt mottagaren signera leveransen på skärmen." },
    { icon: Clock, title: "Tid på rätt uppdrag", description: "Registrera start och stopp och samla tiden i tidrapporten." },
    { icon: FileText, title: "Fakturaunderlag", description: "Granska leveranser, kundreferenser och tillägg inför fakturering." },
  ],
};

export default function AdsBudtjanstPage() {
  return <AdsLanding content={content} />;
}
