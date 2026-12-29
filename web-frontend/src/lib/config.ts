const url = (value: string | undefined, fallback: string) => (value || fallback).replace(/\/$/, '');

/** Addresses of the backend services. Set them at build time (see .env.example). */
export const API_URL = url(import.meta.env.VITE_API_URL, 'http://localhost:3000');
export const AI_AGENTS_URL = url(import.meta.env.VITE_AI_AGENTS_URL, 'http://localhost:8000');
export const ML_API_URL = url(import.meta.env.VITE_ML_API_URL, 'http://localhost:8001');

/** 100ms room for vet video calls. Without it the call page runs as a demo. */
export const HMS_ROOM_CODE: string = import.meta.env.VITE_HMS_ROOM_CODE || '';
