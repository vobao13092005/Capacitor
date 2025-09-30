import { Geolocation, Position } from "@capacitor/geolocation";
import { Capacitor } from "@capacitor/core";

function toPosition(coords: GeolocationCoordinates): Position {
  return {
    coords: {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy ?? 0,
      altitude: coords.altitude ?? null,
      altitudeAccuracy: coords.altitudeAccuracy ?? null,
      heading: coords.heading ?? null,
      speed: coords.speed ?? null,
    },
    timestamp: Date.now(),
  } as Position;
}

export async function requestCurrentPosition(): Promise<Position> {
  // WEB: dùng navigator.geolocation
  if (Capacitor.getPlatform() === "web") {
    // Kiểm tra hỗ trợ geolocation
    if (!("geolocation" in navigator)) {
      throw new Error("Trình duyệt không hỗ trợ định vị. Vui lòng cập nhật trình duyệt.");
    }

    // Kiểm tra permission trước khi gọi
    try {
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({name: 'geolocation'});
        if (permission.state === 'denied') {
          throw new Error("Quyền định vị bị từ chối. Vui lòng bật lại trong cài đặt trình duyệt.");
        }
      }
    } catch (permError) {
      console.warn("Không thể kiểm tra permission:", permError);
    }

    // Lần 1: Thử với high accuracy ngay từ đầu cho GPS tốt hơn
    try {
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          reject(new Error("Timeout khi lấy vị trí với độ chính xác cao"));
        }, 15000); // Tăng timeout cho high accuracy

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeoutId);
            console.log("GPS thành công với độ chính xác:", pos.coords.accuracy, "mét");
            resolve(pos.coords);
          },
          (err) => {
            clearTimeout(timeoutId);
            reject(err);
          },
          { 
            enableHighAccuracy: true, // Bật high accuracy ngay từ đầu
            timeout: 12000,
            maximumAge: 0 // Không dùng cache, luôn lấy vị trí mới
          }
        );
      });
      return toPosition(coords);
    } catch (err: any) {
      console.warn("High accuracy thất bại, thử low accuracy:", err);
      
      // Lần 2: Nếu high accuracy thất bại, thử low accuracy
      try {
        const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
          const timeoutId = setTimeout(() => {
            reject(new Error("Timeout với low accuracy"));
          }, 10000);

          navigator.geolocation.getCurrentPosition(
            (pos) => {
              clearTimeout(timeoutId);
              console.log("GPS thành công với low accuracy:", pos.coords.accuracy, "mét");
              resolve(pos.coords);
            },
            (e) => {
              clearTimeout(timeoutId);
              reject(e);
            },
            { 
              enableHighAccuracy: false, 
              timeout: 8000,
              maximumAge: 30000 // Cho phép cache 30s
            }
          );
        });
        return toPosition(coords);
      } catch (e: any) {
        console.warn("Low accuracy cũng thất bại:", e);
        
        // Lần 3: Thử lần cuối với cài đặt rất khoan dung
        try {
          const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
            const timeoutId = setTimeout(() => {
              reject(new Error("Timeout cuối cùng"));
            }, 25000);

            navigator.geolocation.getCurrentPosition(
              (pos) => {
                clearTimeout(timeoutId);
                resolve(pos.coords);
              },
              (err) => {
                clearTimeout(timeoutId);
                reject(err);
              },
              { 
                enableHighAccuracy: false, 
                timeout: 20000,
                maximumAge: 300000 // Cache 5 phút
              }
            );
          });
          return toPosition(coords);
        } catch (finalError: any) {
          // Ném lỗi chi tiết với hướng dẫn
          const code = typeof finalError?.code === "number" ? finalError.code : "UNKNOWN";
          const map: Record<number, string> = {
            1: "Quyền định vị bị từ chối. Vui lòng bật lại trong cài đặt trình duyệt.",
            2: "Không xác định được vị trí. Có thể do:\n• Tín hiệu GPS yếu (thử ra ngoài)\n• Dịch vụ định vị bị tắt\n• Vấn đề kết nối mạng",
            3: "Quá thời gian chờ. Vui lòng thử lại.",
          };
          throw new Error(map[code] || finalError?.message || "Không lấy được vị trí. Vui lòng thử lại.");
        }
      }
    }
  }

  // ANDROID/iOS (trong app Capacitor)
  const perm = await Geolocation.checkPermissions();
  if (perm.location !== "granted") {
    const ask = await Geolocation.requestPermissions();
    if (ask.location !== "granted") throw new Error("Bạn đã từ chối quyền vị trí.");
  }
  return Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
}
