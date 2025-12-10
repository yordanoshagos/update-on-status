"use client";


import {
 Clock,
 FileText,
 Home,
 Plus,
 Users,
 Building2,
 Mail,
 Search,
 TrendingUp,
 Files,
 type LucideIcon,
 ClipboardList,
} from "lucide-react";
import * as React from "react";
import { usePathname } from "next/navigation";


import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
 Sidebar,
 SidebarContent,
 SidebarFooter,
 SidebarHeader,
 SidebarRail,
 SidebarTrigger,
 useSidebar,
} from "@/components/ui/sidebar";
import { api } from "@/trpc/react";
import { truncateOrganizationName } from "@/lib/utils/index";
import type { ComparativeAnalysisListItem } from "@/services/django-api";

type MenuItem = {
 title: string;
 url: string;
 icon: LucideIcon;
 isActive?: boolean;
 items?: Array<{
   title: string;
   url: string;
   isActive?: boolean;
 }>;
};


export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
 const { data: user } = api.me.get.useQuery();
 const pathname = usePathname();
 const { state } = useSidebar();
 const { data: recentSubjects } = api.subject.list.useQuery({ limit: 5 });
 const [comparativeAnalyses, setComparativeAnalyses] = React.useState<ComparativeAnalysisListItem[]>([]);



 const isAdminRoute = pathname?.startsWith("/app/admin");
 const isPersonalWorkspace = user?.activeOrganization?.id === null;

 React.useEffect(() => {
   async function fetchComparative() {
     try {
       const response = await fetch("/api/analyze", {
         method: "GET",
         credentials: "include",
         cache: "no-store",
       });
       
       if (response.ok) {
         const data = await response.json();
         const sorted = data
           .sort((a: ComparativeAnalysisListItem, b: ComparativeAnalysisListItem) => 
             new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
           )
           .slice(0, 5);
         setComparativeAnalyses(sorted);
       }
     } catch (error) {
       console.error("Failed to fetch comparative analyses:", error);
     }
   }

   fetchComparative();
 }, []);

 const userData = {
   name: user?.name ?? "Loading...",
   email: user?.email ?? "Loading...",
   isAdmin: user?.isAdmin ?? false,
 };


 const navMain = React.useMemo((): MenuItem[] => {
   const items: MenuItem[] = [
     { title: "All", url: "/app/subject/list", icon: FileText, isActive: pathname === "/app/subject/list" },
     { title: "New", url: "/app", icon: Plus, isActive: pathname === "/app" },
   ];
  
   const recentItems: Array<{ title: string; url: string; isActive: boolean; type: 'single' | 'comparative' }> = [];

   if (recentSubjects?.length) {
     recentSubjects.forEach((subject: any) => {
       recentItems.push({
         title: `${subject.title || `Analysis ${subject.id.slice(0, 8)}`}`,
         url: `/app/subject/${subject.id}`,
         isActive: pathname === `/app/subject/${subject.id}`,
         type: 'single',
       });
     });
   }
   
   if (comparativeAnalyses.length) {
     comparativeAnalyses.forEach((analysis) => {
       recentItems.push({
         title: `${analysis.title || `Analysis ${analysis.id.slice(0, 8)}`} (Comparative)`,
         url: `/app/comparative/analysis/${analysis.id}`,
         isActive: pathname === `/app/comparative/analysis/${analysis.id}`,
         type: 'comparative',
       });
     });
   }

   if (recentItems.length > 0) {
     items.push({
       title: "Recent",
       url: "#",
       icon: Clock,
       items: recentItems.slice(0, 10), 
     });
   }


   return items;
 }, [recentSubjects, comparativeAnalyses, pathname]);


 const organizationNavItems = React.useMemo((): MenuItem[] => {
   const items: MenuItem[] = [
     {
       title: "Find Organizations",
       url: "/app/organizations/search",
       icon: Search,
       isActive: pathname === "/app/organizations/search",
     },
   ];


   if (isPersonalWorkspace) {
     items.push({
       title: "Requests",
       url: "/app/organization-admin/personal-requests",
       icon: ClipboardList,
       isActive: pathname === "/app/organization-admin/personal-requests",
     });
   }


   return items;
 }, [pathname, isPersonalWorkspace]);


 const organizationAdminNavItems = React.useMemo((): MenuItem[] => {
   const role = user?.activeOrganizationMember?.role;
   if (role !== "ADMIN") return [];


   return [
     {
       title: "Dashboard",
       url: "/app/organization-admin/dashboard",
       icon: TrendingUp,
       isActive: pathname === "/app/organization-admin/dashboard",
     },
     {
       title: "Profile",
       url: "/app/organization-admin/profile",
       icon: Building2,
       isActive: pathname === "/app/organization-admin/profile",
     },
     {
       title: "Members",
       url: "/app/organization-admin/members",
       icon: Users,
       isActive: pathname === "/app/organization-admin/members",
     },
     {
       title: "Invitations",
       url: "/app/organization-admin/invitations",
       icon: Mail,
       isActive: pathname === "/app/organization-admin/invitations",
     },
     {
       title: "Requests",
       url: "/app/organization-admin/requests",
       icon: ClipboardList,
       isActive: pathname === "/app/organization-admin/requests",
     },
   ];
 }, [pathname, user]);


 const adminNavItems = React.useMemo((): MenuItem[] => {
   if (!user?.isAdmin) return [];


   return [
     {
       title: "Dashboard",
       url: "/app/admin",
       icon: TrendingUp,
       isActive: pathname === "/app/admin",
     },
     {
       title: "Users",
       url: "/app/admin/users",
       icon: Users,
       isActive: pathname === "/app/admin/users",
     },
     {
       title: "Organizations",
       url: "/app/admin/organizations",
       icon: Building2,
       isActive: pathname === "/app/admin/organizations",
     },
     {
       title: "Documents",
       url: "/app/admin/documents",
       icon: Files,
       isActive: pathname === "/app/admin/documents",
     },
   ];
 }, [pathname, user]);


 const getOrganizationDisplayName = () => {
   const orgName = user?.activeOrganization?.name || "Complēre";
   if (state === "collapsed") {
     return orgName.charAt(0).toUpperCase();
   }
   return truncateOrganizationName(orgName);
 };


 return (
   <Sidebar collapsible="icon" {...props}>
     <SidebarHeader>
       <div className="px-2 py-6">
         <h2 className="text-lg font-semibold tracking-tight">
           {getOrganizationDisplayName()}
         </h2>
       </div>
     </SidebarHeader>


     <SidebarContent>
       <NavMain
         title="Complēre"
         items={[
           { icon: Home, title: "Home", url: "/app", isActive: pathname === "/app" },
         ]}
       />


       <NavMain title="Analyses" items={navMain} />


       <NavMain title="Organization" items={organizationNavItems} />


       {organizationAdminNavItems.length > 0 && (
         <NavMain title="Organization Admin" items={organizationAdminNavItems} />
       )}


       {isAdminRoute && adminNavItems.length > 0 && (
         <NavMain title="Admin" items={adminNavItems} />
       )}
     </SidebarContent>


     <SidebarFooter>
       <SidebarTrigger />
       <NavUser user={userData} />
     </SidebarFooter>


     <SidebarRail />
   </Sidebar>
 );
}