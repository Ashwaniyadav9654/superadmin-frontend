// context/UserRoleContext.tsx
"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";

type UserRole = "teacher" | "student" | "unknown" | null;

type UserRoleContextType = {
  role: UserRole;
  isTeacher: boolean;
  isStudent: boolean;
  isLoading: boolean;
};

const UserRoleContext = createContext<UserRoleContextType>({
  role: null,
  isTeacher: false,
  isStudent: false,
  isLoading: true,
});

export const useUserRole = () => useContext(UserRoleContext);

export const UserRoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoaded } = useUser();
  const [role, setRole] = useState<UserRole>(null);

  useEffect(() => {
    if (!isLoaded || !user) return;
    // Role is stored in Clerk public_metadata during signup
    const userRole = (user.publicMetadata?.role as UserRole) ?? "unknown";
    setRole(userRole);
  }, [user, isLoaded]);

  return (
    <UserRoleContext.Provider
      value={{
        role,
        isTeacher: role === "teacher",
        isStudent: role === "student",
        isLoading: !isLoaded,
      }}
    >
      {children}
    </UserRoleContext.Provider>
  );
};