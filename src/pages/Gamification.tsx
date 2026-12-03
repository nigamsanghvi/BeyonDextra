import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Star,
  Zap,
  Target,
  Award,
  TrendingUp,
  Crown,
  Medal,
  Gift,
  Flame,
  Lock,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { userApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const iconMap: Record<string, any> = {
  Star,
  Zap,
  Flame,
  Trophy,
  Award,
  Target,
  Crown,
  Medal,
  Gift,
};

export default function Gamification() {
  const { user, refreshProfile } = useAuth();
  const { settings, updateSetting } = useAccessibility();
  const { toast } = useToast();

  const [data, setData] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [showFullLeaderboard, setShowFullLeaderboard] = useState(false);

  const handleToggleLeaderboardOptOut = async (optOut: boolean) => {
    try {
      const res = await userApi.updateProfile({ leaderboardOptOut: optOut });
      if (res.success) {
        await refreshProfile();
        const lbRes = await userApi.getLeaderboard(20);
        if (lbRes.success) setLeaderboard(lbRes.data || []);
        toast({
          title: optOut ? 'Hidden from Public Leaderboard' : 'Joined Public Leaderboard',
          description: 'Your preference is saved in MongoDB.',
        });
      }
    } catch (err: any) {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    }
  };

  const loadGamification = async () => {
    setLoading(true);
    try {
      const lbRes = await userApi.getLeaderboard(20);
      if (lbRes.success) {
        setLeaderboard(lbRes.data || []);
      }

      if (user) {
        const gamRes = await userApi.getGamification();
        if (gamRes.success) {
          setData(gamRes.data);
        }
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGamification();
  }, [user?.id]);

  const handleRedeem = async (reward: any) => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to redeem rewards.' });
      return;
    }

    setRedeemingId(reward.id);
    try {
      const res = await userApi.redeemReward(reward.id);
      if (res.success) {
        toast({ title: 'Reward Redeemed!', description: res.message });
        await loadGamification();
        await refreshProfile();
      }
    } catch (err: any) {
      toast({ title: 'Redemption Failed', description: err.message, variant: 'destructive' });
    } finally {
      setRedeemingId(null);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const userStats = data?.stats || {
    level: 1,
    xp: 0,
    xpToNextLevel: 250,
    streak: 1,
    totalBadges: 0,
    rank: leaderboard.length || 1,
  };
  const xpProgress = Math.min(100, Math.round((userStats.xp / Math.max(1, userStats.xpToNextLevel)) * 100));
  const badges = data?.badges || [];
  const dailyChallenges = data?.dailyChallenges || [];
  const rewards = data?.rewards || [];

  return (
    <Layout>
      <div className="min-h-screen bg-muted/30 py-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl font-bold text-foreground mb-4">Your Learning Journey</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Earn XP from lessons, quizzes, and community contributions — unlock badges and redeem rewards
            </p>
            <div className="mt-6 max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-6 bg-card border border-border rounded-xl px-5 py-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Switch
                  id="gam-reduce-motion"
                  checked={settings.reduceMotion}
                  onCheckedChange={(val) => updateSetting('reduceMotion', val)}
                />
                <label htmlFor="gam-reduce-motion" className="cursor-pointer">
                  Disable Distracting Animations
                </label>
              </div>
              {user && (
                <div className="flex items-center gap-2.5">
                  <Switch
                    id="gam-opt-out"
                    checked={Boolean(user.leaderboardOptOut)}
                    onCheckedChange={handleToggleLeaderboardOptOut}
                  />
                  <label htmlFor="gam-opt-out" className="cursor-pointer">
                    Private Mode (Opt out of Leaderboard)
                  </label>
                </div>
              )}
            </div>
            {!user && (
              <div className="mt-4">
                <Button asChild>
                  <Link to="/login">Sign in to track your XP & badges</Link>
                </Button>
              </div>
            )}
          </motion.div>

          {/* User Stats Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-2xl p-8 mb-8 border border-primary/20"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Level & XP */}
              <div className="text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-3 mb-3">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                    <span className="text-2xl font-bold text-primary-foreground">{userStats.level}</span>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Level</p>
                    <p className="font-semibold text-lg">
                      {userStats.level >= 15 ? 'Accessibility Master' : userStats.level >= 8 ? 'Rising Star' : 'Explorer'}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>{userStats.xp.toLocaleString()} XP</span>
                    <span>{userStats.xpToNextLevel.toLocaleString()} XP</span>
                  </div>
                  <Progress value={xpProgress} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {Math.max(0, userStats.xpToNextLevel - userStats.xp)} XP to next level
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center justify-center gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-warning">
                    <Flame className="w-5 h-5" />
                    <span className="text-2xl font-bold">{userStats.streak}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Day Streak</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-accent">
                    <Trophy className="w-5 h-5" />
                    <span className="text-2xl font-bold">{userStats.totalBadges}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Badges</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <TrendingUp className="w-5 h-5" />
                    <span className="text-2xl font-bold">#{userStats.rank}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Global Rank</p>
                </div>
              </div>

              {/* Daily Challenges */}
              <div className="md:col-span-2">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Daily Challenges
                </h3>
                {dailyChallenges.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sign in to view your daily challenges.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dailyChallenges.map((challenge: any) => (
                      <div
                        key={challenge.id}
                        className={`p-3 rounded-lg border ${
                          challenge.completed ? 'bg-success/10 border-success/30' : 'bg-card border-border'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {challenge.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border-2 border-muted-foreground flex-shrink-0" />
                          )}
                          <span className="text-sm font-medium">{challenge.title}</span>
                        </div>
                        <p className="text-xs text-primary mt-1">
                          +{challenge.xp} XP ({challenge.current}/{challenge.target})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Badges Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2"
            >
              <div className="bg-card rounded-xl p-6 border border-border">
                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <Award className="w-6 h-6 text-primary" />
                  Badges & Achievements
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {badges.map((badge: any) => {
                    const IconComp = iconMap[badge.icon] || Star;
                    return (
                      <div
                        key={badge.id}
                        className={`relative p-4 rounded-xl text-center transition-all ${
                          badge.earned
                            ? 'bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/30'
                            : 'bg-muted/50 border border-border opacity-70'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center ${
                            badge.earned ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {badge.earned ? <IconComp className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                        </div>
                        <p className="font-medium text-sm">{badge.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">{badge.description}</p>
                        {badge.earned ? (
                          <p className="text-xs text-primary mt-2">
                            Earned {badge.earnedAt ? new Date(badge.earnedAt).toLocaleDateString() : ''}
                          </p>
                        ) : (
                          <div className="mt-2">
                            <Progress value={badge.progress || 0} className="h-1" />
                            <p className="text-xs text-muted-foreground mt-1">{badge.progress || 0}%</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Leaderboard */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="bg-card rounded-xl p-6 border border-border">
                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <Crown className="w-6 h-6 text-warning" />
                  Live Leaderboard
                </h2>
                <div className="space-y-3">
                  {leaderboard.slice(0, 5).map((entry) => {
                    const isCurrentUser = user && entry._id === user.id;
                    return (
                      <div
                        key={entry._id || entry.rank}
                        className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                          isCurrentUser ? 'bg-primary/10 border border-primary/30' : 'hover:bg-muted/50'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                            entry.rank === 1
                              ? 'bg-warning text-warning-foreground'
                              : entry.rank === 2
                              ? 'bg-muted-foreground text-background'
                              : entry.rank === 3
                              ? 'bg-accent text-accent-foreground'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {entry.rank}
                        </div>
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                          {entry.avatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium text-sm truncate ${isCurrentUser ? 'text-primary' : ''}`}>
                            {entry.name} {isCurrentUser ? '(You)' : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">Level {entry.level}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">{entry.xp.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">XP</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  className="w-full mt-4"
                  onClick={() => setShowFullLeaderboard(true)}
                >
                  View Full Leaderboard ({leaderboard.length})
                </Button>
              </div>
            </motion.div>
          </div>

          {/* Rewards Shop */}
          {rewards.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-8"
            >
              <div className="bg-card rounded-xl p-6 border border-border">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Gift className="w-6 h-6 text-primary" />
                    Rewards Shop
                  </h2>
                  <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full">
                    <Zap className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-primary">{userStats.xp.toLocaleString()} XP</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {rewards.map((reward: any) => {
                    const IconComp = iconMap[reward.icon] || Gift;
                    const canAfford = userStats.xp >= reward.cost;
                    return (
                      <div
                        key={reward.id}
                        className="p-4 bg-muted/50 rounded-xl border border-border hover:border-primary/30 transition-colors flex flex-col justify-between"
                      >
                        <div>
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                            <IconComp className="w-6 h-6 text-primary" />
                          </div>
                          <p className="font-medium">{reward.name}</p>
                          <p className="text-xs text-muted-foreground mt-1">{reward.description}</p>
                        </div>
                        <div className="flex items-center justify-between mt-4">
                          <span className="text-sm text-primary font-semibold">{reward.cost} XP</span>
                          {reward.redeemed ? (
                            <span className="text-xs text-success font-medium flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Redeemed
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant={canAfford ? 'default' : 'outline'}
                              disabled={!canAfford || redeemingId === reward.id}
                              onClick={() => handleRedeem(reward)}
                            >
                              {redeemingId === reward.id ? 'Redeeming...' : 'Redeem'}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Full Leaderboard Modal */}
      <AnimatePresence>
        {showFullLeaderboard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6 relative"
            >
              <button
                onClick={() => setShowFullLeaderboard(false)}
                className="absolute right-4 top-4 p-2 rounded-lg hover:bg-muted"
                aria-label="Close leaderboard"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold font-display mb-4 flex items-center gap-2">
                <Crown className="w-5 h-5 text-warning" />
                Full Community Leaderboard
              </h2>
              <div className="space-y-2">
                {leaderboard.map((entry) => {
                  const isCurrentUser = user && entry._id === user.id;
                  return (
                    <div
                      key={entry._id || entry.rank}
                      className={`flex items-center gap-3 p-3 rounded-lg ${
                        isCurrentUser ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'
                      }`}
                    >
                      <span className="w-7 text-center font-bold text-sm">#{entry.rank}</span>
                      <span className="text-xl">{entry.avatar}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {entry.name} {isCurrentUser ? '(You)' : ''}
                        </p>
                        <p className="text-xs text-muted-foreground capitalize">
                          Level {entry.level} • {entry.streak}d streak
                        </p>
                      </div>
                      <span className="font-semibold text-sm">{entry.xp.toLocaleString()} XP</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
