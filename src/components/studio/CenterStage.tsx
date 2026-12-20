import { CertificateCanvasEditor } from './CertificateCanvasEditor';
import { LivePreviewToolbar } from './LivePreviewToolbar';

export function CenterStage() {
  return (
    <section
      aria-label="Kanvas pratinjau sertifikat"
      className="flex-1 flex flex-col min-w-0 min-h-0 h-full"
    >
      <LivePreviewToolbar />
      <CertificateCanvasEditor />
    </section>
  );
}
