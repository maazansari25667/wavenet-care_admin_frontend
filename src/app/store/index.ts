// src/store/index.ts
import { configureStore } from "@reduxjs/toolkit";
import webphone from "./webphoneSlice";

export const store = configureStore({
  reducer: { webphone },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;


