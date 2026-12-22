// The cup. Every drink was photographed in the same cup, on the same spot, by the same camera, so one
// set of measurements (shares of the picture's width and height) fits them all: the drink can change
// inside the cup, a topping can lie in it, a pearl can fall through its mouth.
export const CUP = {
  /** Width over height of the picture. */
  ratio: 1121 / 1884,
  /** The drink's surface, an ellipse. */
  surface: { cx: 0.501, cy: 0.082, rx: 0.42, ry: 0.034 },
  /** Where the lowest layer ends, and where the pearls that some drinks come with end. */
  floor: 0.975, bed: 0.745,
} as const;
