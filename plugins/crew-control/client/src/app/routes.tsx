import { Navigate, Route, Routes } from 'react-router';
import { PengaturanTracer } from './tracer/PengaturanTracer.js';

export const AppRoutes = () => (
  <Routes>
    <Route path="/pengaturan" element={<PengaturanTracer />} />
    <Route path="*" element={<Navigate to="/pengaturan" replace />} />
  </Routes>
);
