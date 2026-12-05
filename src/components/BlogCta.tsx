import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface BlogCtaProps {
  text: string;
  to?: string;
}

export function BlogCta({ text, to = '/kontakt' }: BlogCtaProps) {
  return (
    <div className="journal-article-cta">
      <Link to={to} className="marketing-button">{text} <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  );
}
