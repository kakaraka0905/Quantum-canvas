import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { TopBar } from './components/layout/TopBar';
import { ExampleLibrary } from './components/panels/ExampleLibrary';
import { ToastStack } from './components/ui';
import { simulate } from './core/simulator';
import { usePlayback } from './hooks/usePlayback';
import { savePersisted } from './store/persistence';
import { useCircuitStore } from './store/useCircuitStore';
import { useUIStore } from './store/useUIStore';

export default function App() {
  const circuit = useCircuitStore((state) => state.circuit);
  const shots = useCircuitStore((state) => state.shots);
  const seed = useCircuitStore((state) => state.seed);
  const theme = useUIStore((state) => state.theme);
  const presentationMode = useUIStore((state) => state.presentationMode);
  const setPresentationMode = useUIStore((state) => state.setPresentationMode);
  const setExportMenuOpen = useUIStore((state) => state.setExportMenuOpen);
  const exportMenuOpen = useUIStore((state) => state.exportMenuOpen);
  const simulation = useMemo(() => simulate(circuit), [circuit]);
  const playback = usePlayback();
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const handler = () => setNarrow(window.innerWidth < 1024);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  useEffect(() => {
    savePersisted({ circuit, theme, shots, seed });
  }, [circuit, theme, shots, seed]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'Escape' && useUIStore.getState().presentationMode) {
        setPresentationMode(false);
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) useCircuitStore.getState().redo();
        else useCircuitStore.getState().undo();
      }
      if (event.key.toLowerCase() === 'y') {
        event.preventDefault();
        useCircuitStore.getState().redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setPresentationMode]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handler = () => setExportMenuOpen(false);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [exportMenuOpen, setExportMenuOpen]);

  return (
    <div className={`app-shell ${presentationMode ? 'presentation' : ''}`}>
      <TopBar playback={playback} />
      <AppShell playback={playback} simulation={simulation} readOnly={narrow} />
      <ExampleLibrary />
      <ToastStack />
    </div>
  );
}
