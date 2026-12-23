// Distances in centimetres. Aim both softboxes at the middle of the bouquet.
// Flux is specified as diffuse irradiance at that point in linear RGB.
export const rig = {
  ambient: [0.33, 0.35, 0.38],
  lights: [
    { position: [-40, 72, 45], radius: 27, flux: [0.98, 0.95, 0.91] },
    { position: [50, 40, -33], radius: 19, flux: [0.43, 0.4, 0.36] },
  ],
}
