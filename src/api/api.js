// src/api/api.js
import { CATALOG_API_URL } from "../services/api"; // Utiliser le nouveau fichier

export async function fetchBooks() {
  const response = await fetch(`${CATALOG_API_URL}/books/`);
  return response.json();
}

export async function fetchAuthors() {
  const response = await fetch(`${CATALOG_API_URL}/authors/`);
  return response.json();
}