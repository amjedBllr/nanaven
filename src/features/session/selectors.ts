import type { RootState } from "@/store/root-reducer";

export const selectCurrentUserId = (s: RootState) => s.session.userId;
