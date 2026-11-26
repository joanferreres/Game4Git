import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom/server.js";
import { HelmetProvider } from "react-helmet-async";
import App, { createRoutes, loadPrerenderedPage } from "./App";
export { getPrerenderedPath } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import i18n, { i18nReady } from "./i18n";
import { SITE_URL } from "./config/site";
import { getLocaleFromPathname } from "./lib/localizedRoutes";

export function getDocumentPaths() {
  return createRoutes().flatMap((route) =>
    route.path.endsWith("/") && route.path !== "/admin/stats/" ? [route.path] : []
  );
}

export async function render(pathname: string) {
  const page = await loadPrerenderedPage(pathname);
  if (!page) throw new Error(`No React prerender component for ${pathname}`);

  await i18nReady;
  await i18n.changeLanguage(getLocaleFromPathname(pathname));

  const handler = createStaticHandler(createRoutes(page));
  const context = await handler.query(new Request(`${SITE_URL}${pathname}`));
  if (context instanceof Response) throw new Error(`Unexpected HTTP ${context.status} for ${pathname}`);

  const router = createStaticRouter(handler.dataRoutes, context);
  const helmetContext: { helmet?: import("react-helmet-async").HelmetServerState } = {};
  const markup = renderToString(
    <ErrorBoundary>
      <HelmetProvider context={helmetContext}>
        <App><StaticRouterProvider router={router} context={context} hydrate={false} /></App>
      </HelmetProvider>
    </ErrorBoundary>
  );
  const helmet = helmetContext.helmet;
  if (!helmet) throw new Error(`Missing metadata for ${pathname}`);
  const head = [helmet.title, helmet.priority, helmet.meta, helmet.link, helmet.script].join("\n");
  return { markup, head };
}
