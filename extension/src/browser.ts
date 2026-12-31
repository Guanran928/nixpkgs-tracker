/// <reference types="chrome" />

export const browser =
  (globalThis as typeof globalThis & { browser?: typeof chrome }).browser ??
  chrome;
