import { lazy, Suspense, useEffect, type ComponentType, type ReactNode } from "react";
import { ThemeProvider } from "./components/theme-provider";
import { Toaster as SonnerToaster } from "sonner";
import { 
  Navigate,
  useLocation,
  useNavigate,
  useNavigationType,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import {
  ensureTrailingSlash,
  getLocaleFromPathname,
  getLocalizedPath,
  isSupportedLocale,
  SUPPORTED_LOCALES,
} from "@/lib/localizedRoutes";

// Lazy load pages to reduce initial bundle size
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GdbLearning = lazy(() => import("./pages/GdbLearning"));
const ValgrindLearning = lazy(() => import("./pages/ValgrindLearning"));
const GitoryxLearning = lazy(loadGitoryx);
const GitPracticeGame = lazy(() => import("./pages/GitPracticeGame"));
const GitBranchPractice = lazy(() => import("./pages/GitBranchPractice"));
const GitMergeConflicts = lazy(() => import("./pages/GitMergeConflicts"));
const GitRemoteWorkflow = lazy(() => import("./pages/GitRemoteWorkflow"));
const GitResetGuide = lazy(() => import("./pages/GitResetGuide"));
const ValgrindMemoryLeaks = lazy(() => import("./pages/ValgrindMemoryLeaks"));
const AdminStats = lazy(() => import("./pages/AdminStats"));
const Landing = lazy(loadHome);

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-pulse text-muted-foreground">Loading...</div>
  </div>
);

function loadHome() {
  return import("./pages/Landing");
}

function loadGitoryx() {
  return import("./pages/GitoryxLearning");
}

type PrerenderedPath = "/" | "/gitoryx";

export function getPrerenderedPath(pathname: string): PrerenderedPath | undefined {
  const locale = getLocaleFromPathname(pathname);
  const withSlash = ensureTrailingSlash(pathname);
  if (withSlash === getLocalizedPath("/", locale)) return "/";
  if (withSlash === getLocalizedPath("/gitoryx", locale)) return "/gitoryx";
  return undefined;
}

export async function loadPrerenderedPage(pathname: string) {
  const path = getPrerenderedPath(pathname);
  if (!path) return;
  const { default: component } = await (path === "/" ? loadHome() : loadGitoryx());
  return { path, component };
}

const RouteAwarePageLoader = () => {
  const location = useLocation();
  const { t } = useTranslation();

  if (getPrerenderedPath(location.pathname) === "/") {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-[#faf9f7] dark:bg-muted/20 border-b border-border/60">
          <div className="container max-w-full px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
              <div className="min-h-[220px] sm:min-h-[280px]">
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4">
                  {t("general.title")}
                </h1>
                <p className="text-sm text-muted-foreground max-w-lg">
                  {t("general.subtitle")}
                </p>
              </div>
              <div className="hidden md:block aspect-[900/630] w-full rounded-xl bg-[#0f172a]/80" aria-hidden />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <PageLoader />;
};

const LocaleSync = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { i18n } = useTranslation();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const legacyLocale = searchParams.get("lng");

    if (isSupportedLocale(legacyLocale)) {
      searchParams.delete("lng");
      const nextPathname = getLocalizedPath(location.pathname, legacyLocale);
      const nextSearch = searchParams.toString();
      const nextUrl = `${nextPathname}${nextSearch ? `?${nextSearch}` : ""}${location.hash}`;
      const currentUrl = `${location.pathname}${location.search}${location.hash}`;

      if (nextUrl !== currentUrl) {
        navigate(nextUrl, { replace: true });
        return;
      }
    }

    const locale = getLocaleFromPathname(location.pathname);

    if (i18n.resolvedLanguage !== locale) {
      void i18n.changeLanguage(locale);
    }
  }, [i18n, location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (location.hash || navigationType === "POP") {
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.hash, location.pathname, location.search, navigationType]);

  return <>{children}</>;
};

const renderPage = (PageComponent: ComponentType) => (
  <LocaleSync>
    <AnalyticsTracker />
    <Suspense fallback={<RouteAwarePageLoader />}>
      <PageComponent />
    </Suspense>
  </LocaleSync>
);

const localizedPageDefinitions = [
  { path: "/", component: Landing },
  { path: "/playground", component: Index },
  { path: "/gdb", component: GdbLearning },
  { path: "/valgrind", component: ValgrindLearning },
  { path: "/gitoryx", component: GitoryxLearning },
  { path: "/git-practice-game", component: GitPracticeGame },
  { path: "/git-branch-practice", component: GitBranchPractice },
  { path: "/git-merge-conflicts", component: GitMergeConflicts },
  { path: "/git-remote-workflow", component: GitRemoteWorkflow },
  { path: "/git-reset-guide", component: GitResetGuide },
  { path: "/valgrind-memory-leaks", component: ValgrindMemoryLeaks },
];

export const createRoutes = (initialPage?: { path: PrerenderedPath; component: ComponentType }) => [
  ...localizedPageDefinitions.flatMap(({ path, component }) =>
    SUPPORTED_LOCALES.map((locale) => ({
      path: getLocalizedPath(path, locale),
      element: renderPage(initialPage?.path === path ? initialPage.component : component),
      errorElement: renderPage(NotFound),
    }))
  ),
  {
    path: "/admin/",
    element: (
      <Suspense fallback={<PageLoader />}>
        <AdminStats />
      </Suspense>
    ),
    errorElement: renderPage(NotFound),
  },
  { path: "/admin", element: <Navigate to="/admin/" replace /> },
  {
    path: "/admin/stats/",
    element: <Navigate to="/admin/" replace />,
    errorElement: renderPage(NotFound),
  },
  {
    path: "*",
    element: renderPage(NotFound),
  },
];

const App = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();

  return (
  <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
    <a
      href="#main-content"
      className="fixed left-4 top-4 z-[99999] inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md outline-none ring-offset-2 transition-transform duration-200 -translate-y-[150%] focus:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring"
    >
      {t("common.skipToMain", "Skip to main content")}
    </a>
    {children}
    <SonnerToaster position="bottom-right" />
  </ThemeProvider>
  );
};

export default App;
