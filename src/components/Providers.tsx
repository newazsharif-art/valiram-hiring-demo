"use client";
import { usePathname } from "next/navigation";
import { CssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { theme } from "@/theme/theme";
import { SessionProvider } from "./SessionProvider";
import { AppShell } from "./AppShell";

export function Providers({ initialUserId, children }: { initialUserId: string; children: React.ReactNode }) {
  // The access-code page sits outside the app shell: the shell polls the API, which needs the access cookie.
  const bare = usePathname() === "/login";
  return (
    <ThemeProvider theme={theme} defaultMode="dark">
      <CssBaseline enableColorScheme />
      {bare ? (
        children
      ) : (
        <SessionProvider initialUserId={initialUserId}>
          <AppShell>{children}</AppShell>
        </SessionProvider>
      )}
    </ThemeProvider>
  );
}
