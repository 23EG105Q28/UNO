import { useState, useEffect } from "react";
import { useAuth } from "./use-auth";

function generateGuestId(): string {
  const stored = localStorage.getItem("guestId");
  if (stored) return stored;
  
  const id = `guest_${Math.random().toString(36).substring(2, 15)}`;
  localStorage.setItem("guestId", id);
  return id;
}

function generateGuestName(): string {
  const stored = localStorage.getItem("guestName");
  if (stored) return stored;
  
  const adjectives = ["Swift", "Clever", "Bold", "Lucky", "Wild", "Cool", "Fast", "Smart"];
  const nouns = ["Tiger", "Eagle", "Fox", "Wolf", "Bear", "Lion", "Hawk", "Shark"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 999);
  const name = `${adj}${noun}${num}`;
  localStorage.setItem("guestName", name);
  return name;
}

export interface PlayerIdentity {
  id: string;
  name: string;
  profileImageUrl?: string;
  isGuest: boolean;
  isLoading: boolean;
  updateName: (name: string) => void;
}

export function usePlayer(): PlayerIdentity {
  const { user, isLoading: authLoading } = useAuth();
  const [guestId] = useState(generateGuestId);
  const [guestName, setGuestName] = useState(generateGuestName);

  const updateGuestName = (name: string) => {
    const trimmed = name.trim();
    if (trimmed.length > 0 && trimmed.length <= 20) {
      localStorage.setItem("guestName", trimmed);
      setGuestName(trimmed);
    }
  };

  if (authLoading) {
    return {
      id: "",
      name: "",
      isGuest: true,
      isLoading: true,
      updateName: () => {},
    };
  }

  if (user) {
    return {
      id: user.id,
      name: user.firstName && user.lastName 
        ? `${user.firstName} ${user.lastName}` 
        : user.email?.split("@")[0] || "Player",
      profileImageUrl: user.profileImageUrl || undefined,
      isGuest: false,
      isLoading: false,
      updateName: () => {},
    };
  }

  return {
    id: guestId,
    name: guestName,
    isGuest: true,
    isLoading: false,
    updateName: updateGuestName,
  };
}
