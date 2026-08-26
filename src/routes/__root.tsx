import { TanStackDevtools } from "@tanstack/react-devtools"
import { QueryClientProvider } from "@tanstack/react-query"
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { NuqsAdapter } from "nuqs/adapters/tanstack-router"

import { DebugPanel } from "../components/debug-panel"
import { ExternalLinkGuard } from "../components/external-link-guard"
import { Toaster } from "../components/ui/sonner"
import { queryClient } from "../lib/query-client"
import { AppUpdateWatcher } from "../modules/shared"

import appCss from "../styles.css?url"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "TanStack Start Starter",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  notFoundComponent: () => (
    <main className="container mx-auto p-4 pt-16">
      <h1>404</h1>
      <p>The requested page could not be found.</p>
    </main>
  ),
  shellComponent: RootDocument,
  ssr: false,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <NuqsAdapter>
          <main data-ui-scroll-container>
            <QueryClientProvider client={queryClient}>
              <ExternalLinkGuard />
              <AppUpdateWatcher />
              {import.meta.env.DEV ? <DebugPanel /> : null}
              {children}
            </QueryClientProvider>
          </main>
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
          <Scripts />
          <Toaster />
        </NuqsAdapter>
      </body>
    </html>
  )
}
