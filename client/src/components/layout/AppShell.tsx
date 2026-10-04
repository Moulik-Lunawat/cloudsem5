import { useState, type ReactNode } from "react";
import Sidebar from "./Sidebar.js";
import Topbar from "./Topbar.js";

type AppShellProps = {
  children: ReactNode;
};

export default function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="app-shell">
      <Sidebar />

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={closeSidebar}
          aria-label="Close navigation"
        />
      )}

      <div className={`mobile-sidebar${sidebarOpen ? " open" : ""}`}>
        <Sidebar />
      </div>

      <div className="app-main">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}