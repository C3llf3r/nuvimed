export async function getCurrentPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocalizacion no disponible en este navegador'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Permiso de ubicacion denegado'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Ubicacion no disponible'));
            break;
          case error.TIMEOUT:
            reject(new Error('Tiempo de espera agotado'));
            break;
          default:
            reject(new Error('Error al obtener ubicacion'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}
