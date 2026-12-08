import { useState } from "react";
import { Bot, Send, Sparkles, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import { sendAiChatMessage } from "@/services/aiService";

const STARTER_PROMPTS = [
  "Help me break down a website launch into 4 tasks",
  "How should I prioritize High vs Medium tasks?",
  "Write a short daily team status update",
];

let messageCounter = 0;
const getNextMessageId = (prefix) => {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
};

function AiChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am the PulseWorks-AI Assistant. Ask me anything about planning tasks, writing descriptions, or organizing projects.",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [rateInfo, setRateInfo] = useState(null);

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend || "").trim();
    if (!trimmed || loading) return;

    setErrorMessage("");

    const userMsg = {
      id: getNextMessageId("user"),
      role: "user",
      content: trimmed,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const historyForApi = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setLoading(true);

    try {
      const data = await sendAiChatMessage({
        message: trimmed,
        history: historyForApi,
      });

      if (data.rateLimitRemaining !== null && data.rateLimitLimit !== null) {
        setRateInfo({
          remaining: data.rateLimitRemaining,
          limit: data.rateLimitLimit,
        });
      }

      const aiMsg = {
        id: getNextMessageId("ai"),
        role: "assistant",
        content: data.reply,
        meta:
          data.provider && data.model
            ? `${data.provider} (${data.model})`
            : "",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 429) {
        setRateInfo((prev) => ({
          remaining: "0",
          limit: prev?.limit || "5",
        }));
      }
      setErrorMessage(
        getApiErrorMessage(error, "Failed to get response from AI")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(inputText);
  };

  const handleClear = () => {
    setErrorMessage("");
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Chat cleared. Ask me anything about your PulseWorks-AI tasks and projects!",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              PulseWorks-AI Chat
            </h1>
            <p className="text-sm text-gray-600">
              Signed in as <strong>{user?.fullName}</strong> ({user?.role}) ·
              Protected by JWT &amp; Rate Limiting
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {rateInfo
                ? `Rate Limit: ${rateInfo.remaining}/${rateInfo.limit} left this min`
                : "Rate Limit: 5 requests / min"}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClear}
              className="gap-1.5"
            >
              <Trash2 className="size-3.5" />
              Clear
            </Button>
          </div>
        </div>

        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <Bot className="size-5 text-blue-600" />
              <CardTitle className="text-lg">AI Assistant</CardTitle>
            </div>
            <CardDescription>
              Powered by your backend Gemini integration (API key stays hidden on
              the server).
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {/* Quick Starter Prompts */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                <Sparkles className="size-3.5 text-blue-600" />
                Try:
              </span>
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-md border border-gray-300 bg-gray-50 px-2.5 py-1 text-xs text-gray-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Messages Window */}
            <div className="h-96 space-y-3 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm ${
                        isUser
                          ? "bg-blue-600 text-white"
                          : "border border-gray-200 bg-white text-gray-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                      <p
                        className={`mt-1 text-[11px] ${
                          isUser ? "text-blue-100" : "text-gray-400"
                        }`}
                      >
                        {isUser ? "You" : "PulseWorks-AI"} · {msg.time}
                        {msg.meta ? ` · ${msg.meta}` : ""}
                      </p>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-500">
                    Thinking...
                  </div>
                </div>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                type="text"
                placeholder="Type your message for PulseWorks-AI..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={loading}
                className="flex-1"
              />
              <Button
                type="submit"
                size="lg"
                disabled={loading || !inputText.trim()}
                className="h-10 gap-1.5 bg-blue-600 px-5 text-white hover:bg-blue-700"
              >
                <Send className="size-4" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default AiChatPage;
