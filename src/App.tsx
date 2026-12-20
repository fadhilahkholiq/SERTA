import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';

const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const DemoPage = lazy(() =>
  import('./pages/DemoPage').then((m) => ({ default: m.DemoPage }))
);
const VerifyPage = lazy(() =>
  import('./pages/VerifyPage').then((m) => ({ default: m.VerifyPage }))
);
const GuidePage = lazy(() =>
  import('./pages/GuidePage').then((m) => ({ default: m.GuidePage }))
);

function RouteFallback() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-lg">
      <div className="rounded-md border border-hairline bg-surface-subtle px-2xl py-lg text-body-sm text-body-mid">
        Memuat halaman...
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/panduan" element={<GuidePage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
