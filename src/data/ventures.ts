// The Startups section: startups I tried to get off the ground, newest first. Each one is
// listed from the month it ended. Text fields accept inline HTML.
//
//   id, title
//   start, end  "YYYY-MM"; end is inclusive
//   age        my age when it started
//   pitch      one line: what it was
//   with       who I tried it with; co-founders of private projects stay hidden
//   reached    how far it got
//   submitted  optional: accelerators, competitions, hackathons
//   ended      how it stopped
//   item       optional id of the item in timeline.ts with what I built; its photos show here

export interface Venture {
  id: string;
  title: string;
  start: string;
  end: string;
  age: number;
  pitch: string;
  with: string;
  reached: string;
  submitted?: string;
  ended: string;
  item?: string;
}

// A co-founder's name, hidden.
const hidden =
  '<span class="redacted" title="You can ask me about it">Redacted</span>';

export const intro =
  "Startups I tried to get off the ground. None of them succeeded.";

export const ventures: Venture[] = [
  {
    id: "employem",
    item: "employem",
    title: "Employ'Em",
    start: "2026-08",
    end: "2026-10",
    age: 20,
    pitch:
      "A recruiting agency that finds engineers by reading what they have already built, and charges companies a fee per hire.",
    with: `${hidden} and ${hidden}`,
    reached:
      "A live site, an internal dashboard and a mirror of 26 public data sources",
    ended:
      "Before the first outreach email: no candidate contacted, no client, no company registered",
  },
  {
    id: "amperisk",
    item: "kairos",
    title: "Amperisk",
    start: "2026-03",
    end: "2026-07",
    age: 20,
    pitch:
      "A hardware startup building Kairos, an acoustic camera that finds drones by sound.",
    with: `${hidden} and ${hidden}`,
    reached:
      "A bench prototype: ESP32 microphone arrays, a beamforming server and a live 3D dashboard",
    submitted:
      '<a href="#hardware-hackathon">A hardware hackathon in Tampere</a>, June 2026',
    ended: "At the prototype stage",
  },
  {
    id: "speedvue",
    item: "recruitment",
    title: "SpeedVue",
    start: "2024-02",
    end: "2024-09",
    age: 18,
    pitch:
      "An AI hiring pipeline that grades candidates from recorded video interviews, and later from resumes.",
    with: "Solo",
    reached:
      "Working interview and resume screening, never joined into one product",
    ended: "As a prototype, with no users",
  },
  {
    id: "yc",
    title: "Y Combinator application",
    start: "2024-02",
    end: "2024-04",
    age: 18,
    pitch:
      "An AI startup I pitched to Y Combinator with a 90-second founder video.",
    with: hidden,
    reached: "The application and the founder video",
    ended: "With the application",
  },
  {
    id: "pandashare",
    title: "PandaShare",
    start: "2023-12",
    end: "2023-12",
    age: 18,
    pitch:
      "An app that pays people for sharing their device's spare computing power and bandwidth.",
    with: hidden,
    reached: "Desktop and mobile app skeletons",
    ended: "Dropped after about ten days",
  },
];
