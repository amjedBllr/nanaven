/**
 * Session contract. The demo signs in as one local user. A future backend
 * replaces this provider with an authenticated session; nothing else in the
 * app should hard-code a user id.
 */
export interface SessionProvider {
  getCurrentUserId(): string;
}

export const demoSessionProvider: SessionProvider = {
  getCurrentUserId: () => "u_nana",
};
