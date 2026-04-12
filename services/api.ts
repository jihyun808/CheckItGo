/**
 * API 클라이언트 — 백엔드(Express)와 통신하는 공통 모듈
 *
 * 모든 화면에서 import { api } from '@/services/api' 로 사용
 */

import { Platform } from 'react-native';

// 배포 환경: EXPO_PUBLIC_API_URL 환경변수 사용 (Vercel/EAS 빌드 시 설정)
// 로컬 개발: Android 에뮬레이터는 10.0.2.2, 그 외 localhost
const BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000');

let _token: string | null = null;

export function setToken(token: string | null) {
  _token = token;
}

export function getToken() {
  return _token;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (_token) {
    headers['Authorization'] = `Bearer ${_token}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Auth ──

export type AuthResponse = {
  accessToken: string;
  user: { id: string; email: string };
};

export function signup(email: string, password: string) {
  return request<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string) {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

// ── Recommend ──

export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string;
  tag: string;
  coverColor: string;
  isbn: string;
};

export type RecommendResponse = {
  reason: string;
  books: Book[];
};

export function recommend(emotion: string, freeText: string) {
  return request<RecommendResponse>('/api/recommend', {
    method: 'POST',
    body: JSON.stringify({ emotion, freeText }),
  });
}

// ── Libraries ──

export type Library = {
  id: string;
  name: string;
  distance: number;
  loanStatus: 'available' | 'loaned';
  returnDate: string | null;
  readingRoomSeats: number;
  closingTime: string | null;
  latitude: number;
  longitude: number;
};

export type LibrariesResponse = {
  libraries: Library[];
  aiComment: string;
};

export function fetchLibraries(isbn: string, latitude: number, longitude: number) {
  return request<LibrariesResponse>('/api/libraries', {
    method: 'POST',
    body: JSON.stringify({ isbn, latitude, longitude }),
  });
}

// ── Transport ──

export type BikeStation = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceFromUser: number;
  availableBikes: number;
};

export function fetchBikes(latitude: number, longitude: number) {
  return request<{ bikeStations: BikeStation[] }>(
    `/api/bikes?latitude=${latitude}&longitude=${longitude}`,
  );
}

export type NearbyBus = {
  busNumber: string;
  latitude: number;
  longitude: number;
};

export function fetchBuses(latitude: number, longitude: number) {
  return request<{ nearbyBuses: NearbyBus[] }>(
    `/api/buses?latitude=${latitude}&longitude=${longitude}`,
  );
}

export function fetchSeats(libraryId: string) {
  return request<{ seats: number }>(`/api/seats?libraryId=${libraryId}`);
}

// ── Bike Return ──

export type BikeReturn = {
  stationName: string;
  distance: number;
  availableSlots: number;
};

export function fetchBikeReturn(latitude: number, longitude: number) {
  return request<BikeReturn>(
    `/api/bike-return?latitude=${latitude}&longitude=${longitude}`,
  );
}

// ── Review ──

export type ReviewResponse = {
  nextBooks: Book[];
};

export function submitReview(bookIsbn: string, comment: string) {
  return request<ReviewResponse>('/api/review', {
    method: 'POST',
    body: JSON.stringify({ bookIsbn, comment }),
  });
}
