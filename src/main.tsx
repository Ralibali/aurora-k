import './lib/initGa4';
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { registerSW } from "virtual:pwa-register";
import { installConsentAwareErrorReporting } from "./lib/errorReporting";
import App from "./App.tsx";
import { FormAnalyticsObserver } from "./components/FormAnalyticsObserver";
import { preloadPublicPage } from "./public-pages";
import { StandaloneDemoPage } from "./components/MobileConversionShell";
import { installPlausibleRouteGuard } from "./lib/analytics";
import "./index.css";
import "./home-design.css";

// Ensure Plausible does not track internal work views (admin / driver / platform / portal / onboarding / track).
// Must run before any route renders so the guard wraps the queued `window.analyticsEvent` from index.html.
installPlausibleRouteGuard();

installConsentAwareErrorReporting();

// PWA: Guard service worker registration against preview/iframe, prerender and Capacitor native contexts
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
})();

const hostname = window.location.hostname;

const isPreviewHost =
  hostname.includes("id-preview--") ||
  hostname.includes("lovableproject.com");

const isLocalHost =
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "0.0.0.0";

const isNative = Capacitor.isNativePlatform();
const isSecureWeb = window.location.protocol === "https:";
const shouldUseServiceWorker =
  import.meta.env.PROD &&
  isSecureWeb &&
  !isLocalHost &&
  !isPreviewHost &&
  !isInIframe &&
  !isNative;

if (shouldUseServiceWorker) {
  registerSW({ immediate: true });
} else if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((r) => r.unregister());
  });
}

function start() {
  const root = createRoot(document.getElementById("root")!);
  if (window.location.pathname.replace(/\/$/, "") === "/boka-demo") {
    root.render(<StandaloneDemoPage />);
  } else {
    root.render(
      <>
        <App />
        <FormAnalyticsObserver />
      </>,
    );
  }
}

// Keep the prerendered page on screen until its code is here. If the code fails to
// load, start anyway: the error page then tells the visitor what to do.
void preloadPublicPage(window.location.pathname).catch(() => undefined).then(start);
