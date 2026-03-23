"use client";

import { useEffect } from "react";
import { setAuthToken } from "@/lib/api";
import { socket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    const savedToken = localStorage.getItem("auth-token");
    const tokenToUse = token ?? savedToken;

    if (!tokenToUse) return;

    // Keep cookie in sync so Next.js middleware can correctly protect routes.
    // biome-ignore lint/suspicious/noDocumentCookie: cookie required for Next middleware auth gating
    document.cookie = `auth-token=${tokenToUse}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    setAuthToken(tokenToUse);

    if (!socket.connected) {
      const socketWithOpts = socket.io as unknown as {
        opts?: { query?: Record<string, unknown> };
      };
      if (socketWithOpts.opts)
        socketWithOpts.opts.query = { token: tokenToUse };
      socket.connect();
    }

    if (!token && savedToken) {
      useAuthStore.setState({ token: savedToken });
    }
  }, [token]);

  return <>{children}</>;
}
