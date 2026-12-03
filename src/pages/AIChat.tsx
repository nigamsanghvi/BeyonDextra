import { useState, useEffect, useRef } from 'react';
import { referenceAnswer } from '@/services/referenceAnswer';
import { useLanguage } from '@/contexts/LanguageContext';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Plus,
  Trash2,
  MessageSquare,
  Bot,
  User,
  Loader2,
  Menu,
  X,
  Volume2,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { chatApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { Layout } from '@/components/layout/Layout';
import { VoiceControls } from '@/components/chat/VoiceControls';
import { useVoice } from '@/hooks/useVoice';
import { MarkdownMessage } from '@/components/chat/MarkdownMessage';

interface MessageSource {
  type: 'course' | 'lesson' | 'community' | 'event' | 'guide';
  title: string;
  subtitle?: string;
  route: string;
}

interface Message {
  _id?: string;
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: MessageSource[];
  createdAt?: string;
}

interface Conversation {
  _id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
}

const starterPrompts = [
  'What is React useEffect? Give an example',
  'Explain recursion in Python simply',
  'What is the difference between INNER JOIN and LEFT JOIN in SQL?',
  'Show my current progress and next lesson',
];

const AIChat = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { settings } = useAccessibility();
  const { currentLanguage, t } = useLanguage();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Smooth streaming state for the latest assistant reply
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [streamedText, setStreamedText] = useState('');

  const {
    isPlaying,
    isRecording,
    isProcessing,
    interimTranscript,
    playText,
    stopPlaying,
    startRecording,
    stopRecording,
  } = useVoice();



  const fetchConversations = async () => {
    try {
      setLoadingConversations(true);
      const res = await chatApi.getConversations();
      if (res.success && Array.isArray(res.data)) {
        setConversations(res.data);
        if (!currentConversation && res.data.length > 0) {
          setCurrentConversation(res.data[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user?.id]);

  const fetchMessages = async (conversationId: string) => {
    try {
      const res = await chatApi.getConversationById(conversationId);
      if (res.success && res.data) {
        setStreamingMsgId(null);
        setMessages(res.data.messages || []);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  useEffect(() => {
    if (currentConversation?._id) {
      fetchMessages(currentConversation._id);
    } else {
      setMessages([]);
    }
  }, [currentConversation?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamedText]);

  const animateStreaming = (msgId: string, fullText: string) => {
    if (settings.reduceMotion) {
      setStreamingMsgId(null);
      return;
    }
    setStreamingMsgId(msgId);
    setStreamedText('');
    const words = fullText.split(/(\s+)/);
    let idx = 0;
    const step = Math.max(2, Math.ceil(words.length / 45));
    const timer = setInterval(() => {
      idx += step;
      if (idx >= words.length) {
        setStreamedText(fullText);
        setStreamingMsgId(null);
        clearInterval(timer);
      } else {
        setStreamedText(words.slice(0, idx).join(''));
      }
    }, 25);
  };

  const createNewConversation = async () => {
    if (!user) return;
    try {
      const res = await chatApi.createConversation('New Chat');
      if (res.success && res.data) {
        setConversations((prev) => [res.data, ...prev]);
        setCurrentConversation(res.data);
        setMessages([]);
        setStreamingMsgId(null);
        inputRef.current?.focus();
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to create new chat', variant: 'destructive' });
    }
  };

  const deleteConversation = async (conversationId: string) => {
    try {
      await chatApi.deleteConversation(conversationId);
      const remaining = conversations.filter((c) => c._id !== conversationId);
      setConversations(remaining);
      if (currentConversation?._id === conversationId) {
        setCurrentConversation(remaining[0] || null);
        if (remaining.length === 0) setMessages([]);
      }
      toast({ title: 'Chat deleted', description: 'The conversation has been removed' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to delete chat', variant: 'destructive' });
    }
  };

  const sendMessage = async (messageText?: string) => {
    const textToSend = (messageText ?? inputMessage).trim();
    if (!textToSend || isLoading) return;
    if (!user) {
      setMessages(prev => [...prev, { role: 'user', content: textToSend }]);
      setInputMessage('');
      setIsLoading(true);
      try {
        const answer = await referenceAnswer(textToSend, currentLanguage);
        setMessages(prev => [...prev, { role: 'assistant', ...answer }]);
        if (settings.textToSpeech) void playText(answer.content);
      } catch {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Reference search could not connect. Try again when online, or browse the starter courses.' }]);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    let conversationId = currentConversation?._id;
    if (!conversationId) {
      try {
        const res = await chatApi.createConversation(textToSend.slice(0, 50));
        if (res.success && res.data) {
          conversationId = res.data._id;
          setConversations((prev) => [res.data, ...prev]);
          setCurrentConversation(res.data);
        }
      } catch (err: any) {
        toast({ title: 'Error', description: err.message || 'Could not start conversation', variant: 'destructive' });
        return;
      }
    }

    if (!conversationId) return;

    setInputMessage('');
    setIsLoading(true);

    const tempUserMessage: Message = {
      id: `temp-user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    try {
      const res = await chatApi.sendMessage(conversationId, textToSend, currentLanguage);
      if (res.success && res.data) {
        const { userMessage, assistantMessage, conversationTitle } = res.data;
        const aId = assistantMessage._id || `a-${Date.now()}`;
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUserMessage.id),
          userMessage,
          { ...assistantMessage, _id: aId },
        ]);
        animateStreaming(aId, assistantMessage.content);

        if (conversationTitle) {
          setConversations((prev) =>
            prev.map((c) => (c._id === conversationId ? { ...c, title: conversationTitle } : c))
          );
        }
        if (settings.textToSpeech) {
          playText(assistantMessage.content);
        }
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to get AI response', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyMessage = (msgId: string, content: string) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleRegenerateLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendMessage(lastUser.content);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getLastAssistantMessage = () => {
    const assistantMessages = messages.filter((m) => m.role === 'assistant');
    return assistantMessages[assistantMessages.length - 1];
  };

  const handlePlayLastMessage = async () => {
    const lastMessage = getLastAssistantMessage();
    if (lastMessage) {
      await playText(lastMessage.content);
    }
  };

  const handleStartRecording = () => {
    startRecording(
      (transcription) => setInputMessage((draft) => draft ? `${draft} ${transcription}` : transcription),
      (description) => toast({ title: 'Dictation', description, variant: 'destructive' }),
    );
  };

  if (authLoading) {
    return (
      <Layout hideFooter>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout hideFooter>
      <div className="flex h-[calc(100vh-4rem)] bg-background">
        {/* Sidebar */}
        <AnimatePresence>
          {user && isSidebarOpen && (
            <motion.aside
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-72 border-r border-border bg-card flex flex-col"
            >
              <div className="p-4 border-b border-border">
                <Button onClick={createNewConversation} className="w-full gap-2" variant="outline">
                  <Plus className="h-4 w-4" />
                  New Chat
                </Button>
              </div>

              <ScrollArea className="flex-1">
                <div className="p-2 space-y-1">
                  {loadingConversations ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : conversations.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4 text-sm">No conversations yet</p>
                  ) : (
                    conversations.map((conversation) => (
                      <div
                        key={conversation._id}
                        className={`group flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                          currentConversation?._id === conversation._id
                            ? 'bg-primary/10 text-primary'
                            : 'hover:bg-muted'
                        }`}
                        onClick={() => setCurrentConversation(conversation)}
                      >
                        <MessageSquare className="h-4 w-4 shrink-0" />
                        <span className="flex-1 truncate text-sm">{conversation.title}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-label="Delete conversation"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteConversation(conversation._id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          <header className="h-14 border-b border-border flex items-center px-4 gap-4">
            {user && <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              aria-label={isSidebarOpen ? 'Hide chat history' : 'Show chat history'}
            >
              {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>}
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <h1 className="font-semibold">BeyonDextra AI</h1>
              <span className="hidden sm:inline-block text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                Tutor Assistant
              </span>
            </div>
            <div className="ml-auto">
              <VoiceControls
                isPlaying={isPlaying}
                isRecording={isRecording}
                isProcessing={isProcessing}
                onPlayLastMessage={handlePlayLastMessage}
                onStopPlaying={stopPlaying}
                onStartRecording={handleStartRecording}
                onStopRecording={stopRecording}
                hasLastAssistantMessage={!!getLastAssistantMessage()}
              />
            </div>
          </header>

          <ScrollArea className="flex-1 p-4 sm:p-6">
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Bot className="h-9 w-9 text-primary" />
                  </div>
                  <h2 className="text-2xl font-display font-bold mb-2">{t('chat.welcome')}</h2>
                  <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
                    Ask coding questions, get step-by-step explanations with examples, check your course progress, or discover real YouTube tutorials.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
                    {(user ? starterPrompts : ['What is photosynthesis?', 'Define machine learning']).map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => sendMessage(prompt)}
                        className="p-3.5 rounded-xl border border-border bg-card hover:bg-primary/5 hover:border-primary/40 text-sm transition-colors flex items-start gap-2.5"
                      >
                        <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>{prompt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((message, index) => {
                  const msgKey = message._id || message.id || String(index);
                  const isStreamingThis = streamingMsgId === msgKey;
                  const displayedContent = isStreamingThis ? streamedText : message.content;
                  const isLastAssistant =
                    message.role === 'assistant' && index === messages.length - 1;

                  return (
                    <motion.div
                      key={msgKey}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {message.role === 'assistant' && (
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                          <Bot className="h-4 w-4 text-primary" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          message.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/70 border border-border/60'
                        }`}
                      >
                        {message.role === 'assistant' ? (
                          <MarkdownMessage content={displayedContent} />
                        ) : (
                          <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                        )}

                        {message.role === 'assistant' && !isStreamingThis && message.sources && message.sources.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-border/60">
                            <p className="text-xs font-medium text-muted-foreground mb-2">Related Resources:</p>
                            <div className="flex flex-wrap gap-2">
                              {message.sources.map((src, sIdx) => {
                                const isExternal = src.route.startsWith('http');
                                const inner = (
                                  <>
                                    <span className="uppercase font-semibold text-primary">{src.type}</span>
                                    <span className="font-medium truncate max-w-[200px]">{src.title}</span>
                                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                  </>
                                );
                                const cls =
                                  'inline-flex items-center gap-1.5 text-xs bg-background hover:bg-primary/10 border border-border px-2.5 py-1.5 rounded-lg transition-colors';
                                return isExternal ? (
                                  <a key={sIdx} href={src.route} target="_blank" rel="noopener noreferrer" className={cls}>
                                    {inner}
                                  </a>
                                ) : (
                                  <Link key={sIdx} to={src.route} className={cls}>
                                    {inner}
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {message.role === 'assistant' && !isStreamingThis && (
                          <div className="flex items-center gap-1 mt-2 pt-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                              onClick={() => handleCopyMessage(msgKey, message.content)}
                            >
                              {copiedId === msgKey ? (
                                <Check className="h-3.5 w-3.5 mr-1 text-success" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 mr-1" />
                              )}
                              {copiedId === msgKey ? 'Copied' : 'Copy'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                              onClick={() => (isPlaying ? stopPlaying() : playText(message.content))}
                            >
                              <Volume2 className="h-3.5 w-3.5 mr-1" />
                              {isPlaying ? 'Stop' : 'Listen'}
                            </Button>
                            {isLastAssistant && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                                onClick={handleRegenerateLast}
                                disabled={isLoading}
                              >
                                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                                Regenerate
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      {message.role === 'user' && (
                        <div className="h-8 w-8 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-1">
                          <User className="h-4 w-4 text-secondary-foreground" />
                        </div>
                      )}
                    </motion.div>
                  );
                })
              )}

              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-muted/70 border border-border/60 rounded-2xl px-4 py-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    Thinking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="border-t border-border p-4">
            {!user && <p className="mx-auto mb-2 max-w-3xl text-sm">Guest reference search uses Wikipedia. <Link className="underline" to="/login">Sign in for the AI tutor and saved chats.</Link></p>}
            <div className="max-w-3xl mx-auto flex gap-2">
              <Input
                ref={inputRef}
                value={isRecording ? (interimTranscript ? `${inputMessage} ${interimTranscript}`.trim() : inputMessage) : inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isRecording ? 'Listening… speak now, then click Stop' : t('chat.input')}
                disabled={isLoading || isRecording}
                className={`flex-1 h-11 ${isRecording ? 'border-destructive bg-destructive/10' : ''}`}
                aria-label="Chat message input"
              />
              <Button
                onClick={() => sendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                size="icon"
                className="h-11 w-11"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AIChat;
