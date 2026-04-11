/**
 * Leaflet + OpenStreetMap 기반 웹 지도 컴포넌트
 * - 현재 위치 (파란색)
 * - 도서관 (빨간색)
 * - 자전거 대여소 (초록색)
 * - 버스 (주황색)
 */

import React, { useEffect, useRef } from "react";
import { Platform, View, Text, StyleSheet } from "react-native";

export interface MapMarker {
  lat: number;
  lng: number;
  type: "user" | "library" | "bike" | "bus";
  label?: string;
  info?: string;
}

interface WebMapProps {
  center: { lat: number; lng: number };
  markers: MapMarker[];
  height?: number;
}

const MARKER_COLORS: Record<MapMarker["type"], string> = {
  user: "#3B82F6",
  library: "#EF4444",
  bike: "#22C55E",
  bus: "#F97316",
};

const MARKER_LABELS: Record<MapMarker["type"], string> = {
  user: "📍",
  library: "📚",
  bike: "🚲",
  bus: "🚌",
};

export function WebMap({ center, markers, height = 260 }: WebMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const initialFitDone = useRef(false);

  // Leaflet CSS + JS 로드
  useEffect(() => {
    if (Platform.OS !== "web") return;

    // CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // JS
    if (!(window as any).L) {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => initMap();
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, []);

  function initMap() {
    const L = (window as any).L;
    if (!L || !containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([center.lat, center.lng], 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    mapRef.current = map;
    updateMarkers();
  }

  // 마커 업데이트
  useEffect(() => {
    updateMarkers();
  }, [markers, center]);

  function updateMarkers() {
    const L = (window as any).L;
    const map = mapRef.current;
    if (!L || !map) return;

    // 기존 마커 제거 (user 마커 제외)
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    const bounds: [number, number][] = [];
    const userMarker = markers.find((m) => m.type === "user");
    const otherMarkers = markers.filter((m) => m.type !== "user");

    // 유저 마커: 실시간 위치 업데이트 (부드럽게 이동)
    if (userMarker) {
      const size = 32;
      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width:${size}px; height:${size}px; border-radius:50%;
          background:${MARKER_COLORS.user}; border:3px solid white;
          display:flex; align-items:center; justify-content:center;
          font-size:${size * 0.5}px; box-shadow:0 2px 8px rgba(59,130,246,0.5);
          z-index:1000; animation: pulse 2s infinite;
        ">${MARKER_LABELS.user}</div>
        <style>
          @keyframes pulse {
            0%,100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.4); }
            50% { box-shadow: 0 0 0 12px rgba(59,130,246,0); }
          }
        </style>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      if (userMarkerRef.current) {
        userMarkerRef.current.setLatLng([userMarker.lat, userMarker.lng]);
        userMarkerRef.current.setIcon(icon);
      } else {
        userMarkerRef.current = L.marker([userMarker.lat, userMarker.lng], { icon, zIndexOffset: 1000 }).addTo(map);
        userMarkerRef.current.bindPopup('<strong>내 현재 위치</strong>');
      }
      bounds.push([userMarker.lat, userMarker.lng]);
    }

    // 기타 마커 (도서관/자전거/버스)
    otherMarkers.forEach((m) => {
      const color = MARKER_COLORS[m.type];
      const emoji = MARKER_LABELS[m.type];
      const size = 26;

      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width:${size}px; height:${size}px; border-radius:50%;
          background:${color}; border:2px solid white;
          display:flex; align-items:center; justify-content:center;
          font-size:${size * 0.5}px; box-shadow:0 2px 6px rgba(0,0,0,0.3);
        ">${emoji}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([m.lat, m.lng], { icon }).addTo(map);

      if (m.label || m.info) {
        const popup = `<div style="font-size:12px;min-width:100px;">
          <strong>${m.label || ""}</strong>
          ${m.info ? `<br/><span style="color:#666">${m.info}</span>` : ""}
        </div>`;
        marker.bindPopup(popup);
      }

      markersRef.current.push(marker);
      bounds.push([m.lat, m.lng]);
    });

    // 첫 로드 시에만 모든 마커가 보이도록 bounds 조정
    if (!initialFitDone.current && bounds.length > 0) {
      initialFitDone.current = true;
      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
      } else {
        map.setView(bounds[0], 15);
      }
    }
  }

  if (Platform.OS !== "web") {
    return (
      <View style={[styles.fallback, { height }]}>
        <Text style={styles.fallbackText}>지도는 웹에서만 지원됩니다</Text>
      </View>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: `${height}px`,
        borderRadius: "16px",
        overflow: "hidden",
      }}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: "#EEF2E6",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    fontSize: 13,
    color: "#9CA3AF",
  },
});
