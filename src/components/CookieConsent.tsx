import { setAnalyticsConsent } from '@/lib/ga4Runtime';
import { parseStatisticsConsent, storeStatisticsConsent } from '@/lib/statisticsConsent';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

const COOKIE_CONSENT_KEY = 'aurora_ga4_consent_v1';

type ConsentStatus = 'accepted' | 'rejected' | null;

function getConsent(): ConsentStatus {
  try {
    const choice = parseStatisticsConsent(localStorage.getItem(COOKIE_CONSENT_KEY));
    return choice ? (choice.analytics ? 'accepted' : 'rejected') : null;
  } catch {
    return null;
  }
}

function updateGoogleAnalyticsConsent(status: Exclude<ConsentStatus, null>) {
  setAnalyticsConsent(status === 'accepted');
  window.dispatchEvent(new CustomEvent('privacy:analytics-consent', { detail: status === 'accepted' }));
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const english = typeof window !== 'undefined' && window.location.pathname.startsWith('/en');

  useEffect(() => {
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith('at_analytics_v1:')) localStorage.removeItem(key);
    } catch { /* Unavailable browser storage. */ }
    const existingConsent = getConsent();
    if (existingConsent) updateGoogleAnalyticsConsent(existingConsent);

    // Small delay so it doesn't flash on page load
    const timer = setTimeout(() => {
      if (!existingConsent) setVisible(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleAccept = () => {
    storeStatisticsConsent(COOKIE_CONSENT_KEY, true);
    updateGoogleAnalyticsConsent('accepted');
    setVisible(false);
  };

  const handleReject = () => {
    storeStatisticsConsent(COOKIE_CONSENT_KEY, false);
    updateGoogleAnalyticsConsent('rejected');
    setVisible(false);
  };

  if (!visible) return <button type="button" onClick={() => setVisible(true)} className="cookie-preferences">{english ? 'Cookie settings' : 'Cookieinställningar'}</button>;

  return (
    <section className="cookie-consent" aria-label={english ? 'Cookie preferences' : 'Cookieinställningar'}>
      <div className="cookie-panel">
        <div className="cookie-panel-heading"><h2>{english ? 'Your cookie choices' : 'Dina val för cookies'}</h2><button type="button" onClick={handleReject} aria-label={english ? 'Close and use essential cookies only' : 'Stäng och använd endast nödvändiga cookies'}><X size={18} aria-hidden="true" /></button></div>
        <div id="cookie-notice-description" className="cookie-text">
          <p>{english ? 'We use essential cookies for sign-in.' : 'Vi använder nödvändiga cookies för inloggning.'}</p>
          <p>{english ? 'With your permission, we use Google Analytics 4 for visitor statistics and Sentry for technical error reports.' : 'Med ditt samtycke använder vi Google Analytics 4 för besöksstatistik och Sentry för teknisk feldiagnostik.'} <a href="/privacy">{english ? 'Privacy policy (Swedish)' : 'Läs integritetspolicyn'}</a></p>
        </div>
        <div className="cookie-actions" aria-describedby="cookie-notice-description">
          <Button size="sm" variant="outline" onClick={handleReject}>{english ? 'Essential only' : 'Endast nödvändiga'}</Button>
          <Button size="sm" variant="outline" onClick={handleAccept}>{english ? 'Accept statistics' : 'Acceptera statistik'}</Button>
        </div>
      </div>
    </section>
  );
}
