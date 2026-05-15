import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { SiteHeader } from "@/components/sidebar/site-header";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="h-svh [--header-height:calc(--spacing(14))]">
      <SidebarProvider className="flex h-full flex-col">
        <SiteHeader />
        <div className="flex min-h-0 flex-1">
          <AppSidebar />
          <SidebarInset className="min-h-0 overflow-auto">
            {children}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
