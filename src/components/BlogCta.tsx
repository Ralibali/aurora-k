import { Link } from 'react-router-dom';

interface BlogCtaProps {
  text: string;
  to?: string;
}

export function BlogCta({ text, to = '/kontakt' }: BlogCtaProps) {
  return (
    <div className="journal-article-cta">
      <Link to={to} className="marketing-button">{text}</Link>
    </div>
  );
}
