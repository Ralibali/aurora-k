import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { preloadPublicPage, publicPages } from './public-pages';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
afterEach(cleanup);

describe('public pages', () => {
  it('renders a preloaded page at once, without a loader or a Suspense boundary', async () => {
    await preloadPublicPage('/fraktsedel-mall/');
    const { Component } = publicPages.find(page => page.path === '/fraktsedel-mall')!;
    render(<MemoryRouter><Component /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Fraktsedel');
  });

  it('leaves workspace addresses alone', async () => {
    await expect(preloadPublicPage('/admin/assignments')).resolves.toBeUndefined();
  });

  it('knows every page that the build writes to HTML', () => {
    const script = readFileSync('scripts/generate-static-pages.mjs', 'utf8').split('const STATIC_PAGES = [')[1].split('];')[0];
    const routes = [...script.matchAll(/route: "([^"]+)"/g)].map(match => match[1]);
    const known = new Set([...publicPages.map(page => page.path), '/', '/en', '/boka-demo']);
    expect(routes.filter(route => !known.has(route))).toEqual([]);
  });
});
