import { create } from 'zustand';
import { generateSalt } from '../lib/crypto';
import { triggerBlobDownload } from '../lib/downloadHelper';
import { startExportJob } from '../lib/exportClient';
import { createDefaultProjectConfig } from '../lib/projectSerializer';
import type {
  ColumnMapping,
  ImageLayer,
  ParticipantRecord,
  ProjectConfig,
  QrLayer,
  TemplateAsset,
  TextLayer,
} from '../types/certificate';
import type { VerificationManifest } from '../types/manifest';
import type {
  CompletePayload,
  ExportMode,
  ExportOutputFormat,
} from '../types/worker';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

export interface RevokedEntry {
  id: string;
  certId: string;
  name: string;
  role: string;
  hash: string;
}

export interface ExportJobState {
  isOpen: boolean;
  isRunning: boolean;
  mode: ExportMode | null;
  outputFormat: ExportOutputFormat;
  completed: number;
  total: number;
  currentName: string;
  itemsPerSec: number;
  result: CompletePayload | null;
  error: string | null;
  cancelFn: (() => void) | null;
}

interface StudioState {
  template: TemplateAsset | null;
  templateWarning: string | null;

  csvHeaders: string[];
  csvFileName: string | null;
  participants: ParticipantRecord[];

  projectConfig: ProjectConfig;
  selectedLayerId: string | 'qr' | null;
  activeRowIndex: number;

  leftTab: 'assets' | 'participants';
  mobileTab: 'data' | 'kanvas' | 'properti';
  searchQuery: string;
  roleFilter: string;
  realQrPreview: boolean;
  zoomMode: 'fit' | '100';

  outputFormat: ExportOutputFormat;
  batchPackaging: 'zip' | 'merged_pdf';

  importedManifest: VerificationManifest | null;
  revokedEntries: RevokedEntry[];

  isDemoMode: boolean;
  exportJob: ExportJobState;
  toasts: ToastItem[];

  setTemplate: (asset: TemplateAsset, warning?: string) => void;
  clearTemplate: () => void;
  setCsvData: (params: {
    fileName: string;
    headers: string[];
    participants: ParticipantRecord[];
    suggestedMapping: ColumnMapping;
  }) => void;
  updateColumnMapping: (patch: Partial<ColumnMapping>) => void;
  toggleParticipantSelected: (rowIndex: number) => void;
  setParticipantsSelected: (rowIndices: number[], selected: boolean) => void;
  setActiveRowIndex: (rowIndex: number) => void;
  setSelectedLayerId: (id: string | 'qr' | null) => void;
  updateTextLayer: (layerId: string, patch: Partial<TextLayer>) => void;
  addTextLayer: (columnKey: string) => void;
  removeTextLayer: (layerId: string) => void;
  addImageLayer: (layer: ImageLayer) => void;
  updateImageLayer: (layerId: string, patch: Partial<ImageLayer>) => void;
  removeImageLayer: (layerId: string) => void;
  updateQrLayer: (patch: Partial<QrLayer>) => void;
  updateProjectMeta: (
    patch: Partial<
      Pick<
        ProjectConfig,
        | 'eventSlug'
        | 'eventName'
        | 'organizer'
        | 'issuedAt'
        | 'verificationBaseUrl'
        | 'externalManifestUrl'
      >
    >
  ) => void;
  loadProjectConfig: (config: ProjectConfig) => void;
  importManifest: (manifest: VerificationManifest) => void;
  exitRevisionMode: () => void;
  addRevokedEntry: (entry: Omit<RevokedEntry, 'id'>) => void;
  removeRevokedEntry: (id: string) => void;

  setLeftTab: (tab: 'assets' | 'participants') => void;
  setMobileTab: (tab: 'data' | 'kanvas' | 'properti') => void;
  setSearchQuery: (query: string) => void;
  setRoleFilter: (role: string) => void;
  setRealQrPreview: (enabled: boolean) => void;
  setZoomMode: (mode: 'fit' | '100') => void;
  setOutputFormat: (format: ExportOutputFormat) => void;
  setBatchPackaging: (packaging: 'zip' | 'merged_pdf') => void;

  runExport: (
    mode: ExportMode,
    overrideParticipants?: ParticipantRecord[]
  ) => void;
  cancelExportJob: () => void;
  closeExportModal: () => void;

  hydrateDemoWorkspace: (params: {
    template: TemplateAsset;
    csvFileName: string;
    headers: string[];
    participants: ParticipantRecord[];
    projectConfig: ProjectConfig;
    manifest?: VerificationManifest;
  }) => void;
  resetEmptyWorkspace: () => void;

  pushToast: (tone: ToastTone, message: string) => void;
  dismissToast: (id: string) => void;
}

const initialExportJob: ExportJobState = {
  isOpen: false,
  isRunning: false,
  mode: null,
  outputFormat: 'pdf',
  completed: 0,
  total: 0,
  currentName: '',
  itemsPerSec: 0,
  result: null,
  error: null,
  cancelFn: null,
};

export const useStudioStore = create<StudioState>((set, get) => ({
  template: null,
  templateWarning: null,

  csvHeaders: [],
  csvFileName: null,
  participants: [],

  projectConfig: createDefaultProjectConfig(),
  selectedLayerId: 'layer-name',
  activeRowIndex: 0,

  leftTab: 'assets',
  mobileTab: 'kanvas',
  searchQuery: '',
  roleFilter: 'ALL',
  realQrPreview: false,
  zoomMode: 'fit',

  outputFormat: 'pdf',
  batchPackaging: 'zip',

  importedManifest: null,
  revokedEntries: [],

  isDemoMode: false,
  exportJob: initialExportJob,
  toasts: [],

  setTemplate: (asset, warning) => {
    const prev = get().template;
    if (prev?.previewUrl && prev.previewUrl !== asset.previewUrl) {
      URL.revokeObjectURL(prev.previewUrl);
    }
    set({
      template: asset,
      templateWarning: warning ?? null,
    });
  },

  clearTemplate: () => {
    const prev = get().template;
    if (prev?.previewUrl) {
      URL.revokeObjectURL(prev.previewUrl);
    }
    set({ template: null, templateWarning: null });
  },

  setCsvData: ({ fileName, headers, participants, suggestedMapping }) => {
    const currentConfig = get().projectConfig;
    const updatedLayers = currentConfig.textLayers.map((layer) => {
      if (layer.id === 'layer-name') {
        return { ...layer, columnKey: suggestedMapping.nameColumn };
      }
      if (layer.id === 'layer-role' && suggestedMapping.roleColumn) {
        return { ...layer, columnKey: suggestedMapping.roleColumn };
      }
      return layer;
    });

    set({
      csvFileName: fileName,
      csvHeaders: headers,
      participants,
      activeRowIndex: participants[0]?.rowIndex ?? 0,
      roleFilter: 'ALL',
      searchQuery: '',
      projectConfig: {
        ...currentConfig,
        columnMapping: suggestedMapping,
        textLayers: updatedLayers,
      },
    });
  },

  updateColumnMapping: (patch) => {
    const current = get().projectConfig;
    set({
      projectConfig: {
        ...current,
        columnMapping: { ...current.columnMapping, ...patch },
      },
    });
  },

  toggleParticipantSelected: (rowIndex) => {
    set((state) => ({
      participants: state.participants.map((p) =>
        p.rowIndex === rowIndex ? { ...p, selected: !p.selected } : p
      ),
    }));
  },

  setParticipantsSelected: (rowIndices, selected) => {
    const targetSet = new Set(rowIndices);
    set((state) => ({
      participants: state.participants.map((p) =>
        targetSet.has(p.rowIndex) ? { ...p, selected } : p
      ),
    }));
  },

  setActiveRowIndex: (rowIndex) => set({ activeRowIndex: rowIndex }),

  setSelectedLayerId: (id) => set({ selectedLayerId: id }),

  updateTextLayer: (layerId, patch) => {
    set((state) => ({
      projectConfig: {
        ...state.projectConfig,
        textLayers: state.projectConfig.textLayers.map((layer) =>
          layer.id === layerId ? { ...layer, ...patch } : layer
        ),
      },
    }));
  },

  addTextLayer: (columnKey) => {
    const id = `layer-${Date.now().toString(36)}`;
    const newLayer: TextLayer = {
      id,
      columnKey,
      label: columnKey,
      visible: true,
      x: 0.5,
      y: 0.65,
      maxWidth: 0.6,
      align: 'center',
      fontId: 'inter-regular',
      fontSizeRatio: 0.026,
      minFontSizeRatio: 0.015,
      color: '#363636',
      uppercase: false,
    };
    set((state) => ({
      selectedLayerId: id,
      projectConfig: {
        ...state.projectConfig,
        textLayers: [...state.projectConfig.textLayers, newLayer],
      },
    }));
  },

  removeTextLayer: (layerId) => {
    set((state) => {
      const remaining = state.projectConfig.textLayers.filter((l) => l.id !== layerId);
      const nextSelected =
        state.selectedLayerId === layerId
          ? remaining[0]?.id ?? 'qr'
          : state.selectedLayerId;
      return {
        selectedLayerId: nextSelected,
        projectConfig: {
          ...state.projectConfig,
          textLayers: remaining,
        },
      };
    });
  },

  addImageLayer: (layer) => {
    set((state) => ({
      selectedLayerId: layer.id,
      projectConfig: {
        ...state.projectConfig,
        imageLayers: [...(state.projectConfig.imageLayers ?? []), layer],
      },
    }));
  },

  updateImageLayer: (layerId, patch) => {
    set((state) => ({
      projectConfig: {
        ...state.projectConfig,
        imageLayers: (state.projectConfig.imageLayers ?? []).map((layer) =>
          layer.id === layerId ? { ...layer, ...patch } : layer
        ),
      },
    }));
  },

  removeImageLayer: (layerId) => {
    set((state) => {
      const remaining = (state.projectConfig.imageLayers ?? []).filter(
        (l) => l.id !== layerId
      );
      const nextSelected =
        state.selectedLayerId === layerId
          ? state.projectConfig.textLayers[0]?.id ?? 'qr'
          : state.selectedLayerId;
      return {
        selectedLayerId: nextSelected,
        projectConfig: {
          ...state.projectConfig,
          imageLayers: remaining,
        },
      };
    });
  },

  updateQrLayer: (patch) => {
    set((state) => ({
      projectConfig: {
        ...state.projectConfig,
        qrLayer: { ...state.projectConfig.qrLayer, ...patch },
      },
    }));
  },

  updateProjectMeta: (patch) => {
    set((state) => {
      const locked = state.importedManifest;
      const next: ProjectConfig = {
        ...state.projectConfig,
        ...patch,
      };
      if (locked) {
        next.salt = locked.salt;
        next.eventSlug = locked.eventSlug;
        next.eventName = locked.eventName;
        next.organizer = locked.organizer;
        next.issuedAt = locked.issuedAt;
      }
      return { projectConfig: next };
    });
  },

  loadProjectConfig: (config) => {
    set((state) => {
      const locked = state.importedManifest;
      const merged: ProjectConfig = locked
        ? {
            ...config,
            salt: locked.salt,
            eventSlug: locked.eventSlug,
            eventName: locked.eventName,
            organizer: locked.organizer,
            issuedAt: locked.issuedAt,
          }
        : config;
      return {
        projectConfig: merged,
        selectedLayerId: merged.textLayers[0]?.id ?? 'qr',
      };
    });
  },

  importManifest: (manifest) => {
    set((state) => ({
      importedManifest: manifest,
      revokedEntries: [],
      projectConfig: {
        ...state.projectConfig,
        salt: manifest.salt,
        eventSlug: manifest.eventSlug,
        eventName: manifest.eventName,
        organizer: manifest.organizer,
        issuedAt: manifest.issuedAt,
      },
    }));
  },

  exitRevisionMode: () => {
    set((state) => ({
      importedManifest: null,
      revokedEntries: [],
      projectConfig: {
        ...state.projectConfig,
        salt: generateSalt(),
      },
    }));
  },

  addRevokedEntry: (entry) => {
    set((state) => {
      if (state.revokedEntries.some((e) => e.hash === entry.hash)) {
        return state;
      }
      return {
        revokedEntries: [
          ...state.revokedEntries,
          { ...entry, id: `rev-${Date.now().toString(36)}` },
        ],
      };
    });
  },

  removeRevokedEntry: (id) => {
    set((state) => ({
      revokedEntries: state.revokedEntries.filter((e) => e.id !== id),
    }));
  },

  setLeftTab: (tab) => set({ leftTab: tab }),
  setMobileTab: (tab) => set({ mobileTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setRoleFilter: (role) => set({ roleFilter: role }),
  setRealQrPreview: (enabled) => set({ realQrPreview: enabled }),
  setZoomMode: (mode) => set({ zoomMode: mode }),
  setOutputFormat: (format) => set({ outputFormat: format }),
  setBatchPackaging: (packaging) => set({ batchPackaging: packaging }),

  runExport: (mode, overrideParticipants) => {
    const state = get();
    if (!state.template) {
      state.pushToast('error', 'Unggah template sertifikat (PDF/PNG/JPG) terlebih dahulu.');
      return;
    }

    const targetParticipants =
      overrideParticipants ??
      (mode === 'partial_zip'
        ? state.participants.filter((p) => p.selected)
        : mode === 'single'
          ? state.participants.filter((p) => p.rowIndex === state.activeRowIndex)
          : state.participants);

    if (targetParticipants.length === 0) {
      state.pushToast('error', 'Pilih minimal satu peserta untuk diekspor.');
      return;
    }

    const effectiveFormat: ExportOutputFormat =
      mode === 'merged_pdf' ? 'pdf' : state.outputFormat;

    const handle = startExportJob({
      mode,
      outputFormat: effectiveFormat,
      template: state.template,
      projectConfig: state.projectConfig,
      participants: targetParticipants,
      ...(state.importedManifest ? { existingManifest: state.importedManifest } : {}),
      revokedHashes: state.revokedEntries.map((r) => r.hash),
      onProgress: (progress) => {
        set((curr) => ({
          exportJob: {
            ...curr.exportJob,
            completed: progress.completed,
            total: progress.total,
            currentName: progress.currentName,
            itemsPerSec: progress.itemsPerSec,
          },
        }));
      },
    });

    set({
      exportJob: {
        isOpen: mode !== 'single',
        isRunning: true,
        mode,
        outputFormat: effectiveFormat,
        completed: 0,
        total: targetParticipants.length,
        currentName: '',
        itemsPerSec: 0,
        result: null,
        error: null,
        cancelFn: handle.cancel,
      },
    });

    handle.promise
      .then((result) => {
        if (mode === 'single') {
          triggerBlobDownload(
            result.artifactBytes,
            result.artifactMime,
            result.artifactFileName
          );
          set({ exportJob: initialExportJob });
          get().pushToast('success', `Berhasil mengunduh ${result.artifactFileName}`);
        } else {
          set((curr) => ({
            exportJob: {
              ...curr.exportJob,
              isRunning: false,
              completed: curr.exportJob.total,
              result,
              cancelFn: null,
            },
          }));
        }
      })
      .catch((err) => {
        const message =
          err instanceof Error ? err.message : 'Gagal membuat sertifikat.';
        if (mode === 'single') {
          set({ exportJob: initialExportJob });
          get().pushToast('error', message);
        } else {
          set((curr) => ({
            exportJob: {
              ...curr.exportJob,
              isRunning: false,
              error: message,
              cancelFn: null,
            },
          }));
        }
      });
  },

  cancelExportJob: () => {
    const cancel = get().exportJob.cancelFn;
    cancel?.();
  },

  closeExportModal: () => {
    const { isRunning, cancelFn } = get().exportJob;
    if (isRunning) {
      cancelFn?.();
    }
    set({ exportJob: initialExportJob });
  },

  hydrateDemoWorkspace: ({
    template,
    csvFileName,
    headers,
    participants,
    projectConfig,
    manifest,
  }) => {
    const prev = get().template;
    if (prev?.previewUrl) {
      URL.revokeObjectURL(prev.previewUrl);
    }
    set({
      template,
      templateWarning: null,
      csvFileName,
      csvHeaders: headers,
      participants,
      projectConfig,
      selectedLayerId: projectConfig.textLayers[0]?.id ?? 'qr',
      activeRowIndex: participants[0]?.rowIndex ?? 0,
      importedManifest: manifest ?? null,
      revokedEntries: [],
      isDemoMode: true,
      leftTab: 'participants',
      roleFilter: 'ALL',
      searchQuery: '',
    });
  },

  resetEmptyWorkspace: () => {
    const prev = get().template;
    if (prev?.previewUrl) {
      URL.revokeObjectURL(prev.previewUrl);
    }
    set({
      template: null,
      templateWarning: null,
      csvHeaders: [],
      csvFileName: null,
      participants: [],
      projectConfig: createDefaultProjectConfig(),
      selectedLayerId: 'layer-name',
      activeRowIndex: 0,
      importedManifest: null,
      revokedEntries: [],
      isDemoMode: false,
      leftTab: 'assets',
      roleFilter: 'ALL',
      searchQuery: '',
      exportJob: initialExportJob,
    });
  },

  pushToast: (tone, message) => {
    const id = `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts, { id, tone, message }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));
