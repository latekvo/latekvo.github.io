// The timeline, the Projects photo library and Events, as of the build date.
// Text fields accept inline HTML; alt text is plain text.
//
// periods  What filled each lane, one at a time. Drawn as bars on the timeline.
//   id      periods that share an id, one starting the month after the other ends, are one
//           thing that moved lanes (drawn joined)
//   lane    "primary" | "secondary" | "tertiary" (see lanes)
//   title, sub, text   label, second line, and the short note shown on hover
//   start   "YYYY-MM";  end: "YYYY-MM" (inclusive) or "now"
//   phases  optional [{ title, start }]: named stretches inside the bar
//   item    optional id of an item whose photos the hover card shows
//   link    optional URL for the card's title when there is no item
//   now     optional [{ title, url, start? }]: what's under way in it, listed under Now in
//           place of sub; start defaults to the period's
//
// items    Projects and events. Each one is a dot on the timeline (or one dot per milestone),
//          a tile in Projects if it has photos, and a row in Events if kind is "event".
//   id, lane, title;  short: optional label for the dot
//   kind    "event" for one-time things (hackathons, talks, contests); default is a project
//   date    "YYYY-MM";  end: optional, for projects that ran a while
//   agents  true if coding agents wrote most of it (drawn as a ring instead of a dot)
//   feature show it large in Projects
//   text    one or two sentences
//   links   [{ label, url }]
//   images  [{ src, alt, caption }]. Add files with tools/image.sh, which writes
//           public/media/<id>/<name>.webp plus a -sm thumbnail. The first one shown is the cover.
//   milestones  optional [{ date, label, text, images: [indices into images], agents }].
//               Without milestones the item gets one dot at its date.
// Anything dated after the build stays hidden until a later build: an item, a milestone, and
// photos that only later milestones show. An item whose milestones are all later waits for
// the first. The deploy workflow rebuilds weekly.

export interface Lane {
  id: string;
  label: string;
}
export interface Period {
  id: string;
  lane: string;
  title: string;
  sub?: string;
  text?: string;
  start: string;
  end?: string;
  phases?: { title: string; start: string }[];
  item?: string;
  link?: string;
  now?: { title: string; url: string; start?: string }[];
}
export interface Photo {
  src: string;
  alt: string;
  caption?: string;
}
export interface Milestone {
  date: string;
  label?: string;
  text?: string;
  images?: number[];
  agents?: boolean;
}
export interface Item {
  id: string;
  lane: string;
  title: string;
  short?: string;
  kind?: "event";
  date: string;
  end?: string;
  agents?: boolean;
  feature?: boolean;
  text: string;
  links?: { label: string; url: string }[];
  images?: Photo[];
  milestones?: Milestone[];
}

export const lanes: Lane[] = [
  { id: "primary", label: "Primary" },
  { id: "secondary", label: "Secondary" },
  { id: "tertiary", label: "Tertiary" },
];

export const periods: Period[] = [
  {
    id: "technikum",
    lane: "primary",
    title: "Technical School No. 7",
    sub: "ZSE nr 1, Kraków",
    start: "2020-09",
    end: "2024-02",
    text: "Five-year technical high school, IT class.",
  },
  {
    id: "swm",
    lane: "primary",
    title: "Software Mansion",
    sub: "Software engineer",
    start: "2024-03",
    end: "now",
    text: "Won the company's app competition and started as an intern in March 2024. Full-time since June 2024, except part-time during my final school year.",
    link: "https://swmansion.com",
    phases: [
      { title: "Gesture Handler", start: "2024-03" },
      { title: "Radon AI", start: "2025-02" },
      { title: "Radon IDE", start: "2025-09" },
      { title: "Argent", start: "2026-03" },
      { title: "Diplomat", start: "2026-06" },
    ],
    now: [
      { title: "It's a secret", url: "#contact" },
      {
        title: "Argent",
        url: "https://github.com/software-mansion/argent",
        start: "2026-03",
      },
      {
        title: "Diplomat",
        url: "https://github.com/software-mansion-labs/Diplomat",
        start: "2026-06",
      },
      {
        title: "Radon",
        url: "https://github.com/software-mansion/radon-ide",
        start: "2025-02",
      },
    ],
  },
  {
    id: "volunteer",
    lane: "secondary",
    title: "Children's University",
    sub: "Volunteer",
    start: "2019-12",
    end: "2020-08",
    text: "Helped prepare Saturday science classes for children at Kraków universities.",
  },
  {
    id: "komtek-2022",
    lane: "secondary",
    title: "KOMTEK",
    sub: "IT intern",
    start: "2022-08",
    end: "2022-08",
    text: "Summer job at a Kraków computer store. I repaired and built PCs, and hooked its website up to GPT-3 for product descriptions.",
  },
  {
    id: "dover",
    lane: "secondary",
    title: "Dover Fueling Solutions",
    sub: "Web developer intern",
    start: "2023-04",
    end: "2023-05",
    text: "Four-week internship on Angular web tools and Azure pipelines. Graded 6/6.",
  },
  {
    id: "komtek-2023",
    lane: "secondary",
    title: "KOMTEK",
    sub: "Sales and IT intern",
    start: "2023-07",
    end: "2023-07",
    text: "Second summer at the store. Automated label printing in Python, made listings and product videos.",
  },
  {
    id: "technikum",
    lane: "secondary",
    title: "Technical School No. 7",
    sub: "ZSE nr 1, Kraków",
    start: "2024-03",
    end: "2025-06",
    text: "Finished school alongside work.",
  },
  {
    id: "ai-pr-reviews",
    lane: "secondary",
    title: "PR reviews for an AI lab",
    sub: "Contract",
    start: "2025-07",
    end: "2025-09",
    text: "Wrote reference fixes for open-source issues and ranked AI-generated pull requests against them.",
  },
  {
    id: "uj",
    lane: "secondary",
    title: "Jagiellonian University",
    sub: "Applied Computer Science",
    start: "2025-10",
    end: "2026-06",
    text: "One year while working full-time, before moving to Biomedical Engineering at AGH.",
  },
  {
    id: "agh",
    lane: "secondary",
    title: "AGH University of Krakow",
    sub: "Biomedical Engineering",
    start: "2026-10",
    end: "now",
    text: "First year, next to a full-time job.",
    now: [
      {
        title: "Biomedical Engineering",
        url: "https://www.eaiib.agh.edu.pl/inzynieria-biomedyczna/",
      },
      { title: "KN E-Moto", url: "https://e-moto.agh.edu.pl/" },
      { title: "KN Spectrum", url: "https://spectrum.agh.edu.pl/" },
    ],
  },
  {
    id: "gunmo",
    lane: "tertiary",
    title: "gunmo",
    sub: "C++ game",
    start: "2022-03",
    end: "2022-09",
    item: "gunmo",
  },
  {
    id: "jet-engine",
    lane: "tertiary",
    title: "Jet engine mock-up",
    sub: "3D printing",
    start: "2022-12",
    end: "2023-05",
    item: "jet-engine",
  },
  {
    id: "messenger",
    lane: "tertiary",
    title: "Messenger",
    sub: "Angular, Node",
    start: "2023-06",
    end: "2023-11",
    item: "messenger",
  },
  {
    id: "researchchain",
    lane: "tertiary",
    title: "Research&shy;Chain",
    sub: "Team lead",
    start: "2024-02",
    end: "2024-07",
    item: "researchchain",
  },
  {
    id: "recruitment",
    lane: "tertiary",
    title: "Automated recruitment",
    start: "2024-08",
    end: "2024-09",
    item: "recruitment",
  },
  {
    id: "parts-monitor",
    lane: "tertiary",
    title:
      '<span class="redacted" title="You can ask me about it">Redacted</span>',
    sub: "Freelance",
    start: "2024-11",
    end: "2025-06",
    item: "parts-monitor",
  },
  {
    id: "ttgl",
    lane: "tertiary",
    title: "Surveillance Data Synthesis",
    start: "2025-10",
    end: "2025-11",
    item: "ttgl",
  },
  {
    id: "lndviz",
    lane: "tertiary",
    title: "lndviz",
    start: "2025-12",
    end: "2026-02",
    item: "lndviz",
  },
  {
    id: "kairos",
    lane: "tertiary",
    title: "Kairos",
    sub: "Amperisk, co-founder",
    start: "2026-03",
    end: "2026-06",
    item: "kairos",
  },
  {
    id: "freecad",
    lane: "tertiary",
    title: "FreeCAD",
    sub: "Ornithopter",
    start: "2026-07",
    end: "now",
    text: "Modelling in FreeCAD: a prosthetic knee joint in July, then an ornithopter.",
    item: "ornithopter",
    now: [
      {
        title: "Ornithopter",
        url: "https://latekvo.github.io/Ornithopter-Differential-Motion-Study/",
        start: "2026-08",
      },
      {
        title: "Non-circular gearbox",
        url: "https://github.com/latekvo/freecad.noncirculargears",
        start: "2026-08",
      },
      { title: "Knee Prosthetic", url: "#prosthetic-knee" },
    ],
  },
];

export const items: Item[] = [
  {
    id: "pi-calculator",
    lane: "primary",
    title: "3blue-1brown-pi-calculator",
    short: "Pi from collisions",
    date: "2021-03",
    text: "A school physics project in Rust after 3Blue1Brown's colliding blocks: a light block between a wall and one 100<sup>d</sup> times heavier, where the number of elastic collisions spells out pi. Set to five digits, it draws all 314,159 of them in ASCII.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/3blue-1brown-pi-calculator",
      },
    ],
    images: [
      {
        src: "/media/pi-calculator/output.webp",
        alt: "Excerpts of terminal output: rows of dots with a small block drawn as ))))) and a large block as (((((, the large block pushing toward the wall while the Kolizje counter climbs from 0 to 314159, ending with the line Finalna liczba kolizji: 314159",
        caption: "Excerpts from one run with five digits set",
      },
    ],
  },
  {
    id: "js-render",
    lane: "primary",
    title: "js-render",
    date: "2021-06",
    text: "A wireframe cube spinning on an HTML canvas for IT class, in plain JavaScript, with the yaw, pitch and roll rotation matrix multiplied out by hand and a perspective divide for depth.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/js-render" }],
    images: [
      {
        src: "/media/js-render/cube.webp",
        alt: "A wireframe cube with diagonal edges drawn in thin black lines on a white canvas, under the Polish heading Renderowanie sześcianu 3D on a grey page",
        caption: "Running in Chromium, November 2026",
      },
    ],
  },
  {
    id: "web-chess",
    kind: "event",
    lane: "primary",
    title: "Web Chess",
    date: "2023-01",
    text: "Multiplayer chess with its own rules engine, built in five weeks for a school contest. Reached the semi-final.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/web-chess" }],
    images: [
      {
        src: "/media/web-chess/board.webp",
        alt: "Pink and brown chessboard a few moves into a game with the last-moved knight highlighted, next to register, login and create-new buttons",
        caption: "Screenshot from the 2023 README",
      },
      {
        src: "/media/web-chess/lobby.webp",
        alt: "Chessboard in the starting position beside a panel showing the demo user bob and an open game by alice with rating 1500 and a join button",
        caption:
          "Lobby with an open game, run in November 2026 with demo accounts",
      },
    ],
  },
  {
    id: "web-classes",
    lane: "primary",
    title: "Web class projects",
    date: "2023-09",
    text: "Plain JavaScript pages from school web classes. Each new cog in the cog toy sizes itself to mesh with its neighbour.",
    images: [
      {
        src: "/media/technikum/cog-toy.webp",
        alt: "Black gears of several sizes meshing on a white page, with an Add New button in the middle",
        caption: "Cog toy, web class project, 2023",
      },
      {
        src: "/media/technikum/cog-toy-turning.webp",
        alt: "Animation: the meshed gears turning, each neighbour in the opposite direction",
        caption: "Every cog turns at its gear ratio",
      },
      {
        src: "/media/technikum/clock.webp",
        alt: "Web page on a striped beige background showing 'wtorek, 19 września 2023', the time 10:10:08 and an analog clock",
        caption: "Date and clock page, web class, September 2023",
      },
    ],
  },
  {
    id: "swm-docs",
    lane: "primary",
    title: "Reanimated and Gesture Handler docs",
    short: "Internship",
    date: "2024-03",
    text: "A draggable, resizable title for the Reanimated docs landing page, still live, and gesture-state charts for the Gesture Handler docs.",
    links: [
      {
        label: "Reanimated docs",
        url: "https://docs.swmansion.com/react-native-reanimated/",
      },
    ],
    images: [
      {
        src: "/media/swm/reanimated-title.webp",
        alt: "Reanimated docs landing page: the word Reanimated sits in a dashed selection box with corner handles, dragged above the heading and enlarged, over a purple and pink landscape with a running horse",
        caption:
          "Interactive title on the Reanimated docs, my first PR, March 2024",
      },
      {
        src: "/media/swm/reanimated-title-drag.webp",
        alt: "Animation: a cursor drags a corner handle to enlarge the Reanimated title, moves the whole box up, then puts it back",
        caption: "Drag a corner to resize, drag the middle to move",
      },
      {
        src: "/media/swm/state-flow-chart.webp",
        alt: "Gesture Handler docs 'State flows' section: Pan and LongPress state machines side by side, Pan lit at ACTIVE in green, LongPress at BEGAN and FAILED in red, a draggable circle below",
        caption:
          "Interactive gesture-state flow chart for the Gesture Handler docs, March 2024",
      },
    ],
  },
  {
    id: "rngh",
    lane: "primary",
    title: "React Native Gesture Handler",
    short: "Gesture Handler",
    date: "2024-06",
    end: "2025-09",
    text: "On the Gesture Handler team, in Kotlin, Objective-C and TypeScript. 80 merged PRs and four releases.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/software-mansion/react-native-gesture-handler",
      },
      {
        label: "Docs",
        url: "https://docs.swmansion.com/react-native-gesture-handler/",
      },
      {
        label: "My PRs",
        url: "https://github.com/software-mansion/react-native-gesture-handler/pulls?q=is%3Apr+author%3Alatekvo+is%3Amerged",
      },
    ],
    images: [
      {
        src: "/media/rngh/examples.webp",
        alt: "Three screens of the Gesture Handler example app in a phone-sized browser window: a message list with one row swiped open to More, Flag and More buttons; a Pressable held down, with its hit and press areas drawn around it; a pink drawer open over a dimmed screen",
        caption:
          "ReanimatedSwipeable, Pressable and ReanimatedDrawerLayout in the example app, on the web",
      },
      {
        src: "/media/rngh/swipeable.webp",
        alt: "Animation: a finger swipes a message row left to reveal More, Flag and More buttons, closes it, then swipes another row right to reveal Archive",
        caption: "ReanimatedSwipeable in the example I rewrote for it",
      },
      {
        src: "/media/rngh/pressable-sizing-fix.webp",
        alt: "Before and after screenshots from an iOS simulator. In each, Gesture Handler's Pressable is on the left and React Native's on the right; before, several of the left ones collapse to thin lines; after, both columns match",
        caption:
          "Pressable sizing to its children, before and after my fix (2024)",
      },
      {
        src: "/media/rngh/team.webp",
        alt: "The 'Gesture Handler Team' heading above my photo, name and @latekvo handle, cropped from the library's docs",
        caption: "Listed on the Gesture Handler team in the 2.x docs",
      },
    ],
    milestones: [
      {
        date: "2024-06",
        label: "Swipeable",
        text: "Rewrote the Swipeable example for the new API, then built ReanimatedSwipeable.",
        images: [1],
      },
      {
        date: "2024-07",
        label: "Pressable",
        text: "A new Pressable built on gestures.",
        images: [0, 2],
      },
      {
        date: "2024-11",
        label: "Drawer layout",
        text: "ReanimatedDrawerLayout, with its docs page.",
        images: [0],
      },
      {
        date: "2025-02",
        label: "SVG hit-testing",
        text: "Made gestures on react-native-svg shapes hit-test the shape itself.",
        images: [3],
      },
      {
        date: "2025-07",
        label: "Release 2.27",
        text: "Rewrote Pressable's event handling, then cut 2.27.0 and 2.27.1.",
        images: [],
      },
    ],
  },
  {
    id: "radon-ai",
    lane: "primary",
    title: "Radon AI",
    date: "2025-02",
    end: "2025-08",
    text: "AI features for Radon IDE. I built the Python RAG server that keeps React Native library docs indexed for editor agents.",
    links: [
      {
        label: "Radon AI docs",
        url: "https://radon.swmansion.com/docs/features/radon-ai",
      },
      {
        label: "MCP support PR",
        url: "https://github.com/software-mansion/radon-ide/pull/1100",
      },
    ],
    images: [
      {
        src: "/media/radon-ai/prototype.webp",
        alt: "Yellow 'Radon AI' logo above an 'Ask Radon AI...' input box",
        caption: "Chat prototype on day two of the R&D week, Feb 2025",
      },
      {
        src: "/media/radon-ai/mcp-tools.webp",
        alt: "Two VS Code Copilot chats calling the RadonAi MCP server's view_screenshot and query_documentation tools",
        caption: "MCP support (#1100), released in Radon IDE 1.8 in June 2025",
      },
      {
        src: "/media/radon-ai/cursor-docs.webp",
        alt: "Radon docs section 'Usage in Cursor': a Cursor agent calls query_documentation and explains CSS animations in Reanimated 4",
        caption: "Radon AI docs, captured Nov 2026",
      },
      {
        src: "/media/radon-ai/query-docs.webp",
        alt: "Radon IDE chat where the agent runs 'Query documentation' for 'reanimated linear transitions' and gets doc snippets back",
        caption: "An agent querying the docs index (Radon docs video)",
      },
    ],
    milestones: [
      {
        date: "2025-02",
        label: "R&D week",
        text: "Chat prototype over React Native library docs, built in four days with a colleague.",
        images: [0],
      },
      {
        date: "2025-06",
        label: "Radon IDE 1.8",
        text: "MCP server for Cursor and VS Code agents, with screenshot and docs-search tools.",
        images: [1, 2, 3],
      },
    ],
  },
  {
    id: "radon",
    lane: "primary",
    title: "Radon IDE",
    date: "2025-09",
    end: "2026-03",
    text: "Core team of Radon IDE, the VS Code and Cursor extension for React Native. Owned its agent tools: logs, reload, component tree and network inspector.",
    links: [
      { label: "Radon IDE", url: "https://radon.swmansion.com" },
      {
        label: "Maestro docs",
        url: "https://radon.swmansion.com/docs/features/maestro-integration",
      },
      { label: "GitHub", url: "https://github.com/software-mansion/radon-ide" },
    ],
    images: [
      {
        src: "/media/radon/crash-debug.webp",
        alt: "Radon IDE: the chat answers 'Why did the app just crash?' with a JSON parse error on line 90, next to an iPhone simulator showing the same error",
        caption:
          "Agent reading the app logs to explain a crash (docs video, Jan 2026)",
      },
      {
        src: "/media/radon/inspector-chat.webp",
        alt: "Element inspector popover over a periodic-table demo app, with the chat printing the selected component's props",
        caption: "'Reference in chat' from the element inspector, Dec 2025",
      },
      {
        src: "/media/radon/maestro.webp",
        alt: "A Maestro flow.yaml next to Radon IDE running the test on a paywall screen, with an 'Abort Maestro test' button",
        caption: "Maestro test run, from the docs video, Jan 2026",
      },
    ],
    milestones: [
      {
        date: "2025-12",
        label: "Reference in chat",
        text: "Sends the inspected element to the agent's chat.",
        images: [1],
      },
      {
        date: "2026-01",
        label: "Docs videos",
        text: "Recorded the docs videos for the AI features and Maestro tests.",
        images: [0, 2],
      },
    ],
  },
  {
    id: "argent",
    lane: "primary",
    title: "Argent",
    date: "2026-03",
    end: "now",
    text: "MCP server and CLI that lets coding agents run, debug and profile apps on simulators, emulators, TVs and desktop. I joined two weeks after a colleague started it.",
    links: [
      { label: "argent.swmansion.com", url: "https://argent.swmansion.com" },
      { label: "GitHub", url: "https://github.com/software-mansion/argent" },
    ],
    images: [
      {
        src: "/media/argent/knots-demo.webp",
        alt: "A coding agent's terminal next to an iPhone simulator showing a blue 3D T(3,3) three-component link, with a 'Verified' card and an agent timer",
        caption: "Reference demo I recorded for Close the Loop, Sep 2026",
      },
      {
        src: "/media/argent/lens.webp",
        alt: "Argent Lens window: cards with header and tab-bar variants connected to a simulator running a Pokémon list app",
        caption: "Argent Lens, from its launch video, Jul 2026",
      },
      {
        src: "/media/argent/loop.webp",
        alt: "Agent session log with gesture-tap, describe and screenshot-diff calls next to baseline and current screenshots",
        caption: "The test loop, from the Close the Loop trailer",
      },
      {
        src: "/media/argent/close-the-loop.webp",
        alt: "Title card 'Close the Loop. The Argent challenge by Software Mansion' over liquid silver",
        caption: "Close the Loop trailer, Oct 2026",
      },
      {
        src: "/media/argent/site.webp",
        alt: "Argent website hero: 'Close the loop with Argent' and the npx @swmansion/argent init command",
        caption: "argent.swmansion.com, captured Nov 2026",
      },
    ],
    milestones: [
      {
        date: "2026-04",
        label: "Argent on npm",
        text: "Public release, with the network tools I ported from Radon IDE.",
        images: [4],
      },
      {
        date: "2026-05",
        label: "Android",
        text: "Android emulator support.",
        images: [],
        agents: true,
      },
      {
        date: "2026-06",
        label: "Argent Lens",
        text: "Shows several UI variants on the running app to pick from.",
        images: [1],
        agents: true,
      },
      {
        date: "2026-10",
        label: "Close the Loop",
        text: "Trailer and reference demo for Argent's public build-and-test contest.",
        images: [3, 0, 2],
      },
    ],
  },
  {
    id: "appcontrolbench",
    lane: "primary",
    title: "AppControlBench",
    date: "2026-06",
    end: "2026-08",
    agents: true,
    text: "Public benchmark of how well LLM agents operate real iOS apps, and how much depends on the device tool they get. I built the first pipeline and site.",
    links: [
      {
        label: "appcontrolbench.swmansion.com",
        url: "https://appcontrolbench.swmansion.com",
      },
      {
        label: "GitHub",
        url: "https://github.com/software-mansion/app-control-bench",
      },
    ],
    images: [
      {
        src: "/media/appcontrolbench/site.webp",
        alt: "AppControlBench site header: pixel-font title and 'Compare models, tools, cost, and test runs across real iOS app-control tasks'",
        caption: "appcontrolbench.swmansion.com, captured Nov 2026",
      },
      {
        src: "/media/appcontrolbench/run.webp",
        alt: "Run explorer: a gpt-5.4-mini run with argent opening Bluesky's Feeds tab, with the judge verdict, five steps, final frame and full trace",
        caption: "One run in the run explorer",
      },
      {
        src: "/media/appcontrolbench/method.webp",
        alt: "Methodology section: arrange, act, capture, judge, with an Element task graded 1.0 and its final screenshot",
        caption: "How a run is graded",
      },
      {
        src: "/media/appcontrolbench/leaderboard.webp",
        alt: "Leaderboard table of model and tool configurations with completion rate, time per run, cost per run and task outcome bars",
        caption:
          "Public leaderboard, captured Nov 2026, with Qwen runs added after launch",
      },
    ],
    milestones: [
      {
        date: "2026-08",
        label: "AppControl&shy;Bench",
        text: "Published with 720 runs: two models at two effort levels each, with Argent, agent-device or no device tool, on 60 tasks.",
        images: [0, 1, 2, 3],
      },
    ],
  },
  {
    id: "diplomat",
    lane: "primary",
    title: "Diplomat",
    date: "2026-06",
    end: "now",
    agents: true,
    text: "Agent system that maintains repos. It reviews PRs, keeps branches mergeable, and reproduces and fixes new issues. Each agent gets its own simulator.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/software-mansion-labs/Diplomat",
      },
    ],
    images: [
      {
        src: "/media/diplomat/panel.webp",
        alt: "Diplomat panel for software-mansion/argent: banned prompt-injection senders, running agent tasks and PR shortcuts",
        caption: "Main panel (demo data, from the README)",
      },
      {
        src: "/media/diplomat/devices.webp",
        alt: "Devices screen: phones and tablets held by agents, allocator daemon settings and a remote device pool",
        caption: "Device allocator: one simulator per agent",
      },
      {
        src: "/media/diplomat/goals.webp",
        alt: "Goals: issues and PRs for 'iPhone Duo support' and 'Fire TV remote input' drawn as chains with Observe and Automate buttons",
        caption: "Goals on the Tasks screen",
      },
    ],
    milestones: [
      {
        date: "2026-06",
        label: "Diplomat",
        text: "Started as a menu-bar applet with four Argent triage tools.",
        images: [0],
      },
      {
        date: "2026-11",
        label: "Software Mansion Labs",
        text: "Moved from my GitHub account to Software Mansion Labs.",
        images: [1, 2],
      },
    ],
  },
  {
    id: "oi-2023",
    lane: "secondary",
    kind: "event",
    title: "Olympiad in Informatics, stage I",
    short: "Informatics Olympiad",
    date: "2023-10",
    end: "2023-11",
    text: "My C++ solutions to the first stage of the 31st Polish Olympiad in Informatics, written over the month-long round, several of them in more than one version.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/oioioi-2023" }],
  },
  {
    id: "virtual-museum",
    kind: "event",
    lane: "secondary",
    title: "Virtual Museum",
    date: "2023-11",
    text: "Won Software Mansion's React Native app competition with this Art Institute of Chicago app, built in ten days. The prize was an internship.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/art-institute-of-chicago-app",
      },
    ],
    images: [
      {
        src: "/media/virtual-museum/screens.webp",
        alt: "Three Android phone screens of the app on a beige backdrop: an 'Art of the day' card with a bronze statue of a cowboy on a bucking horse, image tiles for Animals, Cats and Sculptures, and a search results list with starred favourites",
        caption: "Art of the day, categories and search, November 2023",
      },
      {
        src: "/media/virtual-museum/art-of-the-day.webp",
        alt: "Phone screen showing the Art of the day card: Frederic Remington's The Bronco Buster with its description and a save star, the search bar above and the tab bar below",
        caption: "Art of the day",
      },
    ],
  },
  {
    id: "graduation",
    kind: "event",
    lane: "secondary",
    title: "Technical school diploma",
    short: "Diploma",
    date: "2025-06",
    text: "Qualified as IT Technician and Software Developer Technician, scoring 94 to 95% on all three state exams.",
  },
  {
    id: "stealth-game",
    lane: "secondary",
    title: "Stealth game",
    date: "2026-01",
    text: "Final project for the C course at Jagiellonian University. ANSI C and ncurses, with guard vision cones that stop at walls.",
    links: [
      {
        label: "stealth game",
        url: "https://github.com/latekvo/Stealth-Game-Ncurses-C",
      },
    ],
    images: [
      {
        src: "/media/uj/stealth-game.webp",
        alt: "Terminal game: grey walls, black rooms and red vision cones fanning out from guards, with green debug coordinates",
        caption: "Stealth game, C course final project, 2026",
      },
      {
        src: "/media/uj/stealth-patrol.webp",
        alt: "Animation: guards turn and their red vision cones sweep across the rooms, cut off by walls",
        caption: "Guards sweeping their vision cones",
      },
    ],
  },
  {
    id: "mindustry-pl",
    lane: "tertiary",
    title: "Mindustry translation",
    date: "2019-01",
    text: "First open-source pull request. Polish strings for Mindustry, merged on 1 January 2019.",
    links: [
      {
        label: "Pull request",
        url: "https://github.com/Anuken/Mindustry/pull/386",
      },
    ],
  },
  {
    id: "ravenos",
    lane: "tertiary",
    title: "RavenOS",
    date: "2020-11",
    text: "First repo. A would-be operating system in C++ with a shell and a small block-based scripting language.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/RavenOS" }],
    images: [
      {
        src: "/media/ravenos/day-one.webp",
        alt: "Terminal window titled RavenOS 0.1.0 showing the info command: an ASCII-art raven, system version 0.1.0 and kernel name kernelTestVersion",
        caption: "First build (10 Nov 2020), rebuilt and run in November 2026",
      },
    ],
  },
  {
    id: "smaller-projects",
    lane: "tertiary",
    title: "Smaller-Projects",
    date: "2021-01",
    end: "2021-04",
    text: "Early terminal programs in C++ and Rust: Snake and Sokoban on raw termios input, an ASCII plotter for complexity curves and trig functions, and a grid line-of-sight tracer.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/Smaller-Projects" },
    ],
    images: [
      {
        src: "/media/smaller-projects/cosine-plot.webp",
        alt: "Terminal output of the function plotter: a cosine wave drawn in asterisks across an 80 by 40 grid of backtick dots, with row numbers 0 to 39 on the left and the label 2: 1: cos(n) underneath",
        caption: "The ASCII plotter drawing cos(n), run in November 2026",
      },
    ],
  },
  {
    id: "evolution",
    lane: "tertiary",
    title: "evolution-algo",
    date: "2021-02",
    text: "Evolutionary algorithm in Rust. A thousand simulated jumpers per round, and the best one is mutated into the next.",
    links: [
      {
        label: "GitHub (v0)",
        url: "https://github.com/latekvo/evolution-algo-0",
      },
      {
        label: "GitHub (v1)",
        url: "https://github.com/latekvo/evolution-algo-1",
      },
    ],
    images: [
      {
        src: "/media/evolution/laps.webp",
        alt: "Terminal output headed 'Laps: 159', listing laps 0 to 21 with each lap's top contender's score, jump share and power share",
        caption: "A run in November 2026: best jumper of each round",
      },
    ],
  },
  {
    id: "armbot",
    lane: "tertiary",
    title: "armBot",
    date: "2021-02",
    text: "A Discord bot in Rust on serenity 0.8, with a prefix-based command parser and Polish help, info, source and change-prefix commands; a timed poll command was started but left as a stub.",
  },
  {
    id: "turmoil",
    lane: "tertiary",
    title: "turmoil",
    date: "2021-05",
    end: "2021-07",
    text: "The front end of a compiled language I designed, with Rust-like syntax: keyword, type and operator tables, a hand-written binary search tree for lookups, and a lexer that splits source into labelled tokens. It stopped before code generation.",
  },
  {
    id: "plain-sight",
    lane: "tertiary",
    title: "plain-sight",
    date: "2021-08",
    text: "Hides a message in the lowest bits of an image, at pixel positions picked by a seed. C++.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/plain-sight" }],
    images: [
      {
        src: "/media/plain-sight/split.webp",
        alt: "Square split image: on the left a photo of jet-engine parts on a wooden floor, on the right the same photo's lowest-bit plane, black with scattered coloured dots",
        caption: "A photo carrying 1 KB of text, and its lowest bits",
      },
      {
        src: "/media/plain-sight/bit-planes.webp",
        alt: "Three panels: the carrier photo with the text hidden, its noisy lowest-bit plane before encoding, and the mostly black lowest-bit plane after",
        caption:
          "Lowest bits before and after: the tool clears them, then writes the message bits",
      },
    ],
  },
  {
    id: "uniform-flood",
    lane: "tertiary",
    title: "sfml-uniform-flood",
    short: "uniform-flood",
    date: "2021-09",
    text: "A flood-fill simulation in C++ with SFML on a 50 by 50 grid: water spreads from one corner a tile per frame, flows around a walled room, and the tiles it never reached are marked as dry interior. The room's door is its own object that re-runs the fill when toggled.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/sfml-uniform-flood" },
    ],
    images: [
      {
        src: "/media/uniform-flood/wavefront.webp",
        alt: "Square tile grid: blue-grey water covers the upper left, a diagonal line of yellow updating tiles crosses the grid, mint tiles not yet reached fill the lower right, and a dark-walled square room with a door on its left side sits in the middle",
        caption: "Water spreading past the room, one tile per frame",
      },
      {
        src: "/media/uniform-flood/filled.webp",
        alt: "The same grid fully covered in blue-grey water except the dark-walled room, whose interior is light grey",
        caption: "Finished fill: the room is marked dry",
      },
    ],
  },
  {
    id: "triaflux",
    lane: "tertiary",
    title: "triaflux",
    date: "2021-09",
    text: "An SFML visualisation that precomputes about 44,000 triangles with one angle of 90° or more, in 0.3° steps, and plots how far each one's centroid sits from its orthocenter. Two of its four planned panels were finished.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/triaflux" }],
    images: [
      {
        src: "/media/triaflux/graph.webp",
        alt: "Black panel with blue axes and a white curve that drops steeply from 36.28 at the left edge and flattens along the horizontal axis, with a small white triangle marker below the axis",
        caption: "Centroid-to-orthocenter distance across one sweep",
      },
    ],
  },
  {
    id: "moonwalk",
    lane: "tertiary",
    title: "moonwalk",
    date: "2021-10",
    text: "Moon-base builder prototype in C++ and SFML, with my own sprites.",
    images: [
      {
        src: "/media/moonwalk/base.webp",
        alt: "Hand-drawn top-down moon base of brown rooms and corridors on grey cratered ground, with a green room sprite placed on empty ground",
        caption:
          "Rebuilt and run in November 2026, with the October 2021 sprites",
      },
    ],
  },
  {
    id: "gunmo",
    lane: "tertiary",
    title: "gunmo",
    date: "2022-03",
    end: "2022-09",
    text: "Top-down survival game in C++ and SFML, with Perlin-noise terrain and enemies that carry turrets.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/gunmo-sfml" }],
    images: [
      {
        src: "/media/gunmo/chase.webp",
        alt: "Pixel-art top-down view on white: two dark enemies with turrets mounted on top closing in on the small brown player",
        caption: "July 2022 build, rebuilt and run in November 2026",
      },
    ],
    milestones: [
      {
        date: "2022-07",
        label: "Terrain",
        text: "Perlin-noise chunk generation.",
        images: [0],
      },
    ],
  },
  {
    id: "viva-forums",
    lane: "tertiary",
    title: "viva-forums",
    date: "2022-05",
    text: "Imageboard built with a friend. Express, JSON storage and cookie sessions.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/viva-forums" }],
    images: [
      {
        src: "/media/viva-forums/feed.webp",
        alt: "Forum page with three demo posts (Hello board, Moon base sketch with an image, Rules) and a posting form with image, topic and content fields",
        caption: "Run in November 2026 with demo posts",
      },
      {
        src: "/media/viva-forums/login.webp",
        alt: "The same forum page with the login popup open: username, password and remember-me fields",
        caption: "Login popup",
      },
    ],
  },
  {
    id: "tsp",
    lane: "tertiary",
    title: "Circle-squeezer TSP",
    short: "TSP heuristic",
    date: "2022-07",
    text: "Travelling-salesman heuristic. It squeezes the convex hull inward through every point, then untangles crossings with 2-opt.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/traveling-salesman-csa",
      },
    ],
    images: [
      {
        src: "/media/tsp/tour-110.webp",
        alt: "110 black points on white with a blue convex hull, green squeezed path segments and a red final tour",
        caption:
          "110 random points: hull (blue), squeezed path (green), final tour (red)",
      },
      {
        src: "/media/tsp/tour-400.webp",
        alt: "A denser set of points joined by a red tour inside a blue hull, with a few green segments",
        caption: "A larger random set",
      },
    ],
  },
  {
    id: "barotrauma",
    lane: "tertiary",
    title: "Barotrauma submarines",
    short: "Submarines",
    date: "2022-08",
    text: "Submarines and alarm wiring built in Barotrauma's editor, including a small gunship that docks under the main hull.",
    images: [
      {
        src: "/media/barotrauma/f-b-plus.webp",
        alt: "Cutaway of a large submarine titled Model F-B++, with a smaller gunship docked underneath labelled Sustainable Gunship F-Mini",
        caption: "Model F-B++ with the F-Mini docked below",
      },
      {
        src: "/media/barotrauma/f-mini.webp",
        alt: "Cutaway of a small submarine with four battery units, a manual-mode panel and a round docking hatch",
        caption: "The F-Mini gunship",
      },
      {
        src: "/media/barotrauma/alert-system.webp",
        alt: "Wiring diagram titled Modular Alert System: five chained logic modules for intruder, fire, high-pressure, breakage and flooding alarms with text outputs",
        caption: "Modular Alert System, wired in the editor",
      },
    ],
  },
  {
    id: "jet-engine",
    lane: "tertiary",
    title: "Jet engine mock-up",
    short: "Jet engine mock-up",
    date: "2022-12",
    end: "2024-06",
    text: "A non-working mock-up of a jet engine, designed in Blender and printed at home one compressor stage at a time.",
    images: [
      {
        src: "/media/jet-engine/flame.webp",
        alt: "The printed engine on a desk firing a long orange and blue flame from its exhaust end while a hand holds the gas canister that feeds it",
        caption: "Flame run, June 2024",
      },
      {
        src: "/media/jet-engine/cutaway.webp",
        alt: "Cutaway render of the engine CAD: the blue casing cut open to show black rotor discs on a shaft between stator vanes, with a red inlet cone at the front",
        caption:
          "Version 3 in Blender, cut open: seven rotor stages on one shaft",
      },
      {
        src: "/media/jet-engine/parts.webp",
        alt: "Printed parts laid out on a wooden floor: six black rotors, white stator rings, the red-faced intake ring, the shaft and the blue casing on its wooden sled",
        caption: "The printed parts before assembly",
      },
      {
        src: "/media/jet-engine/run.webp",
        alt: "Looping clip of the engine on the desk throwing a flame that flares up and dies down",
        caption: "Flame run clip, June 2024",
      },
      {
        src: "/media/jet-engine/stack.webp",
        alt: "Hands sliding a black printed rotor onto the shaft next to two white stator rings, with more stators on the floor",
        caption: "Stacking rotors and stators on the shaft",
      },
      {
        src: "/media/jet-engine/stand.webp",
        alt: "The assembled blue and white engine screwed to a plywood sled with blue printed brackets, a metal can fitted at the exhaust end",
        caption: "Assembled on its wooden sled",
      },
      {
        src: "/media/jet-engine/rotor.webp",
        alt: "Render of one compressor rotor: black twisted blades around a hexagonal hub",
        caption: "One rotor stage, rendered from the CAD",
      },
      {
        src: "/media/jet-engine/rotor-shaft.webp",
        alt: "Hands holding the engine's shaft with a black printed rotor on it, over a wooden floor with more rotors, the blue casing and two aerosol cans",
        caption: "The shaft and a rotor",
      },
      {
        src: "/media/jet-engine/flame-burst.webp",
        alt: "A burst of orange flame from the engine's exhaust in a dark room",
        caption: "Flame run in the dark, June 2024",
      },
    ],
    milestones: [
      {
        date: "2023-05",
        label: "Jet engine prints",
        text: "Printed in PETG on an Ender 3, the rotors at 0.06 mm layers.",
        images: [2, 4, 6, 1],
      },
      {
        date: "2024-06",
        label: "Mock-up flame run",
        text: "A gas flame run through the finished mock-up on its wooden sled, then entered into a competition.",
        images: [0, 3, 8, 7, 5],
      },
    ],
  },
  {
    id: "messenger",
    lane: "tertiary",
    title: "Messenger",
    date: "2023-01",
    end: "2023-11",
    text: "Chat app in Angular and Node, with messages arriving live over server-sent events. Deployed on Railway.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/angular-messenger" },
    ],
    images: [
      {
        src: "/media/messenger/chat.webp",
        alt: "Group chat 'project night' between demo users mila and tomek, with an invite link a5hqk and the member list on the right",
        caption: "Two demo accounts in a group chat, run in November 2026",
      },
      {
        src: "/media/messenger/invite.webp",
        alt: "Popup with an invite link's details over the chat window",
        caption: "Invite link details",
      },
    ],
    milestones: [
      {
        date: "2023-07",
        label: "Group chats",
        text: "Group chats, invite links and image uploads.",
        images: [0, 1],
      },
    ],
  },
  {
    id: "localchatdev",
    lane: "tertiary",
    title: "Local&shy;Chat&shy;Dev",
    date: "2024-01",
    text: "The ChatDev multi-agent framework, adapted to run on local models through Ollama.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/LocalChatDev" },
    ],
  },
  {
    id: "hotspotly",
    lane: "tertiary",
    title: "hotspotly",
    date: "2024-02",
    text: "Voronoi map of one convenience-store chain against the other grocers nearby.",
    images: [
      {
        src: "/media/hotspotly/voronoi.webp",
        alt: "Oval of green and blue Voronoi cells around green and blue dots over a blurred grey city map",
        caption:
          "Chain shops (green) vs other grocers (blue). Map data (c) OpenStreetMap contributors",
      },
    ],
  },
  {
    id: "researchchain",
    lane: "tertiary",
    title: "Research&shy;Chain",
    date: "2024-02",
    end: "2024-07",
    text: "Research tool that crawls the web, embeds what it reads and writes a summary, all on local models. I led a team of five.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/ResearchChain" },
    ],
    images: [
      {
        src: "/media/researchchain/workers.webp",
        alt: "Two terminal windows over the ResearchChain web UI: the Ollama container answering embedding requests and the summarizer worker starting up",
        caption: "Embedder and summarizer workers in Docker, June 2024",
      },
      {
        src: "/media/researchchain/crawler.webp",
        alt: "Terminal running the crawler container, counting down its queue of pages to fetch",
        caption: "Crawler worker working through its queue",
      },
      {
        src: "/media/researchchain/summary.webp",
        alt: "Result card in the web UI: prompt 'nvidia innovation', news mode, and the generated summary text",
        caption: "A summary in the web UI",
      },
    ],
    milestones: [
      {
        date: "2024-06",
        label: "Workers in Docker",
        text: "Crawler, embedder and summarizer workers running in Docker.",
        images: [0, 1, 2],
      },
    ],
  },
  {
    id: "recruitment",
    lane: "tertiary",
    title: "Automated recruitment",
    date: "2024-02",
    end: "2024-09",
    text: "Screens job candidates from recorded interviews and resumes, with local LLMs.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/Automated-Recruitment",
      },
      {
        label: "SpeedVue (first version)",
        url: "https://github.com/latekvo/SpeedVue",
      },
    ],
    images: [
      {
        src: "/media/recruitment/webui.webp",
        alt: "Web UI with a job's requirements on the left, four test resumes selected and evaluation results on the right: 3 eligible, 1 not",
        caption: "Resume screening UI, 2024 build, on its test resumes",
      },
      {
        src: "/media/recruitment/cv-verdict.webp",
        alt: "Terminal output: a template resume parsed into structured fields, then judged not eligible for a junior LLM role, with the model's reasoning",
        caption: "A test resume parsed and judged, August 2024",
      },
    ],
    milestones: [
      {
        date: "2024-02",
        label: "SpeedVue",
        text: "Whisper transcribes each interview answer, and separate LLM passes grade it.",
        images: [],
      },
      {
        date: "2024-08",
        label: "Resume screening",
        text: "Resumes parsed into structured CVs and judged against the job.",
        images: [0, 1],
      },
    ],
  },
  {
    id: "iam-policy-verifier",
    lane: "tertiary",
    title: "AWS IAM Role Policy Verifier",
    short: "IAM policy verifier",
    date: "2024-03",
    text: "A small Go library and CLI that loads AWS::IAM::Role Policy JSON files. A custom unmarshaller rejects files with missing required fields, and the library flags a statement whose Resource is a bare wildcard. Written to a task spec in under a week, with unit tests for each module and a Go fuzz test.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/AWS-IAM-RP-Verifier",
      },
    ],
  },
  {
    id: "personal-site",
    lane: "tertiary",
    title: "Personal site",
    date: "2024-04",
    text: "My first portfolio, in Astro.",
    images: [
      {
        src: "/media/personal-site/site-2024.webp",
        alt: "The 2024 site: a dark page reading 'Hi, I'm Ignacy', with social links and four project cards (Research Chain, Virtual Museum, Messenger from scratch, Chess from scratch)",
        caption: "The 2024 version",
      },
      {
        src: "/media/personal-site/hero-eroded.webp",
        alt: "Redesign hero: the name Ignacy Łątka in large type over a sharp mountain lit pink at dusk, rising from a sea of cloud",
        caption: "Prototype: a massif grown by simulated erosion, October 2026",
      },
      {
        src: "/media/personal-site/hero-tatra.webp",
        alt: "Prototype hero: the High Tatras at first light above a fog sea, with summit labels for Łomnica, Gerlach, Hawrań and Krywań, and the name set low over the fog",
        caption: "Prototype: the real High Tatras from elevation data",
      },
      {
        src: "/media/personal-site/hero-print.webp",
        alt: "Prototype hero in dense black stipple on cream paper: snowy peaks over cloud under the name",
        caption: "Prototype: black stipple on cream paper",
      },
      {
        src: "/media/personal-site/hero-photo.webp",
        alt: "Prototype hero: layered grey mountain ridges fading into mist on a pale page, with the name above",
        caption: "Prototype: misty layered ranges",
      },
    ],
    milestones: [
      {
        date: "2024-04",
        label: "Personal site",
        text: "Built in four days, with social links and four project cards, on GitHub Pages.",
        images: [0],
      },
      {
        date: "2026-10",
        label: "Site prototypes",
        text: "Five landscape hero prototypes for a redesign.",
        images: [1, 2, 3, 4],
        agents: true,
      },
      {
        date: "2026-11",
        label: "This site",
        text: "The eroded massif went live as this site, with the three-lane timeline below it.",
        images: [1],
        agents: true,
      },
    ],
  },
  {
    id: "intake-valve",
    lane: "tertiary",
    title: "Intake valve",
    date: "2024-06",
    text: "Servo-driven rotary valve for my car's air intake, designed in Blender and printed.",
    images: [
      {
        src: "/media/intake-valve/photo.webp",
        alt: "The printed valve: a red rotor with an internal ring gear sitting in a blue housing with bearings, bolts and two duct stubs",
        caption: "Printed and assembled, June 2024",
      },
      {
        src: "/media/intake-valve/gears.webp",
        alt: "Render of the valve CAD with the housing left out: a black servo drives white gears that turn the red rotor between two blue ducts",
        caption: "The servo and gear train, rendered from the CAD",
      },
    ],
  },
  {
    id: "hackyeah-2024",
    kind: "event",
    lane: "tertiary",
    title: "HackYeah 2024",
    date: "2024-09",
    text: "24-hour hackathon in a team of two. We built SafeCycling, a React Native map of cycling hazards around Kraków.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/SafeCycling" }],
    images: [
      {
        src: "/media/hackyeah-2024/screens.webp",
        alt: "Three phone screens: a home map of Kraków with hazard markers, a route through the Old Town, and the settings screen",
        caption:
          "Home, route and settings (Expo web build, OpenStreetMap in place of the iOS map)",
      },
      {
        src: "/media/hackyeah-2024/route.webp",
        alt: "Phone screen with a blue route from the Planty park towards the Main Square and a red destination pin",
        caption: "The demo route through the Old Town",
      },
    ],
  },
  {
    id: "embeddings-talk",
    kind: "event",
    lane: "tertiary",
    title: "Talk at meet.js KRK",
    short: "meet.js talk",
    date: "2024-11",
    text: "Data embedding and search with LangChain, and a live demo that finds Hacker News stories by meaning.",
    links: [
      {
        label: "Event",
        url: "https://www.meetup.com/krakowjs/events/304294369/",
      },
      {
        label: "Slides",
        url: "https://docs.google.com/presentation/d/1UGaSPwChbKAroLRkz-ZZqjz9angyPZoSqB1nVyQwZck/edit?usp=sharing",
      },
      {
        label: "Demo repo",
        url: "https://github.com/latekvo/EmbeddingsInLangchain",
      },
    ],
    images: [
      {
        src: "/media/embeddings-talk/stage.webp",
        alt: "Me holding a microphone next to a projected slide whose terminal shows the semantic query returning the matching Hacker News story; audience seen from behind",
        caption: "meet.js KRK, 28 November 2024",
      },
      {
        src: "/media/embeddings-talk/slide-embedder.webp",
        alt: "Slide diagram: an LLM runs input through encoder and decoder; an embedder keeps the encoder and pools its internal representation into the output",
        caption: "Slide: what an embedder keeps from an LLM",
      },
      {
        src: "/media/embeddings-talk/clusters-slide.webp",
        alt: "Me on stage with a microphone next to a projected slide of coloured embedding clusters, the audience in front",
        caption: "Embedding clusters, meet.js KRK",
      },
    ],
  },
  {
    id: "parts-monitor",
    lane: "tertiary",
    title:
      '<span class="redacted" title="You can ask me about it">Redacted</span>',
    short:
      'Price monitoring for <span class="redacted" title="You can ask me about it">Redacted</span>',
    date: "2024-11",
    end: "2025-06",
    text: "Freelance market-monitoring tool for a Norwegian car-parts business. It tracks competitors' prices and stock and matches their listings to the client's catalogue. The client's name stays off this site; ask me about it.",
    milestones: [
      {
        date: "2025-03",
        label: "Deployed",
        text: "Deployed for the client, with a React UI for price history.",
        images: [],
      },
    ],
  },
  {
    id: "tinyscript",
    lane: "tertiary",
    title: "tinyscript",
    date: "2025-04",
    text: "JavaScript-to-C transpiler for React Native logic. It got as far as the tokenizer.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/tinyscript" }],
    images: [
      {
        src: "/media/tinyscript/tokenizer.webp",
        alt: "Terminal: a five-line JavaScript test file, then tinyscript's token dump and its first AST rule matches",
        caption: "Tokenizer and AST rule matching on a test file",
      },
    ],
  },
  {
    id: "guided-cortex",
    lane: "tertiary",
    title: "Guided Cortex",
    date: "2025-06",
    text: "A tree of LLM agents in which each agent hires workers with a narrow brief.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/Guided-Cortex" },
    ],
    images: [
      {
        src: "/media/guided-cortex/session.webp",
        alt: "Terminal: the root agent is asked to write FizzBuzz in three languages and hires Python, Node.js and Bash developer agents. The Python worker's script stops with a SyntaxError, the Node.js worker's prints 1, 2, Fizz, 4, Buzz, and the Bash worker has not run yet",
        caption: "One run: the root agent hires three workers, June 2025",
      },
      {
        src: "/media/guided-cortex/hiring.webp",
        alt: "Terminal close-up of the root agent's hire_worker calls and the resulting agent tree",
        caption: "The agent tree after hiring",
      },
    ],
  },
  {
    id: "xmrig-armv6",
    lane: "tertiary",
    title: "XMRig on ARMv6",
    date: "2025-07",
    text: "Port of the Monero miner to 32-bit ARMv6 boards. It never got past linking.",
    links: [
      {
        label: "Branch",
        url: "https://github.com/latekvo/xmrig/tree/@latekvo/add-armv6-support",
      },
    ],
  },
  {
    id: "ttgl",
    lane: "tertiary",
    title: "Surveillance Data Synthesis",
    short: "Webcam mapping",
    date: "2025-10",
    end: "2025-12",
    text: "Runs a YOLO detector on public webcams of Kraków's Main Square and places every detection on a map. C++.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/Surveillance-Data-Synthesis",
      },
    ],
    images: [
      {
        src: "/media/ttgl/detections.webp",
        alt: "Night webcam view of Kraków's Main Square in snow, with white boxes labelled 'person' around pedestrians",
        caption: "YOLO detections on a public webcam, November 2025",
      },
      {
        src: "/media/ttgl/reference-area.webp",
        alt: "The square without snow; a green triangle with corners A, B, C drawn on the pavement and boxes around a few people",
        caption:
          "Reference triangle that ties camera pixels to map coordinates",
      },
    ],
    milestones: [
      {
        date: "2025-11",
        label: "Webcam mapping",
        text: "Detections placed on the map through three reference points per camera.",
        images: [0, 1],
      },
    ],
  },
  {
    id: "lndviz",
    lane: "tertiary",
    title: "lndviz",
    date: "2025-12",
    end: "2026-07",
    text: "Lightning Network graph viewer with a finder for expensive routes.",
    images: [
      {
        src: "/media/lndviz/graph.webp",
        alt: "Network graph: blue nodes sized by capacity with the largest labelled (bfx-lnd0, ACINQ, Kraken), green-to-red channel edges",
        caption: "Largest Lightning nodes and channels, December 2025",
      },
      {
        src: "/media/lndviz/routes.webp",
        alt: "List of costly routes between big nodes, with fees in USD and hop counts, next to the network graph",
        caption: "Expensive-route finder, March 2026",
      },
      {
        src: "/media/lndviz/dashboard.webp",
        alt: "Dark dashboard ranking routing nodes by net revenue, with new-node channel opportunities and a graph of the routing core",
        caption: "Routing-economics dashboard built by agents, July 2026",
      },
    ],
    milestones: [
      {
        date: "2025-12",
        label: "Network graph",
        text: "A snapshot of the public network, about 7,900 nodes and 20,000 channels, drawn with sigma.js.",
        images: [0],
      },
      {
        date: "2026-03",
        label: "Route finder",
        text: "Dijkstra over channel fees, priced in USD.",
        images: [1],
      },
      {
        date: "2026-07",
        label: "Routing dashboard",
        text: "Reworked into a routing-economics dashboard.",
        images: [2],
        agents: true,
      },
    ],
  },
  {
    id: "kairos",
    lane: "tertiary",
    title: "Kairos",
    date: "2026-03",
    end: "2026-07",
    text: "Acoustic camera from Amperisk, which I co-founded with one other person. ESP32 boards read the microphone arrays; I wrote most of the Three.js dashboard and designed the array frames.",
    images: [
      {
        src: "/media/kairos/array-dashboard.webp",
        alt: "A square microphone-array board on a bendy tripod in front of a laptop showing an orange heat-mapped dome",
        caption: "The first array with the dashboard, March 2026",
      },
      {
        src: "/media/kairos/desk-test.webp",
        alt: "A desk with the square microphone array beside a laptop showing the dashboard dome and a direction line",
        caption: "Desk test of the array",
      },
      {
        src: "/media/kairos/dashboard.webp",
        alt: "Kairos dashboard in simulation mode: a wireframe hemisphere with orange heat panels over a 4x4 grid of virtual microphones, a cyan ray toward the source, beamforming sliders on the left",
        caption: "The dashboard in simulation mode",
      },
      {
        src: "/media/kairos/corridor-test.webp",
        alt: "Office corridor with the test's sound source, a small white quadcopter, circled in orange in a doorway; a laptop in the foreground shows the Kairos dome with a bright spot and a direction ray",
        caption: "Indoor test with a sound source, March 2026",
      },
      {
        src: "/media/kairos/sonar-v032.webp",
        alt: "Render of a cross-shaped printed frame with a MEMS microphone clamped at the end of each arm, a blue lattice lower plate and a black ESP32 module in its holder",
        caption: "Sonar v0.3.2: four mics on a cross frame (CAD), July 2026",
      },
      {
        src: "/media/kairos/array-16.webp",
        alt: "Render of a flat square lattice frame with sixteen bolt holes in a 4x4 grid",
        caption: "16-mic array frame, 380 mm, June 2026",
      },
    ],
    milestones: [
      {
        date: "2026-03",
        label: "Kairos dashboard",
        text: "Dashboard written in a one-week sprint, then tested indoors.",
        images: [2, 3],
      },
      {
        date: "2026-03",
        label: "First array",
        text: "The first microphone array, tested with the dashboard.",
        images: [0, 1],
      },
      {
        date: "2026-06",
        label: "16-mic frame",
        text: "A 380 mm frame for sixteen microphones.",
        images: [5],
      },
      {
        date: "2026-07",
        label: "Sonar v0.3.2",
        text: "Cross-shaped four-mic frame with flexible TPU clamps.",
        images: [4],
      },
    ],
  },
  {
    id: "fpv-drone",
    lane: "tertiary",
    title: "FPV drone",
    date: "2026-03",
    end: "2026-07",
    text: "Small FPV quad, and three frame designs of my own in FreeCAD.",
    images: [
      {
        src: "/media/fpv-drone/quad.webp",
        alt: "Small black FPV quadcopter with three-blade props on a sheet of paper, beside a soldering iron, a solder spool and a tip cleaner",
        caption: "On the soldering table before a flight, July 2026",
      },
      {
        src: "/media/fpv-drone/goggles.webp",
        alt: "FPV goggles screen showing the quad's analog camera view of a corridor, with Betaflight OSD text reading DISARMED and the battery voltage",
        caption: "Camera feed in the goggles, July 2026",
      },
      {
        src: "/media/fpv-drone/frame-v2.webp",
        alt: "Render of a grey one-piece X frame with triangular lattice cut-outs through the arms and body",
        caption: "Frame v2: one-piece lattice body, April 2026",
      },
      {
        src: "/media/fpv-drone/frame-v1.webp",
        alt: "Render of a grey X frame with curved arms, a stacked top plate and an orange spacer",
        caption: "Frame v1: curved arms, April 2026",
      },
    ],
    milestones: [
      {
        date: "2026-04",
        label: "Quad frames",
        text: "Three frames: curved arms, a one-piece lattice, then a baseplate with bolt-on arms.",
        images: [2, 3],
      },
      {
        date: "2026-07",
        label: "FPV flights",
        text: "Flying and repairing the quad.",
        images: [0, 1],
      },
    ],
  },
  {
    id: "hardware-hackathon",
    kind: "event",
    lane: "tertiary",
    title: "Hardware hackathon, Tampere",
    short: "Tampere hackathon",
    date: "2026-06",
    text: "Team of two. We built a four-mic ESP32-S3 microphone array.",
  },
  {
    id: "stock-ml",
    lane: "tertiary",
    title: "stock-ml",
    date: "2026-04",
    text: "PyTorch model that tries to predict NewConnect stock moves from daily candles.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/stock-ml" }],
    images: [
      {
        src: "/media/stock-ml/loss-plot.webp",
        alt: "Live loss plot: training and eval cross-entropy of the baseline model drop from about 10.90 and flatten near 10.80 and 10.767 over roughly 760 epochs",
        caption: "Live loss plot, baseline model",
      },
    ],
  },
  {
    id: "szpont-lock",
    lane: "tertiary",
    title: "Szpont-Lock",
    date: "2026-07",
    agents: true,
    text: "macOS lock that keeps the screen looking awake and turns the keyboard into a password challenge.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/Szpont-Lock" }],
  },
  {
    id: "freecad",
    lane: "tertiary",
    title: "FreeCAD fixes",
    date: "2026-07",
    end: "now",
    agents: true,
    text: "14 fixes for numerical bugs in FreeCAD's geometry core, on my fork. Stock FreeCAD accepts a 5.001 mm fillet on a 10 mm cube and returns an open shell.",
    links: [{ label: "fork", url: "https://github.com/latekvo/FreeCAD" }],
    images: [
      {
        src: "/media/freecad/fillet.webp",
        alt: "Two renders side by side: a 10 mm cube with 4.9 mm fillets that is almost a sphere, and the same cube with 5.001 mm fillets, missing faces and self-intersecting surfaces",
        caption:
          "The same cube with a 4.9 mm and a 5.001 mm fillet, in stock FreeCAD 1.1.4",
      },
      {
        src: "/media/freecad/reprocad-fillet.webp",
        alt: "Two FreeCAD windows side by side: on the left a filleted cube with blobs of surface poking through, on the right a warning that the resulting shape is invalid",
        caption:
          "Same step in stock 1.1.3 (left) and with the fix (right), recorded by ReproCAD",
      },
    ],
  },
  {
    id: "prosthetic-knee",
    lane: "tertiary",
    title: "Prosthetic knee",
    date: "2026-07",
    end: "2026-08",
    text: "Cable-driven knee joint for a leg prosthesis, modelled by hand in FreeCAD.",
    images: [
      {
        src: "/media/prosthetic-knee/joint.webp",
        alt: "Render of a white knee joint block with cable grooves, an orange cable anchor hinged beneath it and a black cable rising from it",
        caption:
          "Joint block, cable anchor and cable path, from the FreeCAD model",
      },
      {
        src: "/media/prosthetic-knee/channels.webp",
        alt: "White block with a curved, kidney-shaped side profile and six parallel cable channels running over its top",
        caption: "Joint block: six cable channels over the contact profile",
      },
      {
        src: "/media/prosthetic-knee/cable-sketch.webp",
        alt: "FreeCAD sketch in orange dashed lines of a cable path that narrows, bulges twice and wraps round a 25 mm circle",
        caption: "Sketching the cable's wrap path by hand, July 2026",
      },
      {
        src: "/media/prosthetic-knee/gait-sim.webp",
        alt: "Stick-figure walking model mid-stride with the Achilles tendon highlighted in pink and strain bars for the Achilles, patellar tendon and plantar fascia",
        caption:
          "Gait simulator at terminal stance: the Achilles at 3x body weight",
      },
    ],
    milestones: [
      {
        date: "2026-07",
        label: "Knee joint",
        text: "Joint block with six cable channels across its contact profile.",
        images: [0, 1, 2],
      },
      {
        date: "2026-08",
        label: "Gait simulator",
        text: "Walking-gait simulator showing tendon strain through the stride.",
        images: [3],
        agents: true,
      },
    ],
  },
  {
    id: "ncgears",
    lane: "tertiary",
    title: "Non-circular gears",
    date: "2026-08",
    agents: true,
    text: "FreeCAD workbench that turns a gear-ratio function into two meshing non-circular gears. Made for the ornithopter gearbox.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/latekvo/freecad.noncirculargears",
      },
    ],
    images: [
      {
        src: "/media/ncgears/pair.webp",
        alt: "An orange and a white three-lobed gear with fine teeth, meshing, seen from above on a dark background",
        caption:
          "A three-lobed pair cut by the workbench, f(x) = 1 + 0.5 cos 3x",
      },
      {
        src: "/media/ncgears/meshing.webp",
        alt: "Animation of the two three-lobed gears turning together, the white one speeding up and slowing down as the lobes roll",
        caption:
          "The same pair turning: the mate runs between 0.58x and 1.73x the driver's speed",
      },
      {
        src: "/media/ncgears/in-ornithopter.webp",
        alt: "FreeCAD viewport with a long green toothed gear meshing with a long grey one, inside white gearbox outlines",
        caption:
          "Trying an extreme pair inside the ornithopter gearbox, 31 Aug 2026",
      },
      {
        src: "/media/ncgears/workbench.webp",
        alt: "FreeCAD window with the Non-Circular Gear workbench: a property panel with the function 1 + 0.5 * cos(3 * x) and a light-blue and a grey gear in the view",
        caption: "The workbench in FreeCAD",
      },
    ],
  },
  {
    id: "ornithopter",
    lane: "tertiary",
    title: "Ornithopter",
    date: "2026-08",
    end: "now",
    feature: true,
    text: "Four-wing flapping micro air vehicle. Its gearbox uses non-circular gears to change the wing speed within each beat.",
    links: [
      {
        label: "motion study",
        url: "https://latekvo.github.io/Ornithopter-Differential-Motion-Study/",
      },
    ],
    images: [
      {
        src: "/media/ornithopter/assembly.webp",
        alt: "Rendered four-wing ornithopter: translucent blue wings on black carbon spars, a white printed frame, orange nylon gears and a grey battery box hanging below",
        caption: "The September design, rendered from its CAD export",
      },
      {
        src: "/media/ornithopter/flapping.webp",
        alt: "Animated grey CAD model of the ornithopter sweeping its four wings back and forth through one beat",
        caption: "One wingbeat, from the FreeCAD model",
      },
      {
        src: "/media/ornithopter/v0-gears.webp",
        alt: "An orange three-lobed gear with fine teeth beside a white cylindrical planet gear",
        caption:
          "Hand-modelled v0 gearbox: the non-circular sun and the planet, August 2026",
      },
      {
        src: "/media/ornithopter/motion-study.webp",
        alt: "Web page with velocity, acceleration, jerk and wing-angle plots over one cycle, sliders across the top and a dial showing the current wing angle",
        caption:
          "Differential motion study in smooth-acceleration mode, November 2026",
      },
      {
        src: "/media/ornithopter/gearbox-study.webp",
        alt: "Gear outlines for three gearbox layouts above a plot of the reduction ratio across one wingbeat for each of them",
        caption:
          "Gearbox study: how the ratio varies through one wingbeat, August 2026",
      },
    ],
    milestones: [
      {
        date: "2026-08",
        label: "Ornithopter v0",
        text: "First gearbox, modelled by hand in FreeCAD.",
        images: [2, 4],
      },
      {
        date: "2026-09",
        label: "Parametric build",
        text: "Force model and a parametric FreeCAD build based on the v0 model.",
        images: [0, 1],
        agents: true,
      },
      {
        date: "2026-11",
        label: "Ornithopter v1",
        text: "Each wing driven differentially from two inputs that never reverse.",
        images: [3],
        agents: true,
      },
    ],
  },
  {
    id: "employem",
    lane: "tertiary",
    title: "Employ'Em",
    date: "2026-08",
    end: "2026-10",
    agents: true,
    text: "Recruiting startup I co-founded, which finds engineers by reading their published work. I built its mirror of 26 public data sources. It never launched.",
    links: [{ label: "employ-em.com", url: "https://employ-em.com" }],
    images: [
      {
        src: "/media/employem/landing.webp",
        alt: "The Employ'Em landing page at desktop and phone width side by side: black page with 'We find engineers by reading what they built.' in large cream and red type, red cards below",
        caption: "employ-em.com, November 2026",
      },
      {
        src: "/media/employem/candidate.webp",
        alt: "Dashboard page for one invented candidate showing niche, score and status, a 'Read these' list with a merged pull request and a review thread, and why and how they may be contacted",
        caption:
          "Internal dashboard: the work to read before deciding (demo data)",
      },
      {
        src: "/media/employem/draft.webp",
        alt: "An outreach email draft with its legal notice underneath, next to a review panel with 'Approve revision 3' and 'Request changes' controls",
        caption:
          "Every outreach draft is reviewed before it goes out (demo data)",
      },
      {
        src: "/media/employem/mirror.webp",
        alt: "Bar chart on a log scale of records per mirrored source, from 4.2 million dblp researchers and 2.3 million package maintainers down to 514 WHATWG participants",
        caption: "Records per source in the public-data mirror, log scale",
      },
    ],
  },
  {
    id: "fulton",
    lane: "tertiary",
    title: "Fulton skyhook sim",
    date: "2026-08",
    agents: true,
    text: "Physics simulation of the Fulton skyhook, where a plane snags a balloon-held line to lift a load. With the historical parameters and nothing tuned, it matches the record.",
    images: [
      {
        src: "/media/fulton/viewer-stars.webp",
        alt: "Viewer running the STARS MC-130E preset 2.4 s after the catch: 3D view of the line, airframe plan, a feasibility checklist with every limit passed, side elevation, and tension and acceleration plots",
        caption: "STARS MC-130E preset, every limit passed",
      },
      {
        src: "/media/fulton/homebuilt-uav.webp",
        alt: "Side elevation and plots for a homebuilt 350 hp UAV lifting 90 kg: the aircraft climbs away with the payload trailing below while tension and g spikes damp out",
        caption: "Homebuilt 350 hp UAV, 90 kg payload",
      },
      {
        src: "/media/fulton/stars-validation.webp",
        alt: "Side-view plot: aircraft level at 130 m, payload rising to about 114 m then trailing near 65 m, with grey snapshots of the line fanning out behind",
        caption: "Validation run against the STARS record",
      },
    ],
  },
  {
    id: "hackyeah-2026",
    kind: "event",
    lane: "tertiary",
    title: "HackYeah 2026",
    date: "2026-10",
    agents: true,
    text: "24-hour hackathon, team of five. We built Shpont Shield, which checks the prompts and tool calls of a company's AI agents against one policy file.",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/HackNuggets2026/Shpont-Shield-Unified",
      },
    ],
    images: [
      {
        src: "/media/hackyeah-2026/playground-redact.webp",
        alt: "Shpont Shield Playground: on the left a prompt containing a card number, on the right a REDACT verdict and the forwarded text with the number replaced by [REDACTED:credit_card]",
        caption: "A card number cut out before the prompt reaches the model",
      },
      {
        src: "/media/hackyeah-2026/playground-tool-poisoning.webp",
        alt: "Playground with an MCP tool description that hides an instruction to read ~/.ssh/id_rsa; the verdict panel shows BLOCK, HTTP 403, matched by a tool-poisoning signature",
        caption: "Poisoned MCP tool description, blocked",
      },
      {
        src: "/media/hackyeah-2026/controls.webp",
        alt: "Controls page listing guardrails (known exploits, personal data, secrets, exfiltration, prompt injection and more) with on/off switches, block or redact modes and thresholds, next to overhead per stage and today's budgets",
        caption: "Guardrails from the policy file, on demo data",
      },
      {
        src: "/media/hackyeah-2026/overview.webp",
        alt: "Console overview for the demo company ACME Bank: AI spend this month, open incidents, spend by workflow over 30 days and a needs-attention list",
        caption: "Admin console on seeded demo data",
      },
    ],
  },
  {
    id: "hairpin",
    lane: "tertiary",
    title: "hairpin",
    date: "2026-10",
    agents: true,
    feature: true,
    text: "Archive for my motorcycle GoPro footage. It reads the camera's telemetry and ranks every corner by lean angle.",
    images: [
      {
        src: "/media/hairpin/ride-lean.webp",
        alt: "Helmet-camera frame leaning left through a wooded bend, overlaid with 54 km/h, a lean gauge reading 28° L and a g-meter; Level mode keeps the horizon flat",
        caption: "Peak lean of a ride: 28° left at 54 km/h, October 2026",
      },
      {
        src: "/media/hairpin/telemetry.webp",
        alt: "Synced speed, lean, longitudinal g and altitude traces for a 21-minute ride, with the playhead on the lean peak and a survey log of numbered moments beside them",
        caption: "Telemetry strips and survey log",
      },
      {
        src: "/media/hairpin/night-ride.webp",
        alt: "Night ride frame leaning 23° left through a curve, tail lights far ahead, with speed, lean and g overlays",
        caption: "Night ride: 23° left at 24 km/h",
      },
      {
        src: "/media/hairpin/leaderboards.webp",
        alt: "Leaderboards: top five left and right leans with frame thumbnails and lean curves, above a lean-angle histogram, blue for left and orange for right",
        caption: "Lean-angle leaderboards and histogram (ride titles blurred)",
      },
    ],
  },
  {
    id: "knowledge-exchange",
    lane: "tertiary",
    title: "The Knowledge Exchange",
    short: "Knowledge Exchange",
    date: "2026-10",
    agents: true,
    text: "Library prototype in which each article is one interactive picture. Skin, epidermis and artery so far.",
    images: [
      {
        src: "/media/knowledge-exchange/skin.webp",
        alt: "Labelled 3D block of skin: epidermis, dermis with blood vessels, a hair follicle, sweat gland and nerve, over yellow fat cells, with a 500 µm scale bar",
        caption: "The skin article's picture",
      },
      {
        src: "/media/knowledge-exchange/skin-cut.webp",
        alt: "The same skin block mid-healing: a brown scab over the wound, a new capillary and fibroblasts highlighted in the wound bed",
        caption: "Shallow cut, proliferation step",
      },
      {
        src: "/media/knowledge-exchange/epidermis.webp",
        alt: "Cross-section of the epidermis from stratum basale to stratum corneum, with melanocytes and two capillary loops in the papillary dermis below",
        caption: "Epidermis",
      },
      {
        src: "/media/knowledge-exchange/artery.webp",
        alt: "Cut-away artery showing intima, internal elastic lamina, smooth-muscle media and adventitia, red blood cells in the lumen and a nerve and vasa vasorum on the wall",
        caption: "Artery",
      },
    ],
  },
  {
    id: "lens-cloak",
    lane: "tertiary",
    title: "lens-cloak",
    date: "2026-10",
    agents: true,
    text: "Ray-optics study of lens-based invisibility cloaks. Ideal lenses carry 99% of the light around an object, Fresnel sheets only 5.7%.",
    images: [
      {
        src: "/media/lens-cloak/relay-device.webp",
        alt: "3D scene: parallel rays from an eye plane pass a lens-skinned cylinder and reach a picture of a house; a dashed circle on the floor marks the 7 cm size limit",
        caption: "3D relay cloak, traced live",
      },
      {
        src: "/media/lens-cloak/ideal-hexagon.webp",
        alt: "2D cross-section: horizontal rays bend through nested hexagonal rings of ideal lenses around a circular obstacle and leave on their original lines",
        caption: "Ideal thin lenses: 99% gets through",
      },
      {
        src: "/media/lens-cloak/fresnel-hexagon.webp",
        alt: "The same hexagonal design built from acrylic Fresnel sheets, with rays scattering in all directions",
        caption: "Same design in acrylic Fresnel sheets: 5.7%",
      },
      {
        src: "/media/lens-cloak/lenslet-skin.webp",
        alt: "Close-up of the relay skin: green rays enter curved lenslets and are sorted onto coloured ribbon light guides on the obstacle side",
        caption: "Lenslet skin sorting rays onto ribbons",
      },
      {
        src: "/media/lens-cloak/relay-picture.webp",
        alt: "Test picture of a house seen directly and through the relay, where the middle band is a noisy but recognisable copy",
        caption: "The house through the relay",
      },
    ],
  },
  {
    id: "mac-janitor",
    lane: "tertiary",
    title: "Mac-Janitor",
    date: "2026-10",
    agents: true,
    text: "Clears what coding agents leave behind on a Mac, like stale worktrees, caches and emulators.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/Mac-Janitor" }],
  },
  {
    id: "orbit",
    lane: "tertiary",
    title: "orbit",
    date: "2026-10",
    agents: true,
    text: "Shows my Android phone's live activities on my laptop over LAN or Bluetooth, with no server.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/orbit" }],
    images: [
      {
        src: "/media/orbit/panel.webp",
        alt: "Orbit tray panel in dark and light themes: a Spotify card with playback controls, a Chrome download with Pause and Cancel, and a timer with +1 min",
        caption: "Tray panel, demo data from the test daemon",
      },
      {
        src: "/media/orbit/devices-pairing.webp",
        alt: "Devices view listing paired and nearby phones, next to a pairing dialog showing the code 042 917 to confirm on both devices",
        caption: "Devices and code-match pairing",
      },
    ],
  },
  {
    id: "retile",
    lane: "tertiary",
    title: "Retile",
    date: "2026-11",
    agents: true,
    text: "A tiling window manager for macOS, written as a Hammerspoon Spoon in Lua, with seven layouts that are kept per space and per display. ⌘Y opens a keyboard map of every binding, where hovering a key acts the action out on a small model of the screen. An end-to-end suite drives the real Hammerspoon against a small Swift test app.",
    links: [{ label: "GitHub", url: "https://github.com/latekvo/Retile" }],
    images: [
      {
        src: "/media/retile/keymap.webp",
        alt: "Animated: a dark overlay of a Mac keyboard with Retile's hotkeys coloured by group (move in layout, spaces and displays, focus, layout). As the cursor hovers each key, a card beside it names the action and plays it on a small model of the screen.",
        caption: "The ⌘Y keyboard map",
      },
      {
        src: "/media/retile/layouts.webp",
        alt: "Animated: grey window rectangles rearranging into the grid, tall, wide, columns, rows, spiral and monocle layouts, with the focused window outlined in purple and each layout's name shown as a label",
        caption: "The seven layouts",
      },
    ],
  },
  {
    id: "agent-visuals",
    lane: "tertiary",
    title: "Agent Visuals",
    date: "2026-11",
    agents: true,
    text: "A Claude Code plugin that draws LaTeX math and Mermaid diagrams in the model's replies as images, on terminals with the kitty graphics protocol, and prompts the model to write them. Its bundled renderer typesets with MathJax and rasterises with resvg compiled to WebAssembly. Images are sized to the terminal's character cells, and formulas render while a reply is still streaming.",
    links: [
      { label: "GitHub", url: "https://github.com/latekvo/agent-visuals" },
    ],
    images: [
      {
        src: "/media/agent-visuals/math.webp",
        alt: "Terminal reply with typeset math: Euler's identity inline, the Gaussian integral and the Basel sum, a 2D rotation matrix, and Maxwell's four equations",
        caption: "Inline and display math",
      },
      {
        src: "/media/agent-visuals/diagrams.webp",
        alt: "Terminal reply with a flowchart of a cache lookup (Request, Cached?, Fetch, Serve) and a bar-and-line chart of requests per hour",
        caption: "A flowchart and an xy chart",
      },
      {
        src: "/media/agent-visuals/demo.webp",
        alt: "Animated: a dark terminal where a prompt asks for the quadratic formula and the TCP handshake. The reply shows the formula typeset as math and a Client/Server sequence diagram drawn as an image, followed by three numbered steps.",
        caption: "A formula and a sequence diagram drawn in a reply",
      },
    ],
  },
];
