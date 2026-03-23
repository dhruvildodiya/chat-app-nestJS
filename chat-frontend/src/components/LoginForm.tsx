"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

type Mode = "login" | "register";

export default function LoginForm({
  mode = "register",
  redirectTo,
}: {
  mode?: Mode;
  redirectTo?: string;
}) {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submitLabel = mode === "login" ? "Login" : "Create account";

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
        router.push(redirectTo ?? "/chats");
        return;
      }

      await api.post("/auth/register", {
        name,
        email,
        password,
      });

      router.push(redirectTo ?? "/login");
    } catch (err) {
      console.error(err);
      setError(
        "Something went wrong. Please check your details and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md">
      {/* Decorative blurred blob behind the form */}
      <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-brand-400 to-purple-400 opacity-20 blur-lg transition duration-1000 group-hover:opacity-30"></div>

      <div className="glass relative flex w-full flex-col rounded-2xl p-8 sm:p-10">
        <div className="mb-8 text-center">
          <h1 className="bg-gradient-to-br from-slate-900 to-slate-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            {mode === "login" ? "Welcome back" : "Create an account"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {mode === "login"
              ? "Enter your details to sign in to your account"
              : "Sign up to start chatting right away"}
          </p>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          {mode === "register" ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700">Name</label>
              <input
                className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none backdrop-blur-sm transition-all placeholder:text-slate-400 hover:bg-white/80 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none backdrop-blur-sm transition-all placeholder:text-slate-400 hover:bg-white/80 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
              placeholder="name@example.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none backdrop-blur-sm transition-all placeholder:text-slate-400 hover:bg-white/80 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error ? (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-100">
              {error}
            </div>
          ) : null}

          <button
            className="group relative mt-4 inline-flex w-full items-center justify-center overflow-hidden rounded-xl bg-slate-900 px-8 py-3.5 font-medium text-white shadow-md transition-all duration-300 hover:bg-slate-800 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:opacity-70 disabled:hover:scale-100"
            type="submit"
            disabled={loading}
          >
            <span className="relative z-10 flex items-center gap-2">
              {loading ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </>
              ) : (
                submitLabel
              )}
            </span>
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-500">
          {mode === "login" ? (
            <p>
              Don't have an account?{" "}
              <a
                className="font-medium text-brand-600 transition-colors hover:text-brand-500 hover:underline"
                href="/register"
              >
                Create one now
              </a>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <a
                className="font-medium text-brand-600 transition-colors hover:text-brand-500 hover:underline"
                href="/login"
              >
                Sign in
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
