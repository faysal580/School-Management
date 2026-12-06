import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentAdd from './pages/StudentAdd';
import StudentBulk from './pages/StudentBulk';
import Teachers from './pages/Teachers';
import Attendance from './pages/Attendance';
import TeacherForm from './pages/TeacherForm';

export default function App() {
  const { session, loading, tenant, t, signOut } = useApp();

  if (loading) {
    return <div className="flex h-full items-center justify-center text-slate-500">…</div>;
  }
  if (!session) return <Login />;

  if (!tenant) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="max-w-md text-slate-700">{t('noAccess')}</p>
        <p className="text-xs text-slate-500">User ID: {session.user.id}</p>
        <button className="btn btn-ghost" onClick={signOut}>{t('logout')}</button>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/new" element={<StudentAdd />} />
          <Route path="students/bulk" element={<StudentBulk />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="teachers/new" element={<TeacherForm />} />
          <Route path="teachers/:id/edit" element={<TeacherForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
