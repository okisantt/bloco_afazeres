import { Navigate, Route, Routes } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { TasksPage } from './pages/TasksPage';
import { GoalsPage } from './pages/GoalsPage';
import { HabitsPage } from './pages/HabitsPage';

export default function App() {
  return (
    <div className="flex h-full">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/tarefas" replace />} />
          <Route path="/tarefas" element={<TasksPage />} />
          <Route path="/metas" element={<GoalsPage />} />
          <Route path="/habitos" element={<HabitsPage />} />
          <Route path="*" element={<Navigate to="/tarefas" replace />} />
        </Routes>
      </main>
    </div>
  );
}
