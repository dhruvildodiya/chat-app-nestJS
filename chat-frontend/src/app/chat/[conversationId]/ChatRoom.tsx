"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { decodeJwtPayload } from "@/lib/jwt";
import { socket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";
import type { Conversation, Message } from "@/types";

export default function ChatRoom({
  conversationId,
}: {
  conversationId: string;
}) {
  const token = useAuthStore((s) => s.token);
  const senderId = useMemo(() => {
    if (!token) return null;
    const payload = decodeJwtPayload<{ userId?: string }>(token);
    return payload?.userId ?? null;
  }, [token]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [participantNameMap, setParticipantNameMap] = useState<
    Record<string, string>
  >({});

  const participantIds = useMemo(() => {
    if (!conversation?.participants) return [];
    return conversation.participants.map((id) => String(id));
  }, [conversation]);

  const participantIdsKey = useMemo(
    () => participantIds.join(","),
    [participantIds],
  );

  const normalizeMessage = useCallback((raw: unknown): Message | null => {
    if (!raw || typeof raw !== "object") return null;

    const obj = raw as {
      _id?: unknown;
      conversationId?: unknown;
      senderId?: unknown;
      content?: unknown;
      createdAt?: unknown;
    };

    if (typeof obj._id !== "string") return null;
    if (typeof obj.content !== "string") return null;

    const convId =
      typeof obj.conversationId === "string"
        ? obj.conversationId
        : typeof (obj.conversationId as { toString?: () => string })
          ?.toString === "function"
          ? ((obj.conversationId as { toString?: () => string }).toString?.() ??
            "")
          : "";

    const normalizedSenderId =
      typeof obj.senderId === "string"
        ? obj.senderId
        : typeof (obj.senderId as { toString?: () => string })?.toString ===
          "function"
          ? ((obj.senderId as { toString?: () => string }).toString?.() ?? "")
          : "";

    const createdAtString =
      typeof obj.createdAt === "string"
        ? obj.createdAt
        : obj.createdAt instanceof Date
          ? obj.createdAt.toISOString()
          : obj.createdAt
            ? new Date(String(obj.createdAt)).toISOString()
            : new Date().toISOString();

    if (!convId || !normalizedSenderId) return null;

    return {
      _id: obj._id,
      conversationId: convId,
      senderId: normalizedSenderId,
      content: obj.content,
      createdAt: createdAtString,
    };
  }, []);

  // load messages
  useEffect(() => {
    if (!token) return;
    setMessages([]);
    api.get(`/messages/${conversationId}`).then((res) => {
      const initial = Array.isArray(res.data) ? res.data : [];

      const normalized = initial
        .map((m) => normalizeMessage(m))
        .filter((m): m is Message => m !== null);
      setMessages([...normalized].reverse());
    });
  }, [conversationId, token, normalizeMessage]);

  // load conversation + participant names (for header title)
  useEffect(() => {
    if (!token) return;
    api.get(`/conversations/${conversationId}`).then((res) => {
      setConversation(res.data as Conversation);
    });
  }, [conversationId, token]);

  useEffect(() => {
    if (!token) return;
    if (participantIds.length === 0) return;

    api
      .get("/users/by-ids", {
        params: { ids: participantIdsKey },
      })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        const nextMap: Record<string, string> = {};
        for (const u of list) {
          if (u?._id && typeof u.name === "string") {
            nextMap[String(u._id)] = u.name;
          }
        }
        setParticipantNameMap(nextMap);
      });
  }, [participantIds, participantIdsKey, token]);

  const participantNamesOrdered = useMemo(() => {
    if (!conversation) return [];

    const ids = conversation.participants.map((id) => String(id));
    const filtered =
      conversation.type === "direct" && senderId
        ? ids.filter((id) => id !== senderId)
        : ids;

    const names = filtered
      .map((id) => participantNameMap[id])
      .filter((n): n is string => typeof n === "string" && n.length > 0);

    return Array.from(new Set(names));
  }, [conversation, participantNameMap, senderId]);

  const headerTitle = useMemo(() => {
    if (conversation?.name) return conversation.name;
    if (participantNamesOrdered.length > 0) {
      return participantNamesOrdered.join(", ");
    }
    return conversationId;
  }, [conversation, participantNamesOrdered, conversationId]);

  const headerSubtitle = useMemo(() => {
    if (!conversation?.type) return null;
    if (conversation.type === "direct") return "Direct message";
    if (conversation.type === "group") return "Group chat";
    return null;
  }, [conversation]);

  // socket join
  useEffect(() => {
    if (!token || !senderId) return;

    if (!socket.connected) {
      const socketWithOpts = socket.io as unknown as {
        opts?: { query?: { token?: string } };
      };
      if (socketWithOpts.opts) socketWithOpts.opts.query = { token };
      socket.connect();
      socket.once("connect", () => {
        socket.emit("join_room", { conversationId });
      });
    } else {
      socket.emit("join_room", { conversationId });
    }

    const handler = (raw: unknown) => {
      const normalized = normalizeMessage(raw);
      if (!normalized) return;
      if (normalized.conversationId !== conversationId) return;

      setMessages((prev) => {
        if (prev.some((m) => m._id === normalized._id)) return prev;
        return [...prev, normalized];
      });
    };
    
    socket.on("new_message", handler);

    return () => {
      socket.off("new_message", handler);
    };
  }, [conversationId, token, senderId, normalizeMessage]);

  const sendMessage = () => {
    const content = text.trim();
    if (!content) return;
    if (!senderId) return;

    socket.emit("send_message", {
      conversationId,
      content,
      senderId,
    });
    setText("");
  };

  return (
    <div className="relative min-h-screen w-full z-10 pt-4 sm:pt-8 w-full flex justify-center">
      <div className="mx-auto w-full max-w-4xl p-0 sm:p-4 flex flex-col h-[100dvh] sm:h-[calc(100vh-2rem)]">
        {/* Modern Header */}
        <div className="glass rounded-none sm:rounded-t-3xl border-b sm:border-b-0 border-slate-200/60 bg-white/70 p-4 sm:p-6 z-20 shadow-sm relative shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.history.back()}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/50 text-slate-500 shadow-sm transition-all hover:bg-white hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:hidden"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 font-bold text-white shadow-md">
              {headerTitle.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                {headerTitle}
              </h2>
              {headerSubtitle ? (
                <p className="mt-0.5 truncate text-xs font-semibold uppercase tracking-wider text-brand-600/80">
                  {headerSubtitle}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Chat Area Container */}
        <div className="glass-dark sm:glass relative flex h-full flex-col overflow-hidden sm:rounded-b-3xl bg-slate-50/50 sm:bg-white/40 shadow-xl border-x-0 sm:border-x border-b-0 sm:border-b border-slate-200/60 z-10">
          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth">
            <div className="flex flex-col gap-3 justify-end min-h-full">
              {messages.map((msg, index) => {
                const isMine = senderId ? msg.senderId === senderId : false;

                // Determine if previous/next message is from the same sender to adjust border radius
                const prevMsg = index > 0 ? messages[index - 1] : null;
                const nextMsg =
                  index < messages.length - 1 ? messages[index + 1] : null;

                const isFirstInSequence = prevMsg
                  ? prevMsg.senderId !== msg.senderId
                  : true;
                const isLastInSequence = nextMsg
                  ? nextMsg.senderId !== msg.senderId
                  : true;

                // iOS-style bubble radius logic
                const roundedClasses = isMine
                  ? `rounded-l-2xl ${isFirstInSequence ? "rounded-tr-2xl" : "rounded-tr-[4px]"} ${isLastInSequence ? "rounded-br-2xl" : "rounded-br-[4px]"}`
                  : `rounded-r-2xl ${isFirstInSequence ? "rounded-tl-2xl" : "rounded-tl-[4px]"} ${isLastInSequence ? "rounded-bl-2xl" : "rounded-bl-[4px]"}`;

                return (
                  <div
                    key={msg._id}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"} ${isFirstInSequence ? "mt-2" : "mt-0.5"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                  >
                    {!isMine && isFirstInSequence && (
                      <span className="mb-1 ml-1 text-xs font-semibold text-slate-500">
                        {participantNameMap[msg.senderId] || "Unknown"}
                      </span>
                    )}
                    <div
                      className={`relative w-fit max-w-[85%] sm:max-w-[75%] px-5 py-3 text-[15px] leading-relaxed shadow-sm backdrop-blur-sm transition-all ${roundedClasses} ${isMine
                          ? "bg-brand-600 text-white shadow-brand-500/20"
                          : "bg-white/80 border border-slate-200/50 text-slate-800"
                        }`}
                      style={{ wordBreak: "break-word" }}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}
            </div>

            {!token || !senderId ? (
              <div className="flex mt-8 items-center justify-center gap-2 text-sm font-medium text-slate-500">
                <svg
                  className="h-4 w-4 animate-spin text-brand-500"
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
                Connecting to chat...
              </div>
            ) : null}
          </div>

          {/* Sticky Input Area */}
          <div className="sticky bottom-0 z-20 border-t border-slate-200/60 bg-white/70 px-4 py-3 sm:px-6 sm:py-4 backdrop-blur-lg pb-safe">
            {!token || !senderId ? null : (
              <div className="flex origin-bottom items-end gap-2 sm:gap-3 transition-all">
                <div className="relative flex-1">
                  <input
                    className="w-full rounded-2xl border border-slate-200/60 bg-white/80 px-5 py-3.5 pr-12 text-[15px] shadow-sm outline-none backdrop-blur-md transition-all placeholder:text-slate-400 hover:bg-white focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message..."
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <button
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                      type="button"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <button
                  className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md transition-all hover:scale-105 hover:bg-brand-500 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-brand-500/20 active:scale-95 disabled:pointer-events-none disabled:opacity-50"
                  onClick={sendMessage}
                  type="button"
                  disabled={!text.trim()}
                  aria-label="Send message"
                >
                  <svg
                    className="h-5 w-5 translate-x-0.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
