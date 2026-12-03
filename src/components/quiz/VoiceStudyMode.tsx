import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Headphones,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useQuiz } from '@/hooks/useQuiz';
import { useVoice } from '@/hooks/useVoice';
import { speakTextAsync, stopSpeechSynthesis } from '@/lib/speech';
import { useToast } from '@/hooks/use-toast';

type VoicePhase =
  | 'idle'
  | 'reading_summary'
  | 'asking_question'
  | 'listening'
  | 'grading'
  | 'graded';

interface VoiceStudyModeProps {
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  moduleTitle?: string;
  lessonSummary: string;
  hasNextLesson: boolean;
  onCompleteLesson: (passed: boolean) => void;
  onNextLesson: () => void;
}

function parseOptionIndex(spoken: string, answers: { answer_text: string }[]): number | null {
  const s = spoken.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;

  const letterPatterns: [number, RegExp][] = [
    [0, /\b(option\s*a|letter\s*a|answer\s*a|choice\s*a|first(\s+one)?|one|1)\b|^a$/],
    [1, /\b(option\s*b|letter\s*b|answer\s*b|choice\s*b|second(\s+one)?|two|2)\b|^b$/],
    [2, /\b(option\s*c|letter\s*c|answer\s*c|choice\s*c|third(\s+one)?|three|3)\b|^c$/],
    [3, /\b(option\s*d|letter\s*d|answer\s*d|choice\s*d|fourth(\s+one)?|four|4)\b|^d$/],
  ];

  for (const [idx, regex] of letterPatterns) {
    if (idx < answers.length && regex.test(s)) return idx;
  }

  // Fuzzy match spoken words against answer options
  const spokenWords = new Set(s.split(' ').filter((w) => w.length >= 4));
  if (spokenWords.size > 0) {
    let bestIdx = -1;
    let bestScore = 0;
    answers.forEach((ans, idx) => {
      const words = ans.answer_text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4);
      const hits = words.filter((w) => spokenWords.has(w)).length;
      if (hits > bestScore) {
        bestScore = hits;
        bestIdx = idx;
      }
    });
    if (bestScore >= 2) return bestIdx;
  }

  return null;
}

export function VoiceStudyMode({
  courseId,
  lessonId,
  lessonTitle,
  moduleTitle,
  lessonSummary,
  hasNextLesson,
  onCompleteLesson,
  onNextLesson,
}: VoiceStudyModeProps) {
  const { toast } = useToast();
  const {
    quiz,
    attempt,
    feedback,
    selectedAnswers,
    loading,
    selectAnswer,
    submitQuiz,
    resetQuiz,
  } = useQuiz(courseId, lessonId);

  const { isRecording, interimTranscript, startRecording, stopRecording } = useVoice();

  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [autoAdvanceSummary, setAutoAdvanceSummary] = useState(true);
  const [lastHeard, setLastHeard] = useState('');
  const [statusMessage, setStatusMessage] = useState('Press Start to hear the lesson summary and answer the quiz completely hands-free.');

  const activeRunRef = useRef(0);
  const selectedRef = useRef(selectedAnswers);
  useEffect(() => {
    selectedRef.current = selectedAnswers;
  }, [selectedAnswers]);

  const stopAll = () => {
    activeRunRef.current += 1;
    stopSpeechSynthesis();
    stopRecording();
    setPhase('idle');
    setStatusMessage('Hands-free voice mode paused.');
  };

  useEffect(() => {
    return () => {
      activeRunRef.current += 1;
      stopSpeechSynthesis();
      stopRecording();
    };
  }, [lessonId]);

  const askQuestionAndListen = async (runId: number, idx: number) => {
    if (!quiz || activeRunRef.current !== runId) return;
    const q = quiz.questions[idx];
    if (!q) return;

    setQuestionIndex(idx);
    setPhase('asking_question');
    setStatusMessage(`Reading Question ${idx + 1} of ${quiz.questions.length}…`);

    const optionLines = q.answers
      .map((a, i) => `Option ${String.fromCharCode(65 + i)}: ${a.answer_text}.`)
      .join(' ');
    const prompt = `Question ${idx + 1} of ${quiz.questions.length}. ${q.question_text}. ${optionLines} Say Option A, B, or C, or say Repeat, or Explain why.`;

    const spokeOk = await speakTextAsync(prompt, { rate: 0.96 });
    if (activeRunRef.current !== runId || !spokeOk) return;

    listenForQuestionCommand(runId, idx);
  };

  const listenForQuestionCommand = (runId: number, idx: number) => {
    if (!quiz || activeRunRef.current !== runId) return;
    const q = quiz.questions[idx];
    if (!q) return;

    setPhase('listening');
    setStatusMessage('Listening… say "Option A", "Option B", "Repeat", "Explain why", or "Stop".');

    startRecording(
      async (transcript) => {
        if (activeRunRef.current !== runId) return;
        setLastHeard(transcript);
        const lower = transcript.toLowerCase();

        if (/\b(stop|pause|quit|exit|cancel)\b/.test(lower)) {
          stopAll();
          return;
        }
        if (/\b(repeat|again|pardon|re-read)\b/.test(lower)) {
          await askQuestionAndListen(runId, idx);
          return;
        }
        if (/\b(summary|lesson|notes)\b/.test(lower)) {
          setPhase('reading_summary');
          await speakTextAsync(lessonSummary || lessonTitle, { rate: 0.96 });
          if (activeRunRef.current === runId) await askQuestionAndListen(runId, idx);
          return;
        }
        if (/\b(explain|hint|why|help)\b/.test(lower)) {
          const hint = lessonSummary
            ? `From the lesson notes: ${lessonSummary.slice(0, 260)}`
            : `Think about the main concepts covered in ${lessonTitle}.`;
          setStatusMessage('Explaining lesson context…');
          await speakTextAsync(hint, { rate: 0.96 });
          if (activeRunRef.current === runId) listenForQuestionCommand(runId, idx);
          return;
        }
        if (/\b(previous|back)\b/.test(lower) && idx > 0) {
          await askQuestionAndListen(runId, idx - 1);
          return;
        }
        if (/\b(next\s+chapter|next\s+lesson)\b/.test(lower) && hasNextLesson) {
          stopAll();
          onNextLesson();
          return;
        }

        const optIdx = parseOptionIndex(transcript, q.answers);
        if (optIdx !== null && q.answers[optIdx]) {
          const chosen = q.answers[optIdx];
          const letter = String.fromCharCode(65 + optIdx);
          selectAnswer(q.id, chosen.id);
          selectedRef.current = { ...selectedRef.current, [q.id]: chosen.id };
          setStatusMessage(`Selected Option ${letter}: ${chosen.answer_text}`);
          await speakTextAsync(`Selected Option ${letter}.`, { rate: 1.05 });
          if (activeRunRef.current !== runId) return;

          if (idx + 1 < quiz.questions.length) {
            await askQuestionAndListen(runId, idx + 1);
          } else {
            await gradeAndSpeakResults(runId);
          }
          return;
        }

        setStatusMessage(`Heard "${transcript}". Say Option A, B, or C, or Repeat.`);
        await speakTextAsync('Please say Option A, Option B, Option C, or Repeat.', { rate: 1.0 });
        if (activeRunRef.current === runId) listenForQuestionCommand(runId, idx);
      },
      async (errMsg) => {
        if (activeRunRef.current !== runId) return;
        setPhase('idle');
        setStatusMessage(errMsg);
        toast({ title: 'Voice Input', description: errMsg });
      },
      false
    );
  };

  const gradeAndSpeakResults = async (runId: number) => {
    if (!quiz || activeRunRef.current !== runId) return;
    setPhase('grading');
    setStatusMessage('Grading your voice answers…');

    const result: any = await submitQuiz();
    if (activeRunRef.current !== runId) return;

    if (result.error) {
      setPhase('idle');
      setStatusMessage(result.error);
      await speakTextAsync(result.error);
      return;
    }

    setPhase('graded');
    onCompleteLesson(Boolean(result.passed));

    const scoreMsg = `Quiz complete! You scored ${result.score} out of ${result.maxScore}. ${
      result.passed
        ? `Congratulations, you passed${result.xpAwarded ? ` and earned ${result.xpAwarded} X P` : ''}!`
        : `You need ${quiz.passing_score} percent to pass.`
    }`;

    const fbList: any[] = result.feedback || feedback || [];
    const explanations = fbList
      .slice(0, 4)
      .map((fb, i) => `Question ${i + 1} was ${fb.isCorrect ? 'correct' : 'incorrect'}. ${fb.explanation || ''}`)
      .join(' ');

    const followUp = hasNextLesson
      ? 'Say Next Chapter to continue, Explain why to review again, or Retake to try again.'
      : 'Say Explain why to review, or Retake to try again.';

    setStatusMessage(`Score: ${result.score}/${result.maxScore} (${result.passed ? 'Passed' : 'Try Again'})`);
    await speakTextAsync(`${scoreMsg} ${explanations} ${followUp}`, { rate: 0.96 });
    if (activeRunRef.current !== runId) return;

    listenForPostQuizCommand(runId, fbList);
  };

  const listenForPostQuizCommand = (runId: number, fbList: any[]) => {
    if (activeRunRef.current !== runId) return;
    setPhase('listening');
    setStatusMessage('Listening… say "Next chapter", "Explain why", "Retake", or "Stop".');

    startRecording(
      async (transcript) => {
        if (activeRunRef.current !== runId) return;
        setLastHeard(transcript);
        const lower = transcript.toLowerCase();

        if (/\b(stop|pause|exit|done|close)\b/.test(lower)) {
          stopAll();
          return;
        }
        if (/\b(next|continue|chapter|forward)\b/.test(lower) && hasNextLesson) {
          stopAll();
          onNextLesson();
          return;
        }
        if (/\b(retake|retry|again|restart)\b/.test(lower)) {
          resetQuiz();
          selectedRef.current = {};
          await askQuestionAndListen(runId, 0);
          return;
        }
        if (/\b(explain|why|review|feedback)\b/.test(lower)) {
          const text = fbList.length
            ? fbList.map((f, i) => `Question ${i + 1}: ${f.explanation || (f.isCorrect ? 'Correct' : 'Incorrect')}`).join(' ')
            : lessonSummary;
          await speakTextAsync(text, { rate: 0.96 });
          if (activeRunRef.current === runId) listenForPostQuizCommand(runId, fbList);
          return;
        }

        setStatusMessage(`Heard "${transcript}". Say Next chapter, Explain why, or Retake.`);
        await speakTextAsync('Say Next chapter, Explain why, Retake, or Stop.', { rate: 1.0 });
        if (activeRunRef.current === runId) listenForPostQuizCommand(runId, fbList);
      },
      (errMsg) => {
        if (activeRunRef.current !== runId) return;
        setPhase('graded');
        setStatusMessage(errMsg);
      },
      false
    );
  };

  const startHandsFreeStudy = async (skipSummary = false) => {
    const runId = ++activeRunRef.current;
    resetQuiz();
    selectedRef.current = {};
    setLastHeard('');

    if (!skipSummary) {
      setPhase('reading_summary');
      setStatusMessage('Reading lesson summary aloud…');
      const intro = `${moduleTitle ? `${moduleTitle}. ` : ''}Lesson: ${lessonTitle}. ${
        lessonSummary || 'No written summary is available for this lesson.'
      }`;
      const finished = await speakTextAsync(intro, { rate: 0.95 });
      if (activeRunRef.current !== runId || !finished) return;
      if (!autoAdvanceSummary) {
        setPhase('idle');
        setStatusMessage('Summary finished. Click Start Voice Quiz when ready.');
        return;
      }
    }

    if (!quiz || quiz.questions.length === 0) {
      setPhase('idle');
      setStatusMessage('Summary complete. This lesson has no quiz.');
      return;
    }

    await askQuestionAndListen(runId, 0);
  };

  const handleManualOptionTap = async (optIdx: number) => {
    if (!quiz) return;
    const q = quiz.questions[questionIndex];
    if (!q || !q.answers[optIdx]) return;
    const runId = activeRunRef.current;
    stopRecording();
    stopSpeechSynthesis();
    selectAnswer(q.id, q.answers[optIdx].id);
    selectedRef.current = { ...selectedRef.current, [q.id]: q.answers[optIdx].id };
    if (questionIndex + 1 < quiz.questions.length) {
      await askQuestionAndListen(runId, questionIndex + 1);
    } else {
      await gradeAndSpeakResults(runId);
    }
  };

  const activeQuestion = quiz?.questions?.[questionIndex];
  const isActive = phase !== 'idle' && phase !== 'graded';

  return (
    <div
      className="rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-card to-secondary/5 p-5 space-y-4"
      role="region"
      aria-label="Hands-Free Voice Quiz and Audio Study Mode"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-primary text-primary-foreground flex-shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              Hands-Free Audio Study & Voice Quiz
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                Zero-Touch
              </span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">{statusMessage}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isActive ? (
            <>
              <Button
                type="button"
                size="sm"
                onClick={() => startHandsFreeStudy(false)}
                disabled={loading}
                className="gap-1.5"
              >
                <Play className="w-4 h-4" />
                Start Audio + Voice Quiz
              </Button>
              {quiz && quiz.questions.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => startHandsFreeStudy(true)}
                  disabled={loading}
                  className="gap-1.5"
                >
                  <Mic className="w-4 h-4" />
                  Voice Quiz Only
                </Button>
              )}
            </>
          ) : (
            <Button type="button" size="sm" variant="destructive" onClick={stopAll} className="gap-1.5">
              <Square className="w-3.5 h-3.5" />
              Stop Hands-Free
            </Button>
          )}
        </div>
      </div>

      {/* Live Mic / Speech Status */}
      {(isRecording || interimTranscript || lastHeard) && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-background border border-border text-xs">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${isRecording ? 'text-destructive' : 'text-primary'}`}>
            {isRecording ? <Mic className="w-3.5 h-3.5 animate-pulse" /> : <MicOff className="w-3.5 h-3.5" />}
            {isRecording ? 'Listening:' : 'Last heard:'}
          </span>
          <span className="text-foreground">
            {isRecording ? interimTranscript || 'Speak now ("Option A", "Repeat", "Explain why")…' : `"${lastHeard}"`}
          </span>
        </div>
      )}

      {/* Active Question View during Voice Quiz */}
      {activeQuestion && (phase === 'asking_question' || phase === 'listening') && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-card border border-border space-y-3"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Question {questionIndex + 1} of {quiz?.questions.length}
            </span>
            <span>Say &quot;Option A / B / C&quot; • &quot;Repeat&quot; • &quot;Explain why&quot;</span>
          </div>
          <Progress value={((questionIndex + 1) / (quiz?.questions.length || 1)) * 100} className="h-1.5" />
          <p className="font-semibold text-sm">{activeQuestion.question_text}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeQuestion.answers.map((ans, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = selectedAnswers[activeQuestion.id] === ans.id;
              return (
                <button
                  key={ans.id}
                  type="button"
                  onClick={() => handleManualOptionTap(idx)}
                  className={`text-left p-2.5 rounded-lg border text-xs transition-colors ${
                    isSelected ? 'border-primary bg-primary/10 font-medium' : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <span className="font-bold text-primary mr-1.5">Option {letter}:</span>
                  {ans.answer_text}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              onClick={() => {
                const runId = ++activeRunRef.current;
                void askQuestionAndListen(runId, questionIndex);
              }}
            >
              <Volume2 className="w-3.5 h-3.5 mr-1" /> Repeat
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              onClick={async () => {
                const runId = ++activeRunRef.current;
                stopRecording();
                await speakTextAsync(
                  lessonSummary ? `From the lesson: ${lessonSummary.slice(0, 240)}` : lessonTitle
                );
                if (activeRunRef.current === runId) listenForQuestionCommand(runId, questionIndex);
              }}
            >
              <HelpCircle className="w-3.5 h-3.5 mr-1" /> Explain why
            </Button>
          </div>
        </motion.div>
      )}

      {/* Voice Graded Results */}
      {attempt?.completed_at && phase === 'graded' && (
        <div className="p-4 rounded-xl bg-card border border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {attempt.passed ? (
                <CheckCircle2 className="w-5 h-5 text-success" />
              ) : (
                <XCircle className="w-5 h-5 text-destructive" />
              )}
              <span className="font-bold text-sm">
                Voice Quiz Result: {attempt.score} / {attempt.max_score}
              </span>
              {attempt.passed && (
                <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3" /> Passed
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => startHandsFreeStudy(true)}>
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retake
              </Button>
              {hasNextLesson && (
                <Button type="button" size="sm" onClick={onNextLesson}>
                  Next Chapter <SkipForward className="w-3.5 h-3.5 ml-1" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={autoAdvanceSummary}
            onChange={(e) => setAutoAdvanceSummary(e.target.checked)}
            className="rounded border-border"
          />
          Auto-start Voice Quiz right after reading lesson summary
        </label>
        <span>Commands: &quot;Option A/B/C&quot; • &quot;Repeat&quot; • &quot;Explain why&quot; • &quot;Next chapter&quot; • &quot;Stop&quot;</span>
      </div>
    </div>
  );
}
