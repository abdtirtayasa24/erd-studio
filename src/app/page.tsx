import ERDCanvas from "@/components/canvas/ERDCanvas";
import LeftSidebar from "@/components/sidebar/LeftSidebar";
import RightSidebar from "@/components/sidebar/RightSidebar";
import SQLPreviewPanel from "@/components/sql-preview/SQLPreviewPanel";

export default function Home() {
  return (
    <div className="h-screen flex flex-col bg-white dark:bg-slate-950">
      {/* Header */}
      <header className="h-12 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center px-4">
        <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100">ERD Studio</h1>
      </header>
      
      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <LeftSidebar />
        
        {/* Center area */}
        <div className="flex-1 flex flex-col">
          {/* Canvas */}
          <ERDCanvas />
          
          {/* SQL Preview Panel */}
          <SQLPreviewPanel />
        </div>
        
        {/* Right sidebar */}
        <RightSidebar />
      </div>
    </div>
  );
}