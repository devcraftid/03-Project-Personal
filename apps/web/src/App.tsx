import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { SyncProvider } from '@/contexts/SyncContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ActivityPage } from '@/pages/ActivityPage';
import { ArchivePage } from '@/pages/ArchivePage';
import { AuthPage } from '@/pages/AuthPage';
import { BackupPage } from '@/pages/BackupPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { FinancePage } from '@/pages/FinancePage';
import { FollowUpsPage } from '@/pages/FollowUpsPage';
import { GoalsHabitsPage } from '@/pages/GoalsHabitsPage';
import { NotesPage } from '@/pages/NotesPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { RemindersPage } from '@/pages/RemindersPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TasksPage } from '@/pages/TasksPage';
import { WaitingPage } from '@/pages/WaitingPage';
import { AcademicAdvisingPage } from '@/pages/academic/AcademicAdvisingPage';
import { AcademicAssignmentsPage } from '@/pages/academic/AcademicAssignmentsPage';
import { AcademicDashboardPage } from '@/pages/academic/AcademicDashboardPage';
import { AcademicExamsPage } from '@/pages/academic/AcademicExamsPage';
import { AcademicMaterialsPage } from '@/pages/academic/AcademicMaterialsPage';
import { AcademicSchedulePage } from '@/pages/academic/AcademicSchedulePage';
import { AdministrationGraduationPage } from '@/pages/academic/AdministrationGraduationPage';
import { CoursesPage } from '@/pages/academic/CoursesPage';
import { GradesGpaPage } from '@/pages/academic/GradesGpaPage';
import { KrsKhsPage } from '@/pages/academic/KrsKhsPage';
import { ScholarshipsAchievementsPage } from '@/pages/academic/ScholarshipsAchievementsPage';
import { StudentProfilePage } from '@/pages/academic/StudentProfilePage';
import { ThesisPage } from '@/pages/academic/ThesisPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground pt-safe pb-safe">
        Memuat MyLife...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <SyncProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/goals" element={<GoalsHabitsPage />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/waiting" element={<WaitingPage />} />
          <Route path="/follow-ups" element={<FollowUpsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/backup" element={<BackupPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/academic" element={<AcademicDashboardPage />} />
          <Route path="/academic/profile" element={<StudentProfilePage />} />
          <Route path="/academic/courses" element={<CoursesPage />} />
          <Route path="/academic/schedule" element={<AcademicSchedulePage />} />
          <Route path="/academic/assignments" element={<AcademicAssignmentsPage />} />
          <Route path="/academic/exams" element={<AcademicExamsPage />} />
          <Route path="/academic/grades" element={<GradesGpaPage />} />
          <Route path="/academic/krs-khs" element={<KrsKhsPage />} />
          <Route path="/academic/advising" element={<AcademicAdvisingPage />} />
          <Route path="/academic/folders" element={<ThesisPage />} />
          <Route path="/academic/thesis" element={<ThesisPage />} />
          <Route path="/academic/scholarships" element={<ScholarshipsAchievementsPage />} />
          <Route path="/academic/materials" element={<AcademicMaterialsPage />} />
          <Route path="/academic/administration" element={<AdministrationGraduationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SyncProvider>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
export default App;
