import { Navigate, Route, Routes } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';
import { ToastStack } from './components/ToastStack';
import { ToastProvider } from './hooks/useToast';
import { DashboardPage } from './pages/DashboardPage';
import { GoalsPage } from './pages/GoalsPage';
import { HabitsPage } from './pages/HabitsPage';
import { TasksPage } from './pages/TasksPage';

export default function App() {
  return (
    <ToastProvider>
      <div className="flex h-full">
        <Sidebar />
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <Routes>
            <Route path="/" element={<Navigate to="/inicio" replace />} />
            <Route path="/inicio" element={<DashboardPage />} />
            <Route path="/tarefas" element={<TasksPage />} />
            <Route path="/metas" element={<GoalsPage />} />
            <Route path="/habitos" element={<HabitsPage />} />
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Routes>
        </main>
      </div>
      <BottomNav />
      <ToastStack />
    </ToastProvider>
  );
}
