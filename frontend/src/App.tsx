import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { GoalsPage } from './pages/GoalsPage';
import { HabitsPage } from './pages/HabitsPage';
import { HomePage } from './pages/HomePage';
import { TasksPage } from './pages/TasksPage';

export function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/inicio" element={<HomePage />} />
          <Route path="/tarefas" element={<TasksPage />} />
          <Route path="/metas" element={<GoalsPage />} />
          <Route path="/habitos" element={<HabitsPage />} />
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
