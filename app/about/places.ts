/** Places on the globe. `side` is where the label sits so neighbours never overlap. */
export const PLACES: { name: string; location: [number, number]; side: "left" | "right" | "below" | "above" }[] = [
  { name: "Taiwan", location: [23.7, 121], side: "right" },
  { name: "Shanghai", location: [31.23, 121.47], side: "right" },
  { name: "Shenzhen", location: [22.54, 114.06], side: "left" },
  { name: "Beijing", location: [39.9, 116.4], side: "left" },
  { name: "Hong Kong", location: [22.32, 114.17], side: "below" },
  { name: "Ho Chi Minh City", location: [10.82, 106.63], side: "left" },
  { name: "Singapore", location: [1.35, 103.82], side: "left" },
  { name: "Jakarta", location: [-6.2, 106.82], side: "right" },
  { name: "Champaign", location: [40.12, -88.24], side: "left" },
  { name: "New York", location: [40.71, -74.01], side: "right" },
];
