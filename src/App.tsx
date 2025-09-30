import { useCallback, useEffect, useMemo, useState } from "react";
import MapView from "./components/MapView";
import NoteForm from "./components/NoteForm";
import NoteList from "./components/NoteList";
import { requestCurrentPosition } from "./lib/geo";
import { loadNotes, saveNotes, GeoNote } from "./lib/storage";
import { haversineMeters } from "./lib/distance";

export default function App() {
  const [center, setCenter] = useState<{lat:number;lng:number}|null>(null);
  const [notes, setNotes] = useState<GeoNote[]>(() => loadNotes());
  const [radius, setRadius] = useState<number>(0); // m
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  useEffect(() => { saveNotes(notes); }, [notes]);

  const getMyLocation = useCallback(async (useFallback = false) => {
    if (isLoadingLocation) return;
    
    setIsLoadingLocation(true);
    
    if (useFallback) {
      // Sử dụng vị trí mặc định (Hà Nội)
      const fallbackLocation = { lat: 21.0278, lng: 105.8342 };
      setCenter(fallbackLocation);
      setUsingFallback(true);
      setIsLoadingLocation(false);
      return;
    }
    
    // Thử lấy GPS thực sự
    setUsingFallback(false);
    
    try {
      console.log("Đang thử lấy vị trí GPS thực...");
      const pos = await requestCurrentPosition();
      console.log("Thành công lấy GPS:", {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: new Date(pos.timestamp).toLocaleString()
      });
      
      // Kiểm tra xem có phải vị trí hợp lệ không
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      
      if (lat && lng && lat !== 0 && lng !== 0) {
        setCenter({ lat, lng });
        setUsingFallback(false);
        setGpsAccuracy(pos.coords.accuracy || null);
        console.log("✅ Đã cập nhật vị trí GPS thành công");
      } else {
        throw new Error("Tọa độ GPS không hợp lệ (0,0)");
      }
    } catch (e:any) {
      console.error("GPS thất bại:", e);
      const message = e?.message || "Không lấy được vị trí.";
      
      // Hiển thị lỗi và cho người dùng quyết định
      const useDefault = confirm(`Lỗi GPS: ${message}\n\nBạn có muốn sử dụng vị trí mặc định (Hà Nội) không?\n\nNhấn OK = Dùng Hà Nội\nNhấn Cancel = Thử lại sau`);
      
      if (useDefault) {
        console.log("Người dùng chọn fallback");
        const fallbackLocation = { lat: 21.0278, lng: 105.8342 };
        setCenter(fallbackLocation);
        setUsingFallback(true);
        setGpsAccuracy(null);
      } else {
        console.log("Người dùng từ chối fallback");
        // Không set center, giữ nguyên trạng thái hiện tại
      }
    } finally {
      setIsLoadingLocation(false);
    }
  }, [isLoadingLocation]);

  // Chỉ gọi getMyLocation một lần khi khởi động với auto-fallback
  useEffect(() => { 
    if (!center) {
      // Tự động thử GPS và fallback nếu cần thiết (chỉ lần đầu)
      const initLocation = async () => {
        try {
          const pos = await requestCurrentPosition();
          setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setUsingFallback(false);
        } catch (e) {
          console.warn("GPS khởi tạo thất bại, dùng Hà Nội");
          const fallbackLocation = { lat: 21.0278, lng: 105.8342 };
          setCenter(fallbackLocation);
          setUsingFallback(true);
        }
      };
      initLocation();
    }
  }, []); // Chỉ chạy một lần

  const onCheckIn = async (v:{title:string;description?:string}) => {
    try {
      // Nếu không có center, thử lấy vị trí trước
      if (!center) {
        await getMyLocation();
        if (!center) return; // Nếu vẫn không có, dừng lại
      }
      
      let lat, lng;
      
      if (usingFallback || !navigator.geolocation) {
        // Sử dụng vị trí hiện tại trên bản đồ
        lat = center.lat;
        lng = center.lng;
      } else {
        // Thử lấy vị trí GPS thực tế
        try {
          const pos = await requestCurrentPosition();
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch {
          // Nếu lỗi, sử dụng vị trí hiện tại
          lat = center.lat;
          lng = center.lng;
        }
      }
      
      const n: GeoNote = {
        id: crypto.randomUUID(),
        title: v.title,
        description: v.description,
        lat,
        lng,
        createdAt: Date.now()
      };
      setNotes(prev => [n, ...prev]);
    } catch (e:any) {
      console.error("Lỗi check-in:", e);
      alert("Không thể tạo ghi chú. Vui lòng thử lại.");
    }
  };

  const filtered = useMemo(() => {
    if (!radius || !center) return notes;
    return notes.filter(n => haversineMeters(center, {lat:n.lat, lng:n.lng}) <= radius);
  }, [notes, radius, center]);

  const openExternalMaps = (n: GeoNote) => {
    const isApple = /iPad|iPhone|Macintosh/.test(navigator.userAgent);
    const g = `https://www.google.com/maps?q=${n.lat},${n.lng}`;
    const a = `http://maps.apple.com/?ll=${n.lat},${n.lng}`;
    window.open(isApple ? a : g, "_blank");
  };

  return (
    <div style={{ maxWidth: 920, margin: "0 auto", padding: 16, display: "grid", gap: 12 }}>
      <h1>Geo-Notes</h1>

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr auto auto auto auto" }}>
        <button 
          onClick={() => {
            console.log("Người dùng nhấn 'Lấy vị trí GPS'");
            getMyLocation(false);
          }} 
          disabled={isLoadingLocation}
          style={{ 
            backgroundColor: isLoadingLocation ? "#ccc" : "#007bff",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: isLoadingLocation ? "not-allowed" : "pointer"
          }}
        >
          {isLoadingLocation ? "Đang lấy vị trí..." : "Lấy vị trí GPS"}
        </button>

        <button 
          onClick={async () => {
            console.log("Refresh GPS với độ chính xác cao");
            setIsLoadingLocation(true);
            try {
              // Thử multiple lần để có vị trí chính xác hơn
              const positions = [];
              for (let i = 0; i < 3; i++) {
                try {
                  const pos = await requestCurrentPosition();
                  positions.push(pos);
                  console.log(`Lần ${i + 1}: ${pos.coords.latitude}, ${pos.coords.longitude} (accuracy: ${pos.coords.accuracy}m)`);
                } catch (e) {
                  console.warn(`Lần ${i + 1} thất bại:`, e);
                }
              }
              
              if (positions.length > 0) {
                // Chọn vị trí có độ chính xác cao nhất
                const bestPos = positions.reduce((best, current) => 
                  (current.coords.accuracy || 9999) < (best.coords.accuracy || 9999) ? current : best
                );
                
                console.log("Vị trí tốt nhất:", bestPos.coords.latitude, bestPos.coords.longitude, "accuracy:", bestPos.coords.accuracy);
                setCenter({ lat: bestPos.coords.latitude, lng: bestPos.coords.longitude });
                setUsingFallback(false);
              }
            } catch (e) {
              console.error("Refresh GPS thất bại:", e);
            } finally {
              setIsLoadingLocation(false);
            }
          }} 
          disabled={isLoadingLocation}
          style={{ 
            backgroundColor: isLoadingLocation ? "#ccc" : "#6f42c1",
            color: "white",
            border: "none",
            padding: "8px 12px",
            borderRadius: "4px",
            cursor: isLoadingLocation ? "not-allowed" : "pointer",
            fontSize: "12px"
          }}
        >
          🎯 GPS chính xác
        </button>
        
        <button 
          onClick={() => {
            console.log("Người dùng nhấn 'Dùng Hà Nội'");
            getMyLocation(true);
          }} 
          disabled={isLoadingLocation}
          style={{ 
            backgroundColor: "#28a745",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: isLoadingLocation ? "not-allowed" : "pointer"
          }}
        >
          Dùng Hà Nội
        </button>

        <button 
          onClick={() => {
            if (center) {
              const url = `https://www.google.com/maps/@${center.lat},${center.lng},18z`;
              window.open(url, '_blank');
            }
          }} 
          disabled={!center}
          style={{ 
            backgroundColor: "#17a2b8",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: !center ? "not-allowed" : "pointer",
            fontSize: "12px"
          }}
        >
          Xem trên Maps
        </button>
        
        <div>
          <label style={{ marginRight: 8 }}>Bán kính lọc (m):</label>
          <input
            type="number" min={0} step={100}
            value={radius}
            onChange={e=>setRadius(Number(e.target.value||0))}
            style={{ width: 140 }}
          />
        </div>
      </div>

      {center && (
        <div style={{ 
          padding: "8px 12px", 
          backgroundColor: usingFallback ? "#fff3cd" : "#e7f3ff", 
          borderRadius: "4px", 
          fontSize: "14px",
          border: `1px solid ${usingFallback ? "#ffeaa7" : "#bee5eb"}`
        }}>
          {usingFallback ? "🏢 Vị trí mặc định" : "📍 Vị trí GPS"}: {center.lat.toFixed(6)}, {center.lng.toFixed(6)}
          {usingFallback && (
            <div style={{ fontSize: "12px", color: "#856404", marginTop: "4px" }}>
              Đang sử dụng vị trí Hà Nội làm mặc định
            </div>
          )}
          {!usingFallback && (
            <div style={{ fontSize: "12px", color: "#004085", marginTop: "4px" }}>
              Vị trí GPS thực từ thiết bị của bạn
              {gpsAccuracy && ` • Độ chính xác: ±${Math.round(gpsAccuracy)}m`}
              {center.lat > 15 && center.lat < 17 && center.lng > 107 && center.lng < 110 && " (Khu vực Đà Nẵng)"}
              {center.lat > 20 && center.lat < 22 && center.lng > 105 && center.lng < 106 && " (Khu vực Hà Nội)"}
              {center.lat > 10 && center.lat < 11 && center.lng > 106 && center.lng < 107 && " (Khu vực TP.HCM)"}
              {gpsAccuracy && gpsAccuracy > 100 && (
                <div style={{ color: "#856404", marginTop: "2px" }}>
                  ⚠️ Độ chính xác thấp. Thử "🎯 GPS chính xác" để cải thiện
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <NoteForm onSubmit={onCheckIn}/>
      <MapView center={center} notes={filtered} radiusMeters={radius}/>
      <h2>Danh sách ghi chú ({filtered.length})</h2>
      <NoteList
        notes={filtered}
        onNavigate={openExternalMaps}
        onDelete={id => setNotes(prev => prev.filter(n => n.id !== id))}
      />
    </div>
  );
}
