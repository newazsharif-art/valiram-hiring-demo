"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Alert, Box, Button, Card, CardContent, TextField, Typography } from "@mui/material";
import { api, ApiClientError } from "@/lib/api";

/** Only same-site paths, so ?next= can't send people to another site. */
function safeNext(v: string | null): string {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/";
}

function LoginForm() {
  const params = useSearchParams();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api.access.signIn(code);
      // Full navigation, so the server renders the app with the new cookie.
      window.location.assign(safeNext(params.get("next")));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <Card component="form" onSubmit={submit} sx={{ width: "100%", maxWidth: 400 }}>
      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2, p: 3 }}>
        <Box>
          <Typography component="h1" variant="h5" sx={{ fontWeight: 500 }}>
            Valiram Hiring
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Enter the demo access code to continue.
          </Typography>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Access code"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={!!error}
        />
        <Button type="submit" variant="contained" size="large" disabled={busy || !code.trim()}>
          {busy ? "Checking…" : "Continue"}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2 }}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </Box>
  );
}
