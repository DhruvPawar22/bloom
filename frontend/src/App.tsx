import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import RegisterPage from "./pages/auth/RegisterPage";
import LoginPage from "./pages/auth/LoginPage";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { AuthProvider } from "./context/AuthContext";
import { DailyLogPage } from "./pages/logging/DailyLogPage";
import { CalendarPage } from "./pages/logging/CalendarPage";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import DashboardPage from "./pages/home/DashboardPage";
import ProfilePage from "./pages/profile/ProfilePage";
import InsightsPage from "./pages/insights/InsightsPage";
import RedirectDailyLog from "./pages/logging/RedirectDailyLog";
import GoogleCallbackPage from "./pages/auth/GoogleCallbackPage";
import AcceptInvitePage from "./pages/sharing/AcceptInvitePage";
import PartnerViewPage from "./pages/sharing/PartnerViewPage";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<GoogleCallbackPage />} />
          <Route path="/accept/:token" element={<AcceptInvitePage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/log/:date" element={<DailyLogPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/partner/:ownerId" element={<PartnerViewPage />} />
            </Route>
          </Route>

          <Route path="/Calender" element={<Navigate to="/calendar" replace />} />
          <Route path="/DailyLog/:date" element={<RedirectDailyLog />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
