import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, RotateCcw, Loader2, Sparkles } from 'lucide-react';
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
    feedback,
    selectedAnswers,
    loading,
    submitting,
    error,
    refetch,
    selectAnswer,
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
    }

    if (onComplete) {
      onComplete(result.passed || false);
    }
  };

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center py-12">
        <span className="sr-only">Loading quiz</span>
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return <div><p role="alert">{error}</p><Button onClick={refetch}>Retry loading quiz</Button></div>;
  }

  if (!quiz || !quiz.questions.length) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No quiz available for this lesson.</p>
      </div>
    );
  }

  if (attempt?.completed_at) {
    const percentage = Math.round((attempt.score / attempt.max_score) * 100);

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <div
          className={`w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center ${
            attempt.passed ? 'bg-success/20' : 'bg-destructive/20'
          }`}
        >
          {attempt.passed ? (
            <Trophy className="w-12 h-12 text-success" />
          ) : (
            <XCircle className="w-12 h-12 text-destructive" />
          )}
        </div>

        <h3 className="text-2xl font-bold mb-2">
          {attempt.passed ? 'Congratulations!' : 'Keep Trying!'}
        </h3>

        <p className="text-muted-foreground mb-4">
          You scored {attempt.score} out of {attempt.max_score} ({percentage}%)
        </p>

        <Progress value={percentage} className="max-w-xs mx-auto mb-6" />

        <p className="text-sm text-muted-foreground mb-6">
          {attempt.passed
            ? 'You passed the quiz! Your progress and XP have been saved.'
            : `You need ${quiz.passing_score}% to pass. Review the lesson and try again.`}
        </p>

        {feedback.length > 0 && (
          <div className="text-left space-y-3 max-w-xl mx-auto mb-6">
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
                    {fb.isCorrect ? 'Correct' : 'Incorrect'} · {idx + 1}. {q.question_text}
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
              <Sparkles className="w-3 h-3" /> +75 XP
            </span>
          </h3>
        </div>
        <span className="text-sm text-muted-foreground">
          {Object.keys(selectedAnswers).length} / {quiz.questions.length} answered
        </span>
      </div>

      {quiz.description && <p className="text-muted-foreground text-sm">{quiz.description}</p>}

      <Progress
        value={(Object.keys(selectedAnswers).length / quiz.questions.length) * 100}
        className="h-2"
      />

      <div className="space-y-6">
        {quiz.questions.map((question, qIndex) => (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: qIndex * 0.08 }}
            className="p-4 bg-muted/50 rounded-lg"
          >
            <fieldset>
            <legend className="font-medium mb-3">
              {qIndex + 1}. {question.question_text}
            </legend>
            <div className="space-y-2">
              {question.answers.map((answer) => {
                const isSelected = selectedAnswers[question.id] === answer.id;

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
                      type="radio"
                      name={`question-${question.id}`}
                      checked={isSelected}
                      onChange={() => selectAnswer(question.id, answer.id)}
                      className="w-4 h-4 text-primary"
                    />
                    <span>{answer.answer_text}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />}
                  </label>
                );
              })}
            </div>
            </fieldset>
          </motion.div>
        ))}
      </div>

      <Button
        onClick={handleSubmit}
        disabled={!isAllAnswered() || submitting}
        className="w-full"
        size="lg"
      >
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
