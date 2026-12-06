import argentPoster from "../assets/work/argent-poster.webp?url";
import argentVideo from "../assets/work/argent.mp4?url";
import diplomatPoster from "../assets/work/diplomat-poster.webp?url";
import radonPoster from "../assets/work/radon-poster.webp?url";
import radonVideo from "../assets/work/radon.mp4?url";
import rnghPoster from "../assets/work/rngh-poster.webp?url";
import rnghVideo from "../assets/work/rngh.mp4?url";

export const links = {
  github: "https://github.com/latekvo",
  linkedin: "https://www.linkedin.com/in/ignacy-latka/",
  x: "https://x.com/latekvo",
  email: "latkaignacy@gmail.com",
};

export interface Work {
  title: string;
  href: string;
  years: string;
  // what it does, in one line
  body: string;
  // a muted loop over its poster, or the poster alone
  preview: { poster: string; video?: string };
}

export const work: Work[] = [
  {
    title: "Argent",
    href: "https://github.com/software-mansion/argent",
    years: "2026 – now",
    body: "Lets AI agents drive and debug apps on simulators, emulators and TVs.",
    preview: { poster: argentPoster, video: argentVideo },
  },
  {
    title: "React Native Gesture Handler",
    href: "https://github.com/software-mansion/react-native-gesture-handler",
    years: "2024 – 2025",
    body: "Native touch and gesture handling for React Native apps.",
    preview: { poster: rnghPoster, video: rnghVideo },
  },
  {
    title: "Radon IDE",
    href: "https://github.com/software-mansion/radon-ide",
    years: "2025 – 2026",
    body: "Turns VS Code and Cursor into an IDE for React Native.",
    preview: { poster: radonPoster, video: radonVideo },
  },
  {
    title: "Diplomat",
    href: "https://github.com/software-mansion-labs/Diplomat",
    years: "2026 – now",
    body: "A menu-bar app whose coding agents review PRs and fix new issues.",
    preview: { poster: diplomatPoster },
  },
];
