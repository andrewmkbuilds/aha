import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import BundleRecovery from "@/components/app/BundleRecovery";
import { AuthProvider } from "@/lib/AuthContext";
import { ThemeProvider } from "@/lib/theme";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";

const TITLE = "AHA — Don't just learn it. Understand it.";
const DESCRIPTION =
  "AHA is a learning intelligence system for high school students. It diagnoses the reasoning behind a wrong answer, rebuilds the concept, and verifies that the understanding actually transferred.";
const SOCIAL_IMAGE =
  "https://media.base44.com/images/public/6b22e5257acd782bbaab6d18/1c940661f876b7073a81a4907f03be60_generated_image.png";

// The AHA mark, inlined so the tab icon paints before any network request.
const MARK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%238B5CF6'/%3E%3Cstop offset='1' stop-color='%236366F1'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='15' fill='url(%23g)'/%3E%3Ccircle cx='32' cy='32' r='7.5' fill='%23ffffff'/%3E%3C/svg%3E";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "application-name", content: "AHA" },
      { name: "apple-mobile-web-app-title", content: "AHA" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "author", content: "AHA" },
      { name: "theme-color", content: "#09090F" },
      {
        name: "keywords",
        content:
          "AHA, learning intelligence, adaptive learning, misconception diagnosis, mastery, study app, high school",
      },
      { property: "og:site_name", content: "AHA" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SOCIAL_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "675" },
      { property: "og:image:alt", content: "AHA, learning intelligence for high school" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: SOCIAL_IMAGE },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: MARK },
      { rel: "mask-icon", href: MARK, color: "#8B5CF6" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@300..800&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BundleRecovery />
        <Outlet />
        <Toaster />
      </ThemeProvider>
    </AuthProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}