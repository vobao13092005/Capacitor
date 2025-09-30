# Capacitor_geo_notes

## 🌍 Geo-Notes — Capacitor + React + Leaflet

Ứng dụng demo ghi chú kèm tọa độ GPS, hiển thị trên bản đồ.  
Người dùng có thể **Check-in** để lưu ghi chú kèm vị trí, xem lại trên bản đồ và danh sách.  
Có hỗ trợ **lọc theo bán kính** và **mở Google/Apple Maps** để dẫn đường.

---

## 🚀 Khởi tạo nhanh

```bash
# 1. Tạo project React + Vite (TypeScript)
npm create vite@latest geo-notes -- --template react-ts
cd geo-notes

# 2. Cài dependencies chính
npm install
npm install @capacitor/core @capacitor/cli @capacitor/geolocation leaflet
npm install -D @types/leaflet

# 3. Khởi tạo Capacitor
npx cap init "Geo Notes" "com.example.geonotes" --web-dir=dist

# 4. Thêm Android/iOS
npx cap add android
# npx cap add ios (nếu cần)
