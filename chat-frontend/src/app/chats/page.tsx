"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { Conversation } from "@/types";
import { decodeJwtPayload } from "@/lib/jwt";

export default function ChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();

  const currentUserId = useMemo(() => {
    if (!token) return null;
    const payload = decodeJwtPayload<{ userId?: string }>(token);
    return payload?.userId ?? null;
  }, [token]);

  const [participantSearch, setParticipantSearch] = useState("");
  const [participantResults, setParticipantResults] = useState<
    Array<{ _id: string; name: string; avatar?: string }>
  >([]);
  const [selectedParticipants, setSelectedParticipants] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [nameInput, setNameInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [searchingUsers, setSearchingUsers] = useState(false);

  useEffect(() => {
    if (!token) return;

    const fetchConversations = async () => {
      try {
        const res = await api.get("/conversations");
        setConversations(res.data);
      } catch (err) {
        console.error("Fetch conversations error:", err);
      }
    };

    fetchConversations();
  }, [token]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const refreshConversations = async () => {
    const res = await api.get("/conversations");
    setConversations(res.data);
  };

  const handleCreateConversation = async (e: FormEvent) => {
    e.preventDefault();

    const participants = selectedParticipants.map((p) => p.id);
    if (participants.length === 0) return;

    setCreating(true);
    try {
      // Backend uses `name` to detect duplicates; if name isn't provided,
      // derive a stable one from participants' names.
      const selectedNames = selectedParticipants
        .map((p) => p.name.trim())
        .filter(Boolean);

      const derivedName =
        nameInput.trim() ||
        (selectedNames.length === 1
          ? selectedNames[0]
          : selectedNames.length > 1
            ? selectedNames.join(", ")
            : `conv_${participants.join("_")}`);

      await api.post("/conversations", {
        participants,
        name: derivedName,
      });

      setSelectedParticipants([]);
      setParticipantSearch("");
      setParticipantResults([]);
      setNameInput("");
      await refreshConversations();
    } catch (err) {
      console.error("Create conversation error:", err);
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    if (!token) return;

    const q = participantSearch.trim();
    if (q.length < 2) {
      setParticipantResults([]);
      return;
    }

    const handle = setTimeout(async () => {
      try {
        setSearchingUsers(true);
        const res = await api.get("/users/search", {
          params: { name: q, limit: 10 },
        });

        const users = (Array.isArray(res.data) ? res.data : []) as Array<{
          _id?: string;
          name?: string;
          avatar?: string;
        }>;

        const filtered = currentUserId
          ? users.filter((u) => u._id && u._id !== currentUserId)
          : users;

        const normalized = filtered
          .filter(
            (u) => typeof u._id === "string" && typeof u.name === "string",
          )
          .map((u) => ({
            _id: u._id as string,
            name: u.name as string,
            avatar: typeof u.avatar === "string" ? u.avatar : undefined,
          }));

        setParticipantResults(normalized);
      } catch (err) {
        console.error("User search error:", err);
        setParticipantResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 250);

    return () => clearTimeout(handle);
  }, [participantSearch, token, currentUserId]);

  if (!token) {
    return (
      <div className="min-h-screen p-4 text-sm text-slate-600">Loading...</div>
    );
  }

  return (
    <div className="relative min-h-screen w-full z-10 pt-10">
      <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        <div className="mb-8 flex items-end justify-between gap-4 glass bg-white/60 p-6 rounded-3xl">
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-slate-900 to-slate-500 bg-clip-text text-transparent">
              Conversations
            </h1>
            <p className="mt-1 text-sm text-slate-500 font-medium">
              Start messaging and connect instantly.
            </p>
          </div>

          <button
            className="rounded-xl border border-white/40 bg-white/60 px-5 py-2.5 text-sm font-semibold shadow-sm backdrop-blur transition hover:bg-white hover:shadow-md focus:ring-2 focus:ring-brand-500/20"
            onClick={handleLogout}
            type="button"
          >
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="glass rounded-3xl p-6 h-full flex flex-col">
              <h2 className="mb-2 text-xl font-bold tracking-tight text-slate-800">
                New chat
              </h2>

              <p className="mb-6 text-sm text-slate-500 font-medium">
                Find colleagues by name and select participants.
              </p>

              <form
                onSubmit={handleCreateConversation}
                className="flex flex-col gap-5 flex-1"
              >
                <div className="relative">
                  <input
                    className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none backdrop-blur-sm transition-all placeholder:text-slate-400 hover:bg-white/80 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                    placeholder="Search participant by name"
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                  />

                  {participantSearch.trim().length >= 2 &&
                  (searchingUsers || participantResults.length > 0) ? (
                    <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                      {searchingUsers ? (
                        <div className="p-4 text-sm font-medium text-slate-500 animate-pulse">
                          Searching...
                        </div>
                      ) : null}

                      {participantResults.map((u) => {
                        const alreadySelected = selectedParticipants.some(
                          (p) => p.id === u._id,
                        );

                        return (
                          <button
                            key={u._id}
                            type="button"
                            className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition ${
                              alreadySelected
                                ? "opacity-40"
                                : "hover:bg-brand-50 active:bg-brand-100"
                            }`}
                            onClick={() => {
                              if (alreadySelected) return;
                              setSelectedParticipants((prev) => [
                                ...prev,
                                { id: u._id, name: u.name },
                              ]);
                              setParticipantSearch("");
                              setParticipantResults([]);
                            }}
                          >
                            <span className="truncate font-semibold text-slate-800">
                              {u.name}
                            </span>
                            {alreadySelected ? (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Added
                              </span>
                            ) : (
                              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                                Add
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {participantResults.length === 0 && !searchingUsers ? (
                        <div className="p-4 text-sm font-medium text-slate-500">
                          No matching users found
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {selectedParticipants.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedParticipants.map((p) => {
                      const { id, name } = p;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-2 text-xs font-semibold shadow-sm transition hover:border-red-200 hover:bg-red-50 group"
                          onClick={() => {
                            setSelectedParticipants((prev) =>
                              prev.filter((x) => x.id !== id),
                            );
                          }}
                          title="Remove participant"
                        >
                          <span className="max-w-40 truncate text-slate-700 group-hover:text-red-700">
                            {name}
                          </span>
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-100 text-slate-500 group-hover:bg-red-100 group-hover:text-red-600 transition-colors">
                            ×
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs font-medium text-slate-400">
                    Select at least one participant.
                  </div>
                )}

                <div className="mt-auto pt-4 flex flex-col gap-4 border-t border-slate-200/50">
                  <input
                    className="w-full rounded-xl border border-slate-200 bg-white/50 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none backdrop-blur-sm transition-all placeholder:text-slate-400 hover:bg-white/80 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                    placeholder="Optional name (for groups)"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                  />
                  <button
                    className="w-full rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-slate-800 hover:shadow-lg disabled:opacity-50 disabled:hover:scale-100"
                    type="submit"
                    disabled={creating || selectedParticipants.length === 0}
                  >
                    {creating ? "Creating..." : "Start Chat"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="glass overflow-hidden rounded-3xl h-full flex flex-col shadow-[0_12px_40px_-12px_rgba(0,0,0,0.1)]">
              <div className="flex items-center justify-between border-b border-slate-200/60 bg-white/40 px-6 py-5 backdrop-blur-md">
                <h2 className="text-lg font-bold text-slate-800">
                  Recent Messages
                </h2>
                <div className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
                  {conversations.length}{" "}
                  {conversations.length === 1 ? "room" : "rooms"}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center p-12 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                      <svg
                        className="h-8 w-8 text-slate-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-slate-500">
                      No active conversations
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Start a new chat to begin messaging.
                    </p>
                  </div>
                ) : null}

                {conversations.map((conv) => (
                  <button
                    key={conv._id}
                    onClick={() => router.push(`/chat/${conv._id}`)}
                    type="button"
                    className="group w-full cursor-pointer border-b border-slate-100/50 p-4 px-6 text-left transition-all duration-200 hover:bg-white/80 active:bg-slate-50 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-4 relative z-10">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-indigo-500 font-bold text-white shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:shadow-md">
                          {(conv.name || conv._id).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-base font-semibold text-slate-800 transition-colors group-hover:text-brand-700">
                            {conv.name || conv._id}
                          </div>
                          {conv.type ? (
                            <div className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                              {conv.type} chat
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="shrink-0 rounded-full bg-slate-100 p-2 text-slate-400 transition-colors group-hover:bg-brand-50 group-hover:text-brand-600">
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
