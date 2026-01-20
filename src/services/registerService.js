// src/services/registerService.js
import { AUTH_API_URL } from "./api"; // Importer depuis api.js

export async function registerUser({ username, email, password, first_name, last_name }) {
  try {
    const response = await fetch(`${AUTH_API_URL}/register/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password, first_name, last_name }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(JSON.stringify(errorData));
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Erreur lors de l'inscription :", error);
    throw error;
  }
}