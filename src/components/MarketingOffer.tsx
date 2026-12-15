import { Link } from 'react-router-dom';
import { priceGuide } from '@/content/buyer-comparisons';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';

export function MarketingOffer() {
  return (
    <p className="my-5 text-sm leading-6 text-muted-foreground">
      Prova gratis i {TRIAL_DAYS} dagar utan betalkort. Vid prenumeration betalar ni {SUBSCRIPTION_PRICE}{' '}
      <Link to={priceGuide} className="underline underline-offset-4">Se årskostnaden</Link>
    </p>
  );
}
