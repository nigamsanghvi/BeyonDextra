import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/brand/Logo';
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  
  const { login, completeGoogleLogin, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const requested = location.state?.returnTo;
  const destination = typeof requested === 'string' && /^\/courses(?:[/?]|$)/.test(requested) ? requested : '/dashboard';
  const handledOAuthRef = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthCode = params.get('oauthCode');
    const oauthError = params.get('oauthError');
    const returnTo = params.get('returnTo');
    const safeReturnTo = typeof returnTo === 'string' && /^\/[a-zA-Z0-9/_-]*$/.test(returnTo) ? returnTo : destination;

    if (oauthError) {
      toast({
        title: 'Google Sign-In Failed',
        description: oauthError,
        variant: 'destructive',
      });
      navigate('/login', { replace: true });
      return;
    }

    if (oauthCode && handledOAuthRef.current !== oauthCode) {
      handledOAuthRef.current = oauthCode;
      setIsSubmitting(true);
      completeGoogleLogin(oauthCode).then(({ error }) => {
        setIsSubmitting(false);
        if (!error) {
          navigate(safeReturnTo, { replace: true });
        } else {
          navigate('/login', { replace: true });
        }
      });
    }
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, destination]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate input
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === 'email') fieldErrors.email = err.message;
        if (err.path[0] === 'password') fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    const { error } = await login(email, password);
    setIsSubmitting(false);

    if (!error) {
      navigate(destination, { replace: true });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="w-full max-w-md"
        >
          <Link to="/" className="inline-block mb-8">
            <Logo size="md" />
          </Link>
          <h1 className="text-3xl font-display font-bold mb-2">Welcome Back</h1>
          <p className="text-muted-foreground mb-8">Sign in to continue your learning journey.</p>

          <div className="mb-6">
            <GoogleAuthButton returnTo={destination} disabled={isSubmitting} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="you@example.com" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className={`pl-10 ${errors.email ? 'border-destructive' : ''}`}
                  required 
                  disabled={isSubmitting}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-destructive text-sm mt-1">{errors.email}</p>
              )}
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input 
                  id="password" 
                  type={showPassword ? 'text' : 'password'} 
                  placeholder="••••••••" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  className={`pl-10 pr-10 ${errors.password ? 'border-destructive' : ''}`}
                  required 
                  disabled={isSubmitting}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)} 
                  className="absolute right-3 top-1/2 -translate-y-1/2" 
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isSubmitting}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Eye className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-destructive text-sm mt-1">{errors.password}</p>
              )}
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </form>
          
          <p className="text-center mt-8 text-muted-foreground">
            Don't have an account?{' '}
            <Link state={location.state} to="/register" className="text-primary hover:underline">
              Sign up free
            </Link>
          </p>

          <div className="mt-6 p-4 rounded-xl bg-muted/50 border border-border">
            <p className="text-xs font-medium text-muted-foreground mb-2 text-center">
              Quick Demo Logins (password: password123)
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail('learner@beyondextra.com');
                  setPassword('password123');
                }}
              >
                Learner
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail('instructor@beyondextra.com');
                  setPassword('password123');
                }}
              >
                Instructor
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmail('admin@beyondextra.com');
                  setPassword('password123');
                }}
              >
                Admin
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
      <div className="hidden lg:block lg:w-1/2 bg-gradient-to-br from-primary to-secondary p-12 text-primary-foreground">
        <div className="h-full flex flex-col justify-center max-w-lg">
          <h2 className="text-4xl font-display font-bold mb-6">Learn Without Limits</h2>
          <p className="text-primary-foreground/80 text-lg">
            Access 500+ courses designed for every ability. Your personalized, accessible learning journey awaits.
          </p>
        </div>
      </div>
    </div>
  );
}
