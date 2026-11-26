import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App, { createRoutes, loadPrerenderedPage } from './App.tsx'
import { getLocaleFromPathname } from './lib/localizedRoutes'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import './index.css'
import i18n, { i18nReady } from './i18n'

import { HelmetProvider } from 'react-helmet-async';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import * as Sentry from '@sentry/react';
import { registerBrowserWebMCPTools } from './lib/webmcp.js';

const sentryDsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

void registerBrowserWebMCPTools().catch((error) => {
  // WebMCP is optional; an unavailable or disabled implementation must not
  // prevent the learning app from starting.
  console.warn("Unable to register Game4Git WebMCP tools", error);
});

async function mount(root: HTMLElement) {
  const { pathname } = window.location;
  const shouldHydrate = root.hasAttribute("data-prerendered");
  const [, initialPage] = await Promise.all([
    i18nReady.then(() => i18n.changeLanguage(getLocaleFromPathname(pathname))),
    shouldHydrate ? loadPrerenderedPage(pathname) : undefined,
  ]);
  const router = createBrowserRouter(createRoutes(initialPage));
  const app = (
    <ErrorBoundary>
      <HelmetProvider>
        <App><RouterProvider router={router} /></App>
      </HelmetProvider>
    </ErrorBoundary>
  );

  if (shouldHydrate && initialPage) {
    hydrateRoot(root, app, {
      onRecoverableError(error) {
        console.error("Unable to hydrate the prerendered page", error);
        if (sentryDsn) Sentry.captureException(error);
      },
    });
  } else {
    createRoot(root).render(app);
  }
}

void mount(rootElement).catch((error) => {
  console.error("Unable to start Game4Git", error);
  if (sentryDsn) Sentry.captureException(error);
});
