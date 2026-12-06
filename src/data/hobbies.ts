// The Hobbies section. Photos are added with tools/image.sh <source image> <hobby id> <name>, as
// for the timeline, whose item ids a hobby's id must not repeat. The first photo is the cover.
import type { Photo } from "./timeline.ts";

export interface Hobby {
  id: string;
  title: string;
  text: string;
  images: Photo[];
}

// How the section lays them out; each is a component in src/components/hobbies/.
export const layout: "mosaic" | "rows" | "covers" = "mosaic";

export const hobbies: Hobby[] = [
  {
    id: "motorcycle",
    title: "Motorcycle",
    text: "I ride a Honda CB500X: to AGH, to work, and out at night.",
    images: [
      {
        src: "/media/motorcycle/junction.webp",
        alt: "View over the handlebars of a white motorcycle, stopped at a junction under traffic lights, with red autumn bushes beside the road and a blue sky",
        caption: "On the way to AGH, October 2026",
      },
      {
        src: "/media/motorcycle/tank.webp",
        alt: "Looking down at the white tank, dash and right glove of the motorcycle beside a wall of red ivy, the rider's shadow on the pavement",
        caption: "The white tank and dash, October 2026",
      },
      {
        src: "/media/motorcycle/rain.webp",
        alt: "A rainy night road under orange street lights, seen through a windscreen covered in raindrops",
        caption: "Rain at night, October 2026",
      },
      {
        src: "/media/motorcycle/low-sun.webp",
        alt: "A low sun over a wide empty road, a large office building and traffic lights above, from the motorcycle's seat",
        caption: "Low sun on the way to work, November 2026",
      },
      {
        src: "/media/motorcycle/overpass.webp",
        alt: "A curve at night under a lit glass footbridge, the motorcycle's yellow-lit dash and tank in front",
        caption: "An evening ride, November 2026",
      },
      {
        src: "/media/motorcycle/city-rain.webp",
        alt: "Red tail lights and blue city lights smeared across a wet windscreen at night, glass office towers to the left",
        caption: "City lights through a wet windscreen, November 2026",
      },
    ],
  },
  {
    id: "urbex",
    title: "Urban exploration",
    text: "Abandoned industrial sites, at night.",
    images: [
      {
        src: "/media/urbex/pipes.webp",
        alt: "A stack of large concrete pipe rings in torchlight on fresh snow, bare trees behind them against an orange night sky",
        caption: "Concrete pipes in the snow, January 2026",
      },
      {
        src: "/media/urbex/climb.webp",
        alt: "Two hands in red and black knitted gloves gripping the rusted, peeling rails of a steel tower, lit by a head torch",
        caption: "Climbing a rusted steel tower",
      },
      {
        src: "/media/urbex/beams.webp",
        alt: "Looking up past rusted steel cross-beams and concrete into the dark, through a fisheye lens",
        caption: "Inside the tower's frame",
      },
      {
        src: "/media/urbex/ruin.webp",
        alt: "The collapsed steel roof frame of a ruined building, silhouetted against an orange night sky above bare trees",
        caption: "A collapsed roof frame against the night sky",
      },
      {
        src: "/media/urbex/graffiti.webp",
        alt: "Torchlight on the open end of a concrete pipe lying in snow, its inside covered in red and blue graffiti",
        caption: "Graffiti inside a pipe",
      },
      {
        src: "/media/urbex/ladder.webp",
        alt: "A ladder running up a narrow shaft between two rusted, peeling steel rails",
        caption: "The ladder up the tower",
      },
    ],
  },
];
