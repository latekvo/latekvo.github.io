import type { Stats } from "../lib/stats";

export const links = {
  github: "https://github.com/latekvo",
  linkedin: "https://www.linkedin.com/in/ignacy-latka/",
  x: "https://x.com/latekvo",
  email: "latkaignacy@gmail.com",
  swm: "https://swmansion.com",
};

export interface Work {
  title: string;
  href: string;
  years: string;
  body: string;
  meta: (stats: Stats) => string[];
}

export const work: Work[] = [
  {
    title: "Argent",
    href: "https://github.com/software-mansion/argent",
    years: "2026 – now",
    body: "Gives AI assistants direct control of iOS simulators, Android emulators, TVs and Electron apps. Top committer: brought up Android, Electron, Linux, Windows, HarmonyOS and foldable iOS simulators; built tool scripting, the network inspector and Argent Lens.",
    meta: (s) => [
      `${s.argentStars} stars`,
      `${s.argentDownloads} downloads / mo`,
      `${s.argentPRs} PRs`,
    ],
  },
  {
    title: "React Native Gesture Handler",
    href: "https://github.com/software-mansion/react-native-gesture-handler",
    years: "2024 – 2025",
    body: "Native-driven gestures for React Native. Built Pressable, ReanimatedSwipeable and ReanimatedDrawerLayout, keyboard support on web, and retired Hammer.js. Cut the 2.22.1, 2.23 and 2.27 releases.",
    meta: (s) => [
      `${s.rnghStars} stars`,
      `${s.rnghDownloads} downloads / mo`,
      `${s.rnghPRs} PRs`,
    ],
  },
  {
    title: "Radon IDE",
    href: "https://github.com/software-mansion/radon-ide",
    years: "2025 – 2026",
    body: "Turns VS Code and Cursor into a React Native IDE. Added MCP support and the tools its assistant works with: component tree, build logs, reloads, element inspector.",
    meta: (s) => [`${s.radonStars} stars`, `${s.radonPRs} PRs`],
  },
  {
    title: "Diplomat",
    href: "https://github.com/latekvo/Diplomat",
    years: "2026 – now",
    body: "My own. Lives in the menu bar and runs coding agents against a repo's review queue: reviews incoming PRs, keeps mine mergeable, runs swarm audits, and gives every agent its own simulator.",
    meta: () => ["personal", "macOS · Linux"],
  },
];

export interface Project {
  title: string;
  href: string;
  year: string;
  body: string;
}

export const projects: Project[] = [
  {
    title: "Non-circular gears",
    href: "https://github.com/latekvo/freecad.noncirculargears",
    year: "2026",
    body: "FreeCAD workbench: give it a gear-ratio function, get two meshing gears.",
  },
  {
    title: "Orbit",
    href: "https://github.com/latekvo/orbit",
    year: "2026",
    body: "Mirrors Android live activities to a laptop over LAN and Bluetooth LE.",
  },
  {
    title: "TTGL",
    href: "https://github.com/latekvo/Surveillance-Data-Synthesis",
    year: "2025",
    body: "Work in progress: tracking objects from live CCTV onto a central map. C++, YOLOv10.",
  },
  {
    title: "ResearchChain",
    href: "https://github.com/latekvo/ResearchChain",
    year: "2024",
    body: "Multi-agent web research: crawls, summarises, and grows its own knowledge store.",
  },
  {
    title: "LocalChatDev",
    href: "https://github.com/latekvo/LocalChatDev",
    year: "2023",
    body: "ChatDev rewired to run on self-hosted models.",
  },
  {
    title: "Web Chess",
    href: "https://github.com/latekvo/web-chess",
    year: "2022",
    body: "Multiplayer chess, server and client from scratch. School contest semi-finalist.",
  },
];

export const path: { year: string; text: string }[] = [
  { year: "2026", text: "Argent. Started Diplomat." },
  { year: "2025", text: "Radon IDE's AI tooling." },
  { year: "2024", text: "Joined Software Mansion. Gesture Handler." },
  { year: "2023", text: "LLM side projects." },
  { year: "2020", text: "First commit: an installable, very crappy OS." },
];
