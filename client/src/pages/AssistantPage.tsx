import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { SAFETY_DISCLAIMER } from '@shared/constants';
import type { ChatMessage } from '@shared/types';
import { SafeMarkdown } from '@/components/shared/SafeMarkdown';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAppContext } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { clearChatHistory, loadChatHistory, saveChatHistory } from '@/lib/storage';
import { formatPollutantValue } from '@/lib/utils';

const SUGGESTED_QUESTIONS = [
  'Is it safe for my children to play outside today?',
  'Can my elderly parents go for a morning walk?',
  'What should my family do when AQI reaches 300?',
  'How can I improve indoor air quality without buying an expensive purifier?',
  'Is cycling or public transport a better option today?',
  'What precautions should I take before going to college?',
  'How can I reduce pollution from my daily activities?',
];

export function AssistantPage() {
  const {
    location,
    snapshot,
    familyProfile,
    apiHealth,
    assistantDraftPrompt,
    setAssistantDraftPrompt,
  } = useAppContext();

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    if (assistantDraftPrompt) {
      setInput(assistantDraftPrompt);
      setAssistantDraftPrompt(null);
    }
  }, [assistantDraftPrompt, setAssistantDraftPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (trimmed.length < 2 || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await apiClient.sendAIChat({
        message: trimmed,
        history: nextHistory.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        location,
        familyProfile,
      });

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        createdAt: new Date().toISOString(),
        metadata: {
          provider: response.provider,
          model: response.model,
          isDemoMode: response.isDemoMode,
          usedFallback: response.usedFallback,
          safetyOverrideApplied: response.safetyOverrideApplied,
          verifiedContextSummary: `${response.verifiedContext.locationName} • US AQI ${response.verifiedContext.usAqi ?? 'N/A'} / CPCB ${response.verifiedContext.cpcbAqi ?? 'N/A'} • PM2.5 ${formatPollutantValue(response.verifiedContext.pm25)}`,
          disclaimer: response.disclaimer,
        },
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to reach SmogShield AI assistant. Please retry.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = () => {
    setMessages([]);
    clearChatHistory();
    setError(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
            <Bot className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>SmogShield AI Assistant</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Conversational winter-smog survival advisor grounded in live telemetry and deterministic safety guardrails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={apiHealth?.aiMode === 'gemini-live' ? 'emerald' : 'amber'}>
            {apiHealth?.aiMode === 'gemini-live'
              ? `Gemini Live (${apiHealth.aiModel})`
              : 'Offline Reasoning Demo Mode'}
          </Badge>
          {messages.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={handleClear}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear Chat</span>
            </Button>
          )}
        </div>
      </div>

      {/* Verified Environmental Context Pill */}
      <Card className="bg-muted/50">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="font-semibold">Verified Context Attached:</span>
            <span>
              {location.name}, {location.country}
            </span>
            {activeAqi && (
              <Badge variant="outline">
                {activeAqi.scale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI'}:{' '}
                {activeAqi.value ?? 'N/A'} ({activeAqi.category})
              </Badge>
            )}
            {snapshot && (
              <Badge variant="outline">
                PM2.5: {formatPollutantValue(snapshot.current.pollutants.pm25)}
              </Badge>
            )}
          </div>
          <span className="text-muted-foreground">
            Profile: {familyProfile.childrenCount} child(ren), {familyProfile.elderlyCount} elderly •{' '}
            {familyProfile.commuteType.replace('_', ' ')} • {familyProfile.budgetTier.replace('_', ' ')}
          </span>
        </CardContent>
      </Card>

      {/* Suggested Questions */}
      <section aria-label="Suggested questions" className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Suggested Family &amp; Smog Questions
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              disabled={sending}
              onClick={() => void sendMessage(question)}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-emerald-500 hover:bg-muted disabled:opacity-50 cursor-pointer"
            >
              {question}
            </button>
          ))}
        </div>
      </section>

      {/* Chat Thread */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30 py-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Conversation ({messages.length} messages)</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 space-y-4 min-h-[340px] max-h-[560px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="font-semibold">Ask anything about today’s smog &amp; family safety</p>
                <p className="text-xs text-muted-foreground">
                  Every reply separates verified environmental readings from budget-aware AI guidance and enforces WHO/CPCB safety rules.
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div
                  className={`max-w-3xl rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground text-sm'
                      : 'border border-border bg-card text-foreground'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p>{msg.content}</p>
                  ) : (
                    <div className="space-y-3">
                      {msg.metadata && (
                        <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-2 text-[11px]">
                          <Badge variant={msg.metadata.isDemoMode ? 'amber' : 'emerald'}>
                            {msg.metadata.isDemoMode ? 'Demo/Fallback Reasoning' : msg.metadata.model}
                          </Badge>
                          <Badge variant="outline">{msg.metadata.verifiedContextSummary}</Badge>
                          {msg.metadata.safetyOverrideApplied && (
                            <Badge variant="danger">Safety Guardrail Applied</Badge>
                          )}
                        </div>
                      )}

                      <SafeMarkdown content={msg.content} />
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-3" role="status" aria-live="polite">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Bot className="h-4 w-4 animate-pulse" aria-hidden="true" />
              </div>
              <div className="rounded-2xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
                Analyzing verified telemetry, safety thresholds, and household profile...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </CardContent>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-border bg-muted/20 p-3 flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about outdoor play, elderly walks, DIY air cleaning, commutes..."
            aria-label="Message SmogShield AI"
            maxLength={1200}
            disabled={sending}
          />
          <Button type="submit" variant="emerald" disabled={sending || input.trim().length < 2}>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </Card>

      {error && (
        <Alert variant="critical">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <AlertTitle>Assistant Request Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </div>
        </Alert>
      )}

      <p className="text-xs text-muted-foreground leading-relaxed">
        <strong>Safety Disclaimer:</strong> {SAFETY_DISCLAIMER}
      </p>
    </div>
  );
}
