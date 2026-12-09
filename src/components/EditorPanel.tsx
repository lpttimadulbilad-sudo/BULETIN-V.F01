import { FileText, Image as ImageIcon, LayoutTemplate, PenTool } from 'lucide-react';
import {
  BulletinData,
  CompactResult,
  EditorTab,
  GeneratedDraft,
} from '../types/bulletin';
import { TabAsisten } from './editor/TabAsisten';
import { TabIdentitas } from './editor/TabIdentitas';
import { TabKonten } from './editor/TabKonten';
import { TabMedia } from './editor/TabMedia';

interface EditorPanelProps {
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  data: BulletinData;
  onChange: <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => void;
  onApplyDraft: (draft: GeneratedDraft) => void;
  onApplyCompact: (compacted: CompactResult) => void;
  compactTriggerRef: React.MutableRefObject<(() => void) | null>;
}

const TABS: { id: EditorTab; label: string; icon: typeof LayoutTemplate }[] = [
  { id: 'identitas', label: 'Tata Letak', icon: LayoutTemplate },
  { id: 'konten', label: 'Isi Konten', icon: FileText },
  { id: 'media', label: 'Gambar & Latar', icon: ImageIcon },
  { id: 'asisten', label: 'Asisten', icon: PenTool },
];

export function EditorPanel({
  activeTab,
  onTabChange,
  data,
  onChange,
  onApplyDraft,
  onApplyCompact,
  compactTriggerRef,
}: EditorPanelProps) {
  return (
    <aside className="no-print flex h-full min-h-0 flex-col overflow-hidden border-r border-stone-200 bg-white">
      <div className="shrink-0 border-b border-stone-200 bg-stone-50/70 px-4 py-3 lg:px-5">
        <div
          role="tablist"
          aria-label="Navigasi editor buletin"
          className="grid grid-cols-4 gap-1 rounded-lg bg-stone-200/70 p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B] ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 lg:px-6">
        {activeTab === 'identitas' && <TabIdentitas data={data} onChange={onChange} />}
        {activeTab === 'konten' && <TabKonten data={data} onChange={onChange} />}
        {activeTab === 'media' && <TabMedia data={data} onChange={onChange} />}
        {activeTab === 'asisten' && (
          <TabAsisten
            data={data}
            onChange={onChange}
            onApplyDraft={onApplyDraft}
            onApplyCompact={onApplyCompact}
            onSwitchToContent={() => onTabChange('konten')}
            compactTriggerRef={compactTriggerRef}
          />
        )}
      </div>
    </aside>
  );
}
