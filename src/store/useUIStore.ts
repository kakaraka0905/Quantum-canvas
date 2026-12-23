import { create } from 'zustand';
import { loadPersisted, type Theme } from './persistence';

export type ResultTab = 'results' | 'state' | 'lesson' | 'code';
export type CodeTab = 'qasm' | 'qiskit';

export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error' | 'success';
}

interface UIStore {
  theme: Theme;
  activeTab: ResultTab;
  codeTab: CodeTab;
  exampleLibraryOpen: boolean;
  exportMenuOpen: boolean;
  drawerOpen: boolean;
  toasts: Toast[];
  guideStep: number;
  guideDismissed: boolean;
  currentExampleId: string | null;
  showCounts: boolean;
  presentationMode: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setActiveTab: (tab: ResultTab) => void;
  setCodeTab: (tab: CodeTab) => void;
  setExampleLibraryOpen: (open: boolean) => void;
  setExportMenuOpen: (open: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  notify: (text: string, kind?: Toast['kind']) => void;
  dismiss: (id: number) => void;
  setGuideStep: (step: number) => void;
  dismissGuide: () => void;
  setCurrentExampleId: (id: string | null) => void;
  setShowCounts: (show: boolean) => void;
  setPresentationMode: (open: boolean) => void;
  togglePresentationMode: () => void;
}

const initialTheme: Theme = loadPersisted()?.theme
  ?? (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

let toastId = 0;

export const useUIStore = create<UIStore>((set, get) => ({
  theme: initialTheme,
  activeTab: 'results',
  codeTab: 'qasm',
  exampleLibraryOpen: false,
  exportMenuOpen: false,
  drawerOpen: false,
  toasts: [],
  guideStep: 0,
  guideDismissed: false,
  currentExampleId: 'bell',
  showCounts: false,
  presentationMode: false,

  setTheme: (theme) => {
    document.documentElement.dataset.theme = theme;
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
  setActiveTab: (activeTab) => set({ activeTab }),
  setCodeTab: (codeTab) => set({ codeTab }),
  setExampleLibraryOpen: (exampleLibraryOpen) => set({ exampleLibraryOpen }),
  setExportMenuOpen: (exportMenuOpen) => set({ exportMenuOpen }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),

  notify: (text, kind = 'info') => {
    toastId += 1;
    const id = toastId;
    set((state) => ({ toasts: [...state.toasts, { id, text, kind }] }));
    window.setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  setGuideStep: (guideStep) => set({ guideStep }),
  dismissGuide: () => set({ guideDismissed: true, guideStep: 3 }),
  setCurrentExampleId: (currentExampleId) => set({ currentExampleId }),
  setShowCounts: (showCounts) => set({ showCounts }),
  setPresentationMode: (presentationMode) => set({ presentationMode }),
  togglePresentationMode: () => set((state) => ({ presentationMode: !state.presentationMode })),
}));
