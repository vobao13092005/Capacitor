export type GeoNote = {
  id: string;
  title: string;
  description?: string;
  lat: number;
  lng: number;
  createdAt: number;
};

const KEY = "geo_notes_v1";

export const loadNotes = (): GeoNote[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
};

export const saveNotes = (list: GeoNote[]) => {
  localStorage.setItem(KEY, JSON.stringify(list));
};
