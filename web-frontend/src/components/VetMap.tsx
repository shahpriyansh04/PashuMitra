import { useEffect, useRef } from 'react';

interface VetMapProps {
  pincode: string;
}

const VetMap = ({ pincode }: VetMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Mock veterinarian locations around Wayanad
    const vetLocations = [
      { lat: 11.6854, lng: 76.1320, name: 'Dr. Rajesh Kumar', specialty: 'Poultry Specialist' },
      { lat: 11.7401, lng: 76.0734, name: 'Dr. Lakshmi Menon', specialty: 'Livestock Veterinarian' },
      { lat: 11.6097, lng: 76.0817, name: 'Dr. Suresh Babu', specialty: 'Farm Animal Health' },
    ];

    // Initialize map
    const initMap = () => {
      if (window.google) {
        const center = { lat: 11.6854, lng: 76.1320 }; // Wayanad center
        
        const map = new window.google.maps.Map(mapRef.current!, {
          zoom: 11,
          center: center,
          mapTypeId: window.google.maps.MapTypeId.ROADMAP,
          styles: [
            {
              featureType: 'all',
              elementType: 'geometry.fill',
              stylers: [{ color: '#f5f5f5' }]
            },
            {
              featureType: 'water',
              elementType: 'geometry',
              stylers: [{ color: '#c9d9e8' }]
            }
          ]
        });

        // Add markers for veterinarians
        vetLocations.forEach((vet) => {
          const marker = new window.google.maps.Marker({
            position: { lat: vet.lat, lng: vet.lng },
            map: map,
            title: vet.name,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="16" cy="16" r="12" fill="#3B82F6" stroke="#ffffff" stroke-width="2"/>
                  <text x="16" y="20" text-anchor="middle" fill="white" font-size="12" font-weight="bold">V</text>
                </svg>
              `),
              scaledSize: new window.google.maps.Size(32, 32),
            }
          });

          const infoWindow = new window.google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; max-width: 200px;">
                <h4 style="margin: 0 0 4px 0; color: #1f2937; font-size: 14px; font-weight: 600;">${vet.name}</h4>
                <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 12px;">${vet.specialty}</p>
                <div style="display: flex; gap: 4px;">
                  <button style="background: #10b981; color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">Call</button>
                  <button style="background: #3b82f6; color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">Video</button>
                  <button style="background: #6b7280; color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">Message</button>
                </div>
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(map, marker);
          });
        });

        // Add a center marker for current location
        new window.google.maps.Marker({
          position: center,
          map: map,
          title: 'Your Farm Location',
          icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                <circle cx="16" cy="16" r="12" fill="#10B981" stroke="#ffffff" stroke-width="2"/>
                <text x="16" y="20" text-anchor="middle" fill="white" font-size="12" font-weight="bold">F</text>
              </svg>
            `),
            scaledSize: new window.google.maps.Size(32, 32),
          }
        });
      }
    };

    // Load Google Maps script if not already loaded
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&callback=initMap`;
      script.async = true;
      script.defer = true;
      (window as any).initMap = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }

    return () => {
      if ((window as any).initMap) {
        delete (window as any).initMap;
      }
    };
  }, [pincode]);

  return (
    <div className="w-full h-full rounded-lg overflow-hidden">
      <div ref={mapRef} className="w-full h-full bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-slate-600 font-medium">Veterinarian Location Map</p>
          <p className="text-sm text-slate-500 mt-1">Showing nearby veterinarians in {pincode}</p>
          <div className="mt-3 text-xs text-slate-400">
            <p>🟢 Your Farm Location</p>
            <p>🔵 Veterinarians</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VetMap;