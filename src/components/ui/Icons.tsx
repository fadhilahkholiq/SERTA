import type { ComponentProps } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  Lock,
  Maximize2,
  PenTool,
  Play,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

type IconProps = ComponentProps<typeof Upload>;

function withStroke(
  Icon: typeof Upload
): (props: IconProps) => JSX.Element {
  return function LucideWrapped({ strokeWidth = 1.5, ...props }: IconProps) {
    return <Icon strokeWidth={strokeWidth} {...props} />;
  };
}

export const UploadIcon = withStroke(Upload);
export const DownloadIcon = withStroke(Download);
export const EyeIcon = withStroke(Eye);
export const ChevronLeftIcon = withStroke(ChevronLeft);
export const ChevronRightIcon = withStroke(ChevronRight);
export const ChevronDownIcon = withStroke(ChevronDown);
export const ArrowRightIcon = withStroke(ArrowRight);
export const SearchIcon = withStroke(Search);
export const TrashIcon = withStroke(Trash2);
export const LockIcon = withStroke(Lock);
export const QrIcon = withStroke(QrCode);
export const CloseIcon = withStroke(X);
export const PlusIcon = withStroke(Plus);
export const CheckIcon = withStroke(Check);
export const PlayIcon = withStroke(Play);
export const ShieldCheckIcon = withStroke(ShieldCheck);
export const ShieldAlertIcon = withStroke(ShieldAlert);
export const FileTextIcon = withStroke(FileText);
export const LayersIcon = withStroke(Layers);
export const CameraIcon = withStroke(Camera);
export const CpuIcon = withStroke(Cpu);
export const CheckCircleIcon = withStroke(CheckCircle2);
export const PenToolIcon = withStroke(PenTool);
export const SlidersIcon = withStroke(SlidersHorizontal);
export const UsersIcon = withStroke(Users);
export const FolderOpenIcon = withStroke(FolderOpen);
export const SpreadsheetIcon = withStroke(FileSpreadsheet);
export const BookOpenIcon = withStroke(BookOpen);
export const MaximizeIcon = withStroke(Maximize2);

export function GithubIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}
