/**
 * Dev-only editor shell (relocated under src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import type { Lang } from '../types/data';
import { EditorBar } from './EditorBar';
import { SectionEditorModal } from './SectionEditorModal';
import { UnitEditorModal } from './UnitEditorModal';

export default function DevEditorShell({ lang }: { lang: Lang }) {
  return (
    <>
      <EditorBar lang={lang} />
      <UnitEditorModal lang={lang} />
      <SectionEditorModal lang={lang} />
    </>
  );
}
