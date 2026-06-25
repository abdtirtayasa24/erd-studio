import AutosaveManager from "@/components/AutosaveManager";
import ERDCanvas from "@/components/canvas/ERDCanvas";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";
import RelationshipModal from "@/components/relationships/RelationshipModal";
import LeftSidebar from "@/components/sidebar/LeftSidebar";
import RightSidebar from "@/components/sidebar/RightSidebar";
import SQLPreviewPanel from "@/components/sql-preview/SQLPreviewPanel";

export default function Home() {
  return (
    <>
      <div className="h-screen flex flex-col bg-white dark:bg-slate-950">
        <header className="flex h-12 items-center border-b border-slate-200 bg-slate-100 px-4 dark:border-slate-700 dark:bg-slate-900">
          <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100">ERD Studio</h1>
        </header>

        <div className="flex flex-1 overflow-hidden">
          <LeftSidebar />
          <div className="flex flex-1 flex-col">
            <ERDCanvas />
            <SQLPreviewPanel />
          </div>
          <RightSidebar />
        </div>
      </div>
      <RelationshipModal />
      <AutosaveManager />
      <KeyboardShortcuts />
    </>
  );
}
