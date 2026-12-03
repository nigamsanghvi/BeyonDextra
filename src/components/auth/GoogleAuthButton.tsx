import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface GoogleAuthButtonProps {
  returnTo?: string;
  disabled?: boolean;
  label?: string;
}

export function GoogleAuthButton({
  returnTo = '/dashboard',
  disabled = false,
  label = 'Continue with Google',
}: GoogleAuthButtonProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState<{ configured: boolean; redirectUri: string } | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    authApi
      .getGoogleStatus()
      .then((res) => {
        if (res.success && res.data) {
          setStatus({
            configured: Boolean(res.data.configured),
            redirectUri: res.data.redirectUri,
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleGoogleClick = async () => {
    setRedirecting(true);
    try {
      const latest = status ?? (await authApi.getGoogleStatus().then((r) => r.data).catch(() => null));
      if (latest && !latest.configured) {
        setRedirecting(false);
        toast({
          title: 'Google OAuth Setup Required',
          description: `Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to backend/.env with redirect URI ${latest.redirectUri}.`,
          variant: 'destructive',
        });
        return;
      }
      window.location.href = authApi.getGoogleStartUrl(returnTo);
    } catch {
      setRedirecting(false);
      toast({
        title: 'Google Sign-In Unavailable',
        description: 'Could not reach the authentication server. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full flex items-center justify-center gap-3 font-medium"
        onClick={handleGoogleClick}
        disabled={disabled || redirecting}
      >
        {redirecting ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
        )}
        <span>{redirecting ? 'Connecting to Google...' : label}</span>
      </Button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="flex-shrink mx-3 text-xs uppercase tracking-wider text-muted-foreground">
          or continue with email
        </span>
        <div className="flex-grow border-t border-border" />
      </div>
    </div>
  );
}
