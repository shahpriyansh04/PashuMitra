import { aiApi } from './api';

export interface Place {
  lat: number;
  lng: number;
  district: string;
  state: string;
}

const cache = new Map<string, Promise<Place>>();

/** Coordinates, district and state of an Indian pincode */
export function getPlace(pincode: string): Promise<Place> {
  if (!cache.has(pincode)) {
    const request = aiApi.get(`/pincode/${pincode}`).then((response) => response.data.data as Place);
    request.catch(() => cache.delete(pincode));
    cache.set(pincode, request);
  }
  return cache.get(pincode)!;
}
