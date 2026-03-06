// /**
//  * API Client for backend communication
//  */

// const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// export interface User {
//   id: number;
//   clerk_id: string;
//   email: string;
//   role: "student" | "teacher" | null;
//   created_at: string;
//   updated_at: string;
// }

// export interface ApiError {
//   detail: string;
// }

// /**
//  * Get authentication token from Clerk
//  */
// async function getAuthToken(): Promise<string> {
//   const token = await window.Clerk?.session?.getToken();
//   if (!token) {
//     throw new Error("Not authenticated");
//   }
//   return token;
// }

// /**
//  * Fetch wrapper with authentication
//  */
// async function fetchWithAuth(
//   endpoint: string,
//   options: RequestInit = {}
// ): Promise<Response> {
//   const token = await getAuthToken();

//   const response = await fetch(`${API_URL}${endpoint}`, {
//     ...options,
//     headers: {
//       "Content-Type": "application/json",
//       Authorization: `Bearer ${token}`,
//       ...options.headers,
//     },
//   });

//   return response;
// }

// /**
//  * Get current user profile
//  */
// export async function getCurrentUser(): Promise<User> {
//   const response = await fetchWithAuth("/users/me");

//   if (!response.ok) {
//     const error: ApiError = await response.json();
//     throw new Error(error.detail || "Failed to fetch user profile");
//   }

//   return response.json();
// }

// /**
//  * Complete user profile (set role after signup)
//  */
// export async function completeProfile(
//   role: "student" | "teacher"
// ): Promise<User> {
//   const response = await fetchWithAuth("/users/complete-profile", {
//     method: "POST",
//     body: JSON.stringify({ role }),
//   });

//   if (!response.ok) {
//     const error: ApiError = await response.json();
//     throw new Error(error.detail || "Failed to complete profile");
//   }

//   return response.json();
// }

// /**
//  * Update user role (admin only)
//  */
// export async function updateRole(role: "student" | "teacher"): Promise<User> {
//   const response = await fetchWithAuth("/users/role", {
//     method: "PATCH",
//     body: JSON.stringify({ role }),
//   });

//   if (!response.ok) {
//     const error: ApiError = await response.json();
//     throw new Error(error.detail || "Failed to update role");
//   }

//   return response.json();
// }

// /**
//  * Get user statistics (public endpoint)
//  */
// export async function getUserStats(): Promise<{
//   total_users: number;
//   students: number;
//   teachers: number;
//   incomplete_profiles: number;
// }> {
//   const response = await fetch(`${API_URL}/users/stats`);

//   if (!response.ok) {
//     throw new Error("Failed to fetch user statistics");
//   }

//   return response.json();
// }