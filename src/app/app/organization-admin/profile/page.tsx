"use client";

import * as React from "react";
import { api } from "@/trpc/react";
import { OrganizationDetails } from "./organization-details";
import { IrsVerificationDetails } from "./irs-verification-details";
import { EditProfileDialog } from "./edit-profile-dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function OrganizationProfilePage() {
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const { data: profile, isLoading, error, refetch } = api.organization.getOrganizationProfile.useQuery(
    {},
    {
      retry: false,
    }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    const isForbidden = error.data?.code === "FORBIDDEN";
    
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className={`bg-white rounded-lg border p-6 ${isForbidden ? 'border-red-200' : 'border-gray-200'}`}>
            <h2 className={`text-xl font-semibold ${isForbidden ? 'text-red-500' : 'text-gray-900'}`}>
              {isForbidden ? 'Access Denied' : 'Organization Not Found'}
            </h2>
            <p className="text-gray-600 mt-2">
              {isForbidden 
                ? 'You must be an organization admin to view this page.' 
                : 'Unable to load organization profile. Please select an organization workspace.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null; 
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">{profile.name}</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage your organization profile
          </p>
        </div>

        <OrganizationDetails 
          profile={profile} 
          onEdit={() => setIsEditDialogOpen(true)}
        />

        <IrsVerificationDetails profile={profile} />

        <EditProfileDialog
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          profile={profile}
          onSuccess={() => {
            void refetch();
            setIsEditDialogOpen(false);
          }}
        />
      </div>
    </div>
  );
}