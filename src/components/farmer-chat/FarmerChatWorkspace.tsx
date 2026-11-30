"use client";

import { Bot, UsersRound } from "lucide-react";
import { useState } from "react";
import { AiAssistantChat } from "@/components/chat/AiAssistantChat";
import { PhoneConnectedChatWorkspace } from "@/components/chat/PhoneConnectedChatWorkspace";

/** Farmer chat: the AI assistant and the connected engineers, one tab each. */
export function FarmerChatWorkspace() {
  const [tab, setTab] = useState<"ai" | "engineer">("ai");
  const tabClass = (active: boolean) =>
    `inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[14px] font-bold transition ${active ? "bg-[#2E5A44] text-white shadow-sm" : "text-[#536259] hover:bg-[#eef6ef]"}`;
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Kênh tư vấn" className="inline-flex gap-1 rounded-2xl border border-[#e3eae3] bg-white p-1">
        <button role="tab" aria-selected={tab === "ai"} type="button" className={tabClass(tab === "ai")} onClick={() => setTab("ai")}>
          <Bot size={16} /> Trợ lý AI
        </button>
        <button role="tab" aria-selected={tab === "engineer"} type="button" className={tabClass(tab === "engineer")} onClick={() => setTab("engineer")}>
          <UsersRound size={16} /> Kỹ sư
        </button>
      </div>
      {tab === "ai" ? <AiAssistantChat /> : <PhoneConnectedChatWorkspace role="FARMER" />}
    </div>
  );
}
