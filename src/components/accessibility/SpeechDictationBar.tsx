import React, { useState } from 'react';
import { Mic, StopCircle, X, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoice } from '@/hooks/useVoice';

interface SpeechDictationBarProps {
  onInsertText: (text: string) => void;
  label?: string;
}

/**
 * Accessible Speech-to-Text dictation bar wrapping useVoice():
 * Displays recognized text in an editable preview before the user manually inserts it.
 */
export function SpeechDictationBar({
  onInsertText,
  label = 'Voice Dictation',
}: SpeechDictationBarProps) {
  const { isRecording, interimTranscript, startRecording, stopRecording } = useVoice();
  const [draftTranscript, setDraftTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sttSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const handleToggleRecord = () => {
    setErrorMsg(null);
    if (isRecording) {
      stopRecording();
    } else {
      startRecording(
        (spoken) => {
          setDraftTranscript((prev) => (prev ? `${prev} ${spoken}` : spoken));
        },
        (err) => {
          setErrorMsg(err);
        },
        true
      );
    }
  };

  const handleInsert = () => {
    const clean = draftTranscript.trim();
    if (!clean) return;
    onInsertText(clean);
    setDraftTranscript('');
  };

  return (
    <div className="rounded-lg border border-border bg-muted/40 p-2.5 space-y-2" role="region" aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant={isRecording ? 'destructive' : 'outline'}
          onClick={handleToggleRecord}
          disabled={!sttSupported}
          className="gap-1.5 h-8 text-xs"
          aria-label={isRecording ? 'Stop voice dictation' : 'Start voice dictation'}
        >
          {isRecording ? (
            <>
              <StopCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Stop Dictation
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              {label}
            </>
          )}
        </Button>

        {!sttSupported && (
          <span className="text-xs text-muted-foreground">
            Voice input unsupported in this browser — type manually below.
          </span>
        )}
      </div>

      {isRecording && (
        <div className="text-xs text-primary bg-primary/10 px-2.5 py-1.5 rounded" aria-live="polite">
          Listening: {interimTranscript || 'Speak clearly into your microphone...'}
        </div>
      )}

      {draftTranscript && (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground block">
            Recognized speech preview (edit before inserting):
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={draftTranscript}
              onChange={(e) => setDraftTranscript(e.target.value)}
              className="flex-1 h-8 rounded-md border border-input bg-background px-2.5 text-xs"
              aria-label="Editable recognized speech text"
            />
            <Button type="button" size="sm" onClick={handleInsert} className="h-8 gap-1 text-xs">
              <Check className="w-3.5 h-3.5" /> Insert
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setDraftTranscript('')} className="h-8 px-2" aria-label="Discard draft">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-1.5 text-xs text-destructive" role="alert">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
