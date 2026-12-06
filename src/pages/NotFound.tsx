import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { MarketingFooter, MarketingHeader } from "@/components/MarketingChrome";
import { usePageMeta } from "@/lib/use-page-meta";

const NotFound = () => {
  const location = useLocation();

  usePageMeta({
    title: "Sidan hittades inte | Aurora Transport",
    description:
      "Sidan du sökte finns inte längre eller har flyttats. Gå till startsidan eller utforska våra tjänster för åkerier och transportföretag.",
    canonical: `https://auroratransport.se${location.pathname}`,
    noindex: true,
  });

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main id="main-content" className="marketing-container marketing-not-found">
        <p className="marketing-eyebrow">404 · Sidan saknas</p>
        <h1>Sidan hittades inte.</h1>
        <p>Adressen kan ha ändrats. Börja på startsidan eller utforska funktionerna i Aurora Transport.</p>
        <div><Link to="/" className="marketing-button">Gå till startsidan <ArrowRight size={16} aria-hidden="true" /></Link><Link to="/tjanster" className="marketing-button marketing-button-outline">Utforska funktionerna</Link></div>
      </main>
      <MarketingFooter />
    </div>
  );
};

export default NotFound;
