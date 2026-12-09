"use client";
import { createContext, useContext } from "react";

/** In-slide navigation uses the same transition and state handling as deck controls. */
export const DeckNavigationContext = createContext<((index: number) => void) | null>(
  null,
);
export const useDeckNavigation = () => useContext(DeckNavigationContext);
