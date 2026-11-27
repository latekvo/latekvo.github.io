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
    href: "https://github.com/software-mansion-labs/Diplomat",
    years: "2026 – now",
    body: "Started on my own account, now at Software Mansion Labs. Lives in the menu bar and runs coding agents against a repo's review queue: reviews incoming PRs, keeps mine mergeable, runs swarm audits, and gives every agent its own simulator.",
    meta: () => ["Software Mansion Labs", "macOS · Linux"],
  },
];
