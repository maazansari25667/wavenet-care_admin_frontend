// src/store/webphoneSlice.ts
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type CallState = "idle" | "connecting" | "ringing" | "in-call" | "ended";

type WebphoneState = {
  isRegistered: boolean;
  callState: CallState;
  statusText: string;
  elapsed: number; // seconds
};

const initialState: WebphoneState = {
  isRegistered: false,
  callState: "idle",
  statusText: "Ready",
  elapsed: 0,
};

const webphoneSlice = createSlice({
  name: "webphone",
  initialState,
  reducers: {
    setRegistered(state, action: PayloadAction<boolean>) {
      state.isRegistered = action.payload;
    },
    setCallState(state, action: PayloadAction<CallState>) {
      state.callState = action.payload;
      // reset timer when leaving in-call
      if (action.payload !== "in-call") state.elapsed = 0;
    },
    setStatus(state, action: PayloadAction<string>) {
      state.statusText = action.payload;
    },
    tick(state) {
      if (state.callState === "in-call") state.elapsed += 1;
    },
    reset(state) {
      Object.assign(state, initialState);
    },
  },
});

export const webphoneActions = webphoneSlice.actions;
export default webphoneSlice.reducer;

// Selectors
export const selectIsRegistered = (s: any) => s.webphone.isRegistered as boolean;
export const selectCallState = (s: any) => s.webphone.callState as CallState;
export const selectStatusText = (s: any) => s.webphone.statusText as string;
export const selectElapsed = (s: any) => s.webphone.elapsed as number;

