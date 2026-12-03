import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { AccessibilityProvider } from "@/contexts/AccessibilityContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import About from "./pages/About";
import Features from "./pages/Features";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import LessonPlayer from "./pages/LessonPlayer";
import Dashboard from "./pages/Dashboard";
import Community from "./pages/Community";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Gamification from "./pages/Gamification";
import Admin from "./pages/Admin";
import InstructorDashboard from "./pages/InstructorDashboard";
import CareersPage from "./pages/Careers";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AIChat from "./pages/AIChat";
import ResourcePage from "./pages/ResourcePage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RequireAccount() {
  const { isLoading, isAuthenticated } = useAuth();
  const location = useLocation();
  if (isLoading) return <p role="status">Checking your session…</p>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;
  return <Outlet />;
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AccessibilityProvider>
        <AuthProvider>
          <LanguageProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/features" element={<Features />} />
                  <Route element={<RequireAccount />}>
                    <Route path="/courses" element={<Courses />} />
                    <Route path="/courses/:courseId" element={<CourseDetail />} />
                    <Route path="/courses/:courseId/lessons/:lessonId" element={<LessonPlayer />} />
                    <Route path="/instructor" element={<InstructorDashboard />} />
                  </Route>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/community" element={<Community />} />
                  <Route path="/gamification" element={<Gamification />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/ai-chat" element={<AIChat />} />

                  {/* Career & Info Routes */}
                  <Route path="/pricing" element={<ResourcePage pageKey="pricing" />} />
                  <Route path="/careers" element={<CareersPage />} />
                  <Route path="/blog" element={<ResourcePage pageKey="blog" />} />
                  <Route path="/contact" element={<ResourcePage pageKey="contact" />} />
                  <Route path="/accessibility" element={<ResourcePage pageKey="accessibility" />} />
                  <Route path="/wcag" element={<ResourcePage pageKey="wcag" />} />
                  <Route path="/assistive-tech" element={<ResourcePage pageKey="assistive-tech" />} />
                  <Route path="/accommodations" element={<ResourcePage pageKey="accommodations" />} />
                  <Route path="/privacy" element={<ResourcePage pageKey="privacy" />} />
                  <Route path="/terms" element={<ResourcePage pageKey="terms" />} />
                  <Route path="/cookies" element={<ResourcePage pageKey="cookies" />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </LanguageProvider>
        </AuthProvider>
      </AccessibilityProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
