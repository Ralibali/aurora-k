import { useContext, useLayoutEffect } from 'react';
import { PublicPageHeadContext } from './public-page-head';

export function useJsonLd(id: string, data: unknown) {
  const head = useContext(PublicPageHeadContext);
  if (head) head.jsonLd[id] = data;
  const dataJson = JSON.stringify(data);
  useLayoutEffect(() => {
    let script = document.head.querySelector<HTMLScriptElement>(
      `script[type="application/ld+json"][data-jsonld-id="${id}"]`
    );

    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-jsonld-id', id);
      document.head.appendChild(script);
    }

    script.textContent = dataJson;

    return () => {
      script?.remove();
    };
  }, [id, dataJson]);
}
