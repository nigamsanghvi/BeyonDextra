import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { authApi } from '@/services/api';

export type AppRole = 'admin' | 'instructor' | 'learner';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  avatar?: string;
  bio?: string;
  phone?: string;
  location?: string;
  xp?: number;
  level?: number;
  streak?: number;
  badges?: any[];
  careerInterests?: string[];
  skillLevel?: string;
  leaderboardOptOut?: boolean;
  twoFactorEnabled?: boolean;
  notificationsEnabled?: boolean;
  createdAt?: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  location: string | null;
  xp: number;
  level: number;
  streak_days: number;
}

interface AuthContextType {
  user: AppUser | null;
  session: { access_token: string } | null;
  profile: Profile | null;
  role: AppRole;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  completeGoogleLogin: (code: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  register: (name: string, email: string, password: string, role?: 'learner' | 'instructor') => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapUserToState(u: any) {
  const id = u._id || u.id;
  const appUser: AppUser = {
    id,
    name: u.name,
    email: u.email,
    role: u.role || 'learner',
    avatar: u.avatar,
    bio: u.bio,
    phone: u.phone,
    location: u.location,
    xp: u.xp || 0,
    level: u.level || 1,
    streak: u.streak || 1,
    badges: u.badges || [],
    careerInterests: u.careerInterests || [],
    skillLevel: u.skillLevel || 'beginner',
    leaderboardOptOut: Boolean(u.leaderboardOptOut),
    twoFactorEnabled: u.twoFactorEnabled,
    notificationsEnabled: u.notificationsEnabled,
    createdAt: u.createdAt,
  };

  const profile: Profile = {
    id,
    user_id: id,
    full_name: u.name,
    avatar_url: u.avatar || null,
    bio: u.bio || null,
    phone: u.phone || null,
    location: u.location || null,
    xp: u.xp || 0,
    level: u.level || 1,
    streak_days: u.streak || 1,
  };

  if (u.accessibilitySettings) {
    window.dispatchEvent(new CustomEvent('beyondextra-sync-accessibility', { detail: u.accessibilitySettings }));
  }

  return { appUser, profile };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<{ access_token: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole>('learner');
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const syncUserFromToken = async () => {
    const token = localStorage.getItem('beyondextra_token');
    if (!token) {
      setUser(null);
      setSession(null);
      setProfile(null);
      setRole('learner');
      setIsLoading(false);
      return;
    }

    try {
      const res = await authApi.getMe();
      if (res.success && res.data) {
        const { appUser, profile: mappedProfile } = mapUserToState(res.data);
        setUser(appUser);
        setSession({ access_token: token });
        setRole(appUser.role);
        setProfile(mappedProfile);
      }
    } catch {
      localStorage.removeItem('beyondextra_token');
      setUser(null);
      setSession(null);
      setProfile(null);
      setRole('learner');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    syncUserFromToken();

    const handleExpired = () => {
      setUser(null);
      setSession(null);
      setProfile(null);
      setRole('learner');
      toast({
        title: 'Session Expired',
        description: 'Your session was reset after a database update. Please sign in again.',
        variant: 'destructive',
      });
    };

    window.addEventListener('beyondextra-auth-expired', handleExpired);
    return () => window.removeEventListener('beyondextra-auth-expired', handleExpired);
  }, []);

  const applyAuthSession = (data: any) => {
    const token = data.token;
    if (token) {
      localStorage.setItem('beyondextra_token', token);
    }
    const { appUser, profile: mappedProfile } = mapUserToState(data);
    setUser(appUser);
    setSession({ access_token: token });
    setRole(appUser.role);
    setProfile(mappedProfile);
    return appUser;
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await authApi.login({ email, password });
      if (res.success && res.data) {
        const appUser = applyAuthSession(res.data);

        toast({
          title: 'Welcome back!',
          description: `Logged in as ${appUser.name} (${appUser.role}).`,
        });

        return { error: null };
      }
      throw new Error(res.message || 'Login failed');
    } catch (error: any) {
      toast({
        title: 'Login Failed',
        description: error.message || 'Invalid email or password',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const completeGoogleLogin = async (code: string) => {
    try {
      const res = await authApi.exchangeGoogleCode(code);
      if (res.success && res.data) {
        const appUser = applyAuthSession(res.data);
        toast({
          title: 'Signed in with Google!',
          description: `Welcome, ${appUser.name}.`,
        });
        return { error: null };
      }
      throw new Error(res.message || 'Google sign-in failed');
    } catch (error: any) {
      toast({
        title: 'Google Sign-In Failed',
        description: error.message || 'Could not complete Google authentication',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const logout = async () => {
    localStorage.removeItem('beyondextra_token');
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole('learner');

    toast({
      title: 'Signed out',
      description: 'You have been successfully logged out.',
    });
  };

  const register = async (name: string, email: string, password: string, selectedRole?: 'learner' | 'instructor') => {
    try {
      const res = await authApi.register({ name, email, password, role: selectedRole });
      if (res.success && res.data) {
        applyAuthSession(res.data);

        toast({
          title: 'Account Created!',
          description: 'Welcome to BeyonDextra! Your learning journey begins now.',
        });

        return { error: null };
      }
      throw new Error(res.message || 'Registration failed');
    } catch (error: any) {
      toast({
        title: 'Registration Failed',
        description: error.message || 'Failed to create account',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const refreshProfile = async () => {
    await syncUserFromToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        isLoading,
        isAuthenticated: !!user,
        login,
        completeGoogleLogin,
        logout,
        register,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
