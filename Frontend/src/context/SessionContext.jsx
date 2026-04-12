// src/context/SessionContext.jsx
import React, { createContext, useContext, useState } from "react";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [sessionId, setSessionId] = useState("default");
  const [sessionInfo, setSessionInfo] = useState(null); // for custom CSV sessions
  const [conversationHistory, setConversationHistory] = useState([]);

  const startSession = (id, info = null) => {
    setSessionId(id);
    setSessionInfo(info);
    setConversationHistory([]);
  };

  const resetToDefault = () => {
    setSessionId("default");
    setSessionInfo(null);
    setConversationHistory([]);
  };

  const appendHistory = (userMsg, assistantMsg) => {
    setConversationHistory((prev) => [
      ...prev,
      { role: "user", content: userMsg },
      { role: "assistant", content: assistantMsg },
    ]);
  };

  const clearHistory = () => setConversationHistory([]);

  return (
    <SessionContext.Provider
      value={{
        sessionId,
        sessionInfo,
        conversationHistory,
        startSession,
        resetToDefault,
        appendHistory,
        clearHistory,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
