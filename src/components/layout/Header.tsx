import React, { useState } from 'react';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { useVoice } from '@/hooks/useVoice';
import { useToast } from '@/hooks/use-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, Settings, LogOut, ChevronDown, Trophy, Shield, LayoutDashboard, GraduationCap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { AccessibilityToggle } from '@/components/accessibility/AccessibilityToggle';
import { LanguageSelector } from '@/components/language/LanguageSelector';
import { Logo } from '@/components/brand/Logo';

function VoiceNavigation({ links }: { links: { href: string; label: string }[] }) {
  const { isRecording, isProcessing, interimTranscript, startRecording, stopRecording } = useVoice();
  const navigate = useNavigate();
  const { toast } = useToast();
  const allTargets = [
    ...links,
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/profile', label: 'Profile' },
    { href: '/gamification', label: 'Leaderboard Rewards' },
    { href: '/settings', label: 'Settings' },
  ];
  const destinations = links.map((link) => link.label).join(', ');
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

  function listen() {
    toast({ title: 'Listening — say a page name (e.g. "Courses" or "AI Chat")', description: destinations });
    startRecording(
      (text) => {
        const spoken = normalize(text);
        const matched =
          allTargets.find((item) => normalize(item.label) === spoken) ||
          allTargets.find((item) =>
            normalize(item.label)
              .split(/\s+/)
              .some((word) => word.length > 2 && spoken.includes(word))
          ) ||
          allTargets.find((item) => item.href !== '/' && spoken.includes(item.href.replace('/', '')));

        if (matched) {
          toast({ title: `Navigating to ${matched.label}` });
          navigate(matched.href);
        } else {
          toast({ title: `Heard "${text}" — page unrecognized`, description: destinations });
        }
      },
      (message) => toast({ title: 'Voice Navigation', description: message }),
      false
    );
  }

  return (
    <Button variant={isRecording ? 'destructive' : 'outline'} disabled={isProcessing} onClick={isRecording ? stopRecording : listen}>
      {isRecording ? (interimTranscript ? `Stop ("${interimTranscript.slice(0, 18)}")` : 'Listening…') : 'Voice navigation'}
    </Button>
  );
}

export function Header() {
  const { settings } = useAccessibility();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, profile, role, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const navLinks = [
    { href: '/', label: t('nav.home', 'Home') },
    { href: '/features', label: t('nav.features', 'Features') },
    { href: '/courses', label: t('nav.courses', 'Courses') },
    { href: '/careers', label: t('nav.careers', 'Careers & Skills') },
    { href: '/community', label: t('nav.community', 'Community') },
    { href: '/ai-chat', label: t('nav.aiChat', 'AI Chat') },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass" role="banner">
      <nav
        className="container mx-auto px-4 sm:px-6 lg:px-8"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between h-16 lg:h-20">
          <Link
            to="/"
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
            aria-label="BeyonDextra - Home"
          >
            <Logo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="nav-link"
                aria-current={location.pathname === link.href ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <LanguageSelector />
            </div>

            {settings.speechToText && <VoiceNavigation links={navLinks} />}
            <AccessibilityToggle />

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted transition-colors"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="User menu"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm">
                    {user?.avatar || <User className="w-4 h-4 text-primary" aria-hidden="true" />}
                  </div>
                  <span className="hidden md:block font-medium">{profile?.full_name || user?.email}</span>
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 mt-2 w-60 bg-card rounded-xl shadow-lg border border-border overflow-hidden"
                      role="menu"
                    >
                      <div className="p-3 border-b border-border">
                        <p className="font-medium">{profile?.full_name || 'User'}</p>
                        <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="badge-primary text-xs capitalize">{role}</span>
                          <span className="text-xs text-primary font-semibold">{user?.xp || 0} XP</span>
                        </div>
                      </div>
                      <div className="p-2">
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                          Dashboard
                        </Link>
                        <Link
                          to="/profile"
                          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <User className="w-4 h-4" aria-hidden="true" />
                          Profile & Certificates
                        </Link>
                        <Link
                          to="/gamification"
                          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Trophy className="w-4 h-4" aria-hidden="true" />
                          Rewards & Leaderboard
                        </Link>
                        {(role === 'instructor' || role === 'admin') && (
                          <Link
                            to="/instructor"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors text-primary"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <GraduationCap className="w-4 h-4" aria-hidden="true" />
                            Instructor Studio
                          </Link>
                        )}
                        {role === 'admin' && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors text-primary"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <Shield className="w-4 h-4" aria-hidden="true" />
                            Admin Panel
                          </Link>
                        )}
                        <Link
                          to="/settings"
                          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Settings className="w-4 h-4" aria-hidden="true" />
                          Settings
                        </Link>
                        <button
                          onClick={() => {
                            logout();
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors w-full text-left text-destructive"
                          role="menuitem"
                        >
                          <LogOut className="w-4 h-4" aria-hidden="true" />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" asChild>
                  <Link to="/login">{t('nav.signIn', 'Sign In')}</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">{t('nav.getStarted', 'Get Started')}</Link>
                </Button>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Menu className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-border"
            >
              <div className="py-4 space-y-1">
                  <div className="sm:hidden px-4"><LanguageSelector /></div>
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors font-medium"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={location.pathname === link.href ? 'page' : undefined}
                  >
                    {link.label}
                  </Link>
                ))}
                {!isAuthenticated && (
                  <div className="pt-4 px-4 flex flex-col gap-2">
                    <Button variant="outline" asChild className="w-full">
                      <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                        {t('nav.signIn', 'Sign In')}
                      </Link>
                    </Button>
                    <Button asChild className="w-full">
                      <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                        {t('nav.getStarted', 'Get Started')}
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
