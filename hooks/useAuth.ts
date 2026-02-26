"use client";

import { useState, useEffect } from "react";
import { isLoggedIn, clearTokens, setTokens } from "@/lib/auth";
import { login as apiLogin, register as apiRegister } from "@/lib/api";

export function useAuth() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(isLoggedIn());
  }, []);

  async function login(email: string, password: string) {
    const tokens = await apiLogin(email, password);
    setTokens(tokens.access_token, tokens.refresh_token);
    setLoggedIn(true);
    return tokens;
  }

  async function register(email: string, password: string) {
    const tokens = await apiRegister(email, password);
    setTokens(tokens.access_token, tokens.refresh_token);
    setLoggedIn(true);
    return tokens;
  }

  function logout() {
    clearTokens();
    setLoggedIn(false);
    window.location.href = "/login";
  }

  return { loggedIn, login, register, logout };
}
