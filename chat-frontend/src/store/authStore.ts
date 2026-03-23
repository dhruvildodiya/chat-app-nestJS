import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, setAuthToken } from "@/lib/api";
import { socket } from "@/lib/socket";

interface AuthState {
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,

      login: async (email, password) => {
        const res = await api.post("/auth/login", {
          email,
          password,
        });
        const token = res.data.access_token;
        localStorage.setItem("auth-token", token);
        setAuthToken(token);

        // Backend middleware checks this cookie on server-side route requests.
        if (typeof document !== "undefined") {
          document.cookie = `auth-token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
        }

        if (!socket.connected) {
          const socketWithOpts = socket.io as unknown as {
            opts?: { query?: Record<string, unknown> };
          };
          if (socketWithOpts.opts) socketWithOpts.opts.query = { token };
          socket.connect();
        }
        set({ token });
      },

      logout: () => {
        localStorage.removeItem("auth-token");
        socket.disconnect();

        if (typeof document !== "undefined") {
          document.cookie = "auth-token=; path=/; max-age=0; SameSite=Lax";
        }

        setAuthToken("");
        const socketWithOpts = socket.io as unknown as {
          opts?: { query?: Record<string, unknown> };
        };
        if (socketWithOpts.opts) socketWithOpts.opts.query = {};
        set({ token: null });
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({ token: state.token }),
    },
  ),
);
