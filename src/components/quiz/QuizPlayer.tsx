import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, RotateCcw, Loader2, Sparkles, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useQuiz } from '@/hooks/useQuiz';
import { useToast } from '@/hooks/use-toast';

interface QuizPlayerProps {
  courseId: string;
  lessonId: string;
  onComplete?: (passed: boolean) => void;
}

export function QuizPlayer({ courseId, lessonId, onComplete }: QuizPlayerProps) {
  const { toast } = useToast();
  const {
    quiz,
    attempt,
    attempts,
    feedback,
    selectedAnswers,
    answeredCount,
    loading,
    submitting,
    selectAnswer,
    toggleMultiAnswer,
    submitQuiz,
    resetQuiz,
    isAllAnswered,
  } = useQuiz(courseId, lessonId);

  const handleSubmit = async () => {
    const result = await submitQuiz();
    if (result.error) {
      toast({
        title: 'Cannot Submit Quiz',
        description: result.error,
        variant: 'destructive',
      });
      return;
    }

    if (result.passed && result.xpAwarded) {
      toast({
        title: 'Quiz Passed!',
        description: `You earned +${result.xpAwarded} XP!`,
      });
    } else if (result.passed) {
      toast({
        title: 'Quiz Passed!',
        description: 'Review score recorded (first-pass XP was already awarded).',
      });
    }

    if (onComplete) {
      onComplete(result.passed || false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12" role="status" aria-label="Loading quiz">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No quiz available for this lesson.</p>
      </div>
    );
  }

  if (attempt?.completed_at) {
    const percentage = Math.round((attempt.score / Math.max(1, attempt.max_score)) * 100);

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-6 space-y-6"
        role="region"
        aria-live="polite"
        aria-label="Quiz results"
      >
        <div>
          <div
            className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${
              attempt.passed ? 'bg-success/20' : 'bg-destructive/20'
            }`}
          >
            {attempt.passed ? (
              <Trophy className="w-10 h-10 text-success" aria-hidden="true" />
            ) : (
              <XCircle className="w-10 h-10 text-destructive" aria-hidden="true" />
            )}
          </div>

          <h3 className="text-2xl font-bold mb-2">
            {attempt.passed ? 'Congratulations!' : 'Keep Trying!'}
          </h3>

          <p className="text-muted-foreground mb-4">
            You scored {attempt.score} out of {attempt.max_score} ({percentage}%)
          </p>

          <Progress value={percentage} className="max-w-xs mx-auto mb-4" />

          <p className="text-sm text-muted-foreground">
            {attempt.passed
              ? 'You passed the quiz! Your progress and attempt history have been saved.'
              : `You need ${quiz.passing_score}% to pass. Review the lesson and try again.`}
          </p>
        </div>

        {feedback.length > 0 && (
          <div className="text-left space-y-3 max-w-xl mx-auto">
            <h4 className="font-semibold text-sm">Question Feedback</h4>
            {quiz.questions.map((q, idx) => {
              const fb = feedback.find((f) => f.questionId === q.id);
              if (!fb) return null;
              return (
                <div
                  key={q.id}
                  className={`p-3 rounded-lg border text-sm ${
                    fb.isCorrect ? 'bg-success/10 border-success/30' : 'bg-destructive/10 border-destructive/30'
                  }`}
                >
                  <p className="font-medium mb-1">
                    {idx + 1}. {q.question_text} — {fb.isCorrect ? 'Correct' : 'Incorrect'}
                  </p>
                  {fb.explanation && <p className="text-muted-foreground text-xs">{fb.explanation}</p>}
                </div>
              );
            })}
          </div>
        )}

        <Button onClick={resetQuiz} variant="outline" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          {attempt.passed ? 'Retake Quiz' : 'Retry Quiz'}
        </Button>

        {attempts.length > 0 && (
          <div className="max-w-xl mx-auto text-left pt-4 border-t border-border">
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-primary" />
              Your Attempt History ({attempts.length})
            </h4>
            <div className="space-y-2">
              {attempts.slice(0, 6).map((a, idx) => {
                const pct = Math.round((a.score / Math.max(1, a.max_score)) * 100);
                return (
                  <div
                    key={a.id || idx}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/40 text-xs"
                  >
                    <span>{a.completed_at ? new Date(a.completed_at).toLocaleString() : 'Attempt'}</span>
                    <span className={a.passed ? 'text-success font-semibold' : 'text-destructive font-semibold'}>
                      {a.score}/{a.max_score} ({pct}%) — {a.passed ? 'Passed' : 'Needs Review'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            {quiz.title}
            <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> +75 XP first pass
            </span>
          </h3>
        </div>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {answeredCount} / {quiz.questions.length} answered
        </span>
      </div>

      {quiz.description && <p className="text-muted-foreground text-sm">{quiz.description}</p>}

      <Progress value={(answeredCount / Math.max(1, quiz.questions.length)) * 100} className="h-2" />

      <div className="space-y-6">
        {quiz.questions.map((question, qIndex) => {
          const isMultiSelect = question.question_type === 'multiple_select';
          const isTrueFalse = question.question_type === 'true_false';
          const selectedArr = Array.isArray(selectedAnswers[question.id])
            ? (selectedAnswers[question.id] as string[])
            : [];

          return (
            <fieldset key={question.id} className="p-4 bg-muted/50 rounded-lg border border-border/60">
              <legend className="font-medium mb-3 flex flex-wrap items-center gap-2">
                <span>
                  {qIndex + 1}. {question.question_text}
                </span>
                <span className="text-[11px] font-normal px-2 py-0.5 rounded bg-background border border-border text-muted-foreground">
                  {isMultiSelect ? 'Select all that apply' : isTrueFalse ? 'True / False' : 'Single choice'}
                </span>
              </legend>
              <div className="space-y-2">
                {question.answers.map((answer) => {
                  const isSelected = isMultiSelect
                    ? selectedArr.includes(answer.id)
                    : selectedAnswers[question.id] === answer.id;

                  return (
                    <label
                      key={answer.id}
                      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-primary/10 border-2 border-primary'
                          : 'bg-background hover:bg-primary/5 border-2 border-transparent'
                      }`}
                    >
                      <input
                        type={isMultiSelect ? 'checkbox' : 'radio'}
                        name={`question-${question.id}`}
                        checked={isSelected}
                        onChange={() =>
                          isMultiSelect
                            ? toggleMultiAnswer(question.id, answer.id)
                            : selectAnswer(question.id, answer.id)
                        }
                        className="w-4 h-4 text-primary"
                      />
                      <span>{answer.answer_text}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" aria-hidden="true" />}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <Button onClick={handleSubmit} disabled={!isAllAnswered() || submitting} className="w-full" size="lg">
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Grading Answers...
          </>
        ) : (
          'Submit Answers'
        )}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        You need {quiz.passing_score}% to pass this quiz
      </p>
    </div>
  );
}
