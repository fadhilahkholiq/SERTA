import { useStudioStore } from '../../store/useStudioStore';
import { AssetsDataTab } from './AssetsDataTab';
import { ParticipantTableTab } from './ParticipantTableTab';

export function LeftRail() {
  const leftTab = useStudioStore((s) => s.leftTab);
  const setLeftTab = useStudioStore((s) => s.setLeftTab);
  const participantCount = useStudioStore((s) => s.participants.length);

  return (
    <aside className="w-full lg:w-[290px] xl:w-[320px] 2xl:w-[348px] bg-canvas border-r border-hairline flex flex-col h-full min-h-0 shrink-0">
      {/* Top Tabs */}
      <div className="grid grid-cols-2 border-b border-hairline shrink-0">
        <button
          type="button"
          onClick={() => setLeftTab('assets')}
          className={`relative h-[40px] px-md flex items-center justify-center whitespace-nowrap text-body-sm-strong transition-colors ${
            leftTab === 'assets' ? 'text-ink' : 'text-body-mid hover:text-ink'
          }`}
        >
          Aset &amp; Data
          {leftTab === 'assets' && (
            <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setLeftTab('participants')}
          className={`relative h-[40px] px-md flex items-center justify-center whitespace-nowrap text-body-sm-strong border-l border-hairline transition-colors ${
            leftTab === 'participants' ? 'text-ink' : 'text-body-mid hover:text-ink'
          }`}
        >
          Peserta ({participantCount})
          {leftTab === 'participants' && (
            <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary" />
          )}
        </button>
      </div>

      <div className="flex-1 min-h-0">
        {leftTab === 'assets' ? <AssetsDataTab /> : <ParticipantTableTab />}
      </div>
    </aside>
  );
}
