import type { MonsterKind, PowerUpKind } from "./types";

// Every word only uses [a-z0-9_ ] so it can be typed on any keyboard,
// including the on-screen keyboard on mobile.

export interface MonsterDef {
  kind: MonsterKind;
  name: string;
  tagline: string;
  /** Base speed in arena-widths per second. */
  speed: number;
  /** Points multiplier for defeating this monster. */
  value: number;
  damage: number;
  color: string;
  accent: string;
  words: { easy: string[]; medium: string[]; hard: string[] };
  enter: string[];
  attack: string[];
  defeat: string[];
  unlockLevel: number;
  weight: number;
}

export const MONSTERS: Record<Exclude<MonsterKind, "powerup">, MonsterDef> = {
  zombie: {
    kind: "zombie",
    name: "WiFi Zombie",
    tagline: "Undead. Unconnected. Unhinged.",
    speed: 0.052,
    value: 1,
    damage: 1,
    color: "#8dff6b",
    accent: "#3d6b33",
    words: {
      easy: ["lag", "ping", "wifi", "404", "modem", "offline", "router", "signal", "localhost", "burnout", "todo", "git_blame"],
      medium: [
        "free_wifi",
        "no_signal",
        "buffering",
        "one_bar",
        "hotspot",
        "dial_up",
        "reboot",
        "bandwidth",
        "all_nighter",
        "console_log",
        "copy_paste",
        "vibe_coding",
        "prod_is_down",
        "fix_it_later",
        "no_tests",
      ],
      hard: [
        "password123",
        "airplane_mode",
        "reconnecting",
        "router_reboot",
        "connection_lost",
        "packet_loss",
        "deploy_on_friday",
        "imposter_syndrome",
        "tutorial_hell",
        "chatgpt_wrote_it",
        "ten_x_developer",
        "coffee_driven_dev",
      ],
    },
    enter: [
      "BRAAAINS... and bandwidth",
      "is this the 5G network",
      "what is the wifi password",
      "one bar... ONE BAR",
      "who pushed to main",
      "i have not slept since the last deploy",
    ],
    attack: ["DOWNLOADING YOUR SOUL", "buffering... your face", "PING 999ms", "GIT BLAME YOU"],
    defeat: ["signal... lost...", "tell my router i love it", "disconnected", "connection refused"],
    unlockLevel: 1,
    weight: 4,
  },
  chicken: {
    kind: "chicken",
    name: "Angry Chicken",
    tagline: "Crossed the road. Now it's personal.",
    speed: 0.082,
    value: 1.2,
    damage: 1,
    color: "#ffffff",
    accent: "#ff2e55",
    words: {
      easy: ["bawk", "cluck", "egg", "peck", "coop", "wings", "yolk", "runaway"],
      medium: ["fried_rice", "drumstick", "scramble", "nuggets", "feathers", "free_range", "omelette"],
      hard: ["chicken_nuggets", "why_cross_the_road", "spicy_wings", "rotisserie", "eggsistential"],
    },
    enter: ["BAWK BAWK", "why did i cross the road? FOR YOU", "nugget THIS", "i have beef with you. CHICKEN beef"],
    attack: ["PECK PECK PECK", "BAWKKK", "FEATHER FURY"],
    defeat: ["not the nuggets", "bawk... bawk...", "i regret nothing"],
    unlockLevel: 1,
    weight: 3,
  },
  corporate: {
    kind: "corporate",
    name: "Corporate Boss",
    tagline: "Got a minute? It's three hours.",
    speed: 0.038,
    value: 1.5,
    damage: 1,
    color: "#9aa3c7",
    accent: "#ff2e55",
    words: {
      easy: ["memo", "kpi", "eod", "pivot", "synergy", "deadline", "budget", "standup", "sprint", "agile", "ship_it", "exposure", "layoffs"],
      medium: [
        "unpaid_job",
        "circle_back",
        "quick_call",
        "touch_base",
        "deliverables",
        "action_items",
        "reply_all",
        "scope_creep",
        "jira_ticket",
        "story_points",
        "entry_level",
        "pivot_to_ai",
        "legacy_code",
        "hustle_culture",
        "rockstar_ninja",
      ],
      hard: [
        "free_internship",
        "another_meeting",
        "unpaid_overtime",
        "per_my_last_email",
        "mandatory_fun",
        "quarterly_review",
        "ten_years_experience",
        "equity_instead_of_salary",
        "just_one_more_feature",
        "return_to_office",
        "fast_paced_environment",
        "can_you_hop_on_a_call",
      ],
    },
    enter: [
      "got a minute",
      "lets take this offline",
      "you are on mute",
      "quick sync",
      "is that ticket done yet",
      "we pay in exposure",
      "can you also do the frontend",
    ],
    attack: ["PERFORMANCE REVIEW", "WORK THE WEEKEND", "THIS COULD BE AN EMAIL", "NEW REQUIREMENTS", "DEADLINE MOVED UP"],
    defeat: ["i am going on vacation", "out of office", "my golden parachute", "lets park that", "moving this to next sprint"],
    unlockLevel: 2,
    weight: 2.5,
  },
  demon: {
    kind: "demon",
    name: "Keyboard Demon",
    tagline: "Lives in your autocorrect.",
    speed: 0.06,
    value: 1.4,
    damage: 1,
    color: "#b452ff",
    accent: "#ff7a1a",
    words: {
      easy: ["typo", "teh", "esc", "sudo", "alt_f4", "qwerty", "numlock", "segfault", "undefined", "nan", "regex", "hotfix", "rm_rf", "cors"],
      medium: [
        "null_pointer",
        "merge_conflict",
        "backspace",
        "capslock",
        "semicolon",
        "recieve",
        "definately",
        "shift_key",
        "off_by_one",
        "memory_leak",
        "infinite_loop",
        "rubber_duck",
        "heisenbug",
        "kernel_panic",
        "npm_install",
        "cache_miss",
        "deprecated",
      ],
      hard: [
        "works_on_my_machine",
        "autocorrect",
        "ctrl_alt_delete",
        "sticky_keys",
        "keyboard_smash",
        "mechanical_switch",
        "stack_overflow",
        "race_condition",
        "spaghetti_code",
        "tabs_vs_spaces",
        "dependency_hell",
        "git_push_force",
        "missing_semicolon",
        "its_a_feature_not_a_bug",
        "delete_node_modules",
      ],
    },
    enter: [
      "did you mean DUCK",
      "i ate your semicolon",
      "caps lock is ON",
      "autocorrected your life",
      "i deleted your node_modules",
      "undefined is not a function",
      "1 warning 47 errors",
    ],
    attack: ["TYPO TIME", "BACKSPACE BACKSPACE", "ALT F4 YOURSELF", "SEGFAULT", "MERGE CONFLICT"],
    defeat: ["ctrl z... ctrl z...", "unplugged", "eror 404 demon not fuond", "process exited with code 0", "garbage collected"],
    unlockLevel: 3,
    weight: 2,
  },
  final: {
    kind: "final",
    name: "MEGA GLITCH",
    tagline: "The Final Boss. It has never been saved.",
    speed: 0.02,
    value: 4,
    damage: 2,
    color: "#ff2e55",
    accent: "#ff7a1a",
    words: { easy: [], medium: [], hard: [] },
    enter: ["YOUR WORK WAS NOT SAVED", "I AM THE BLUE SCREEN", "UPDATES ARE INSTALLING", "I AM 10000 LINES OF LEGACY CODE"],
    attack: ["CHOMP", "SYSTEM FAILURE", "REBOOTING YOU"],
    defeat: ["SAVE... YOUR... WORK...", "SHUTTING DOWN", "FATAL ERROR"],
    unlockLevel: 99,
    weight: 0,
  },
};

export interface BossDef {
  kind: Exclude<MonsterKind, "powerup">;
  name: string;
  title: string;
  phrases: string[];
  hp: number;
  scale: number;
  speed: number;
}

/** Boss roster: used by Boss Fight mode (in order) and every 5 levels in Survival / Hardcore. */
export const BOSSES: BossDef[] = [
  {
    kind: "corporate",
    name: "The Overlord of Overtime",
    title: "CORPORATE OVERLORD",
    hp: 3,
    scale: 1.6,
    speed: 0.022,
    phrases: [
      "this meeting could have been an email",
      "lets circle back on that",
      "we are like a family here",
      "per my last email",
      "unlimited vacation but nobody takes it",
      "can you stay a little late",
      "we can only pay you in exposure",
      "entry level job five years experience required",
      "this free internship is a great opportunity",
      "we need it by end of day",
    ],
  },
  {
    kind: "demon",
    name: "The Demon King of Typos",
    title: "KEYBOARD DEMON KING",
    hp: 4,
    scale: 1.7,
    speed: 0.024,
    phrases: [
      "autocorrect knows best",
      "caps lock is cruise control for cool",
      "ctrl z cannot save you now",
      "the quick brown fox jumps over the lazy dog",
      "i replaced your semicolons with greek question marks",
      "your password must contain a hieroglyph",
      "it worked yesterday i swear",
      "who wrote this code oh it was me",
      "ninety nine bugs in the code fix one now there are one hundred",
      "delete node modules and try again",
    ],
  },
  {
    kind: "final",
    name: "MEGA GLITCH",
    title: "FINAL BOSS",
    hp: 5,
    scale: 1.5,
    speed: 0.018,
    phrases: [
      "it works on my machine",
      "have you tried turning it off and on again",
      "your session has expired",
      "please restart to install updates",
      "the cloud is just someone elses computer",
      "error between keyboard and chair",
      "are you sure you want to quit",
      "it is not a bug it is a feature",
      "never deploy on a friday",
      "did you try clearing the cache",
      "git push force to main",
      "the senior dev left no documentation",
    ],
  },
];

export const POWERUPS: Record<PowerUpKind, { label: string; words: string[]; color: string; desc: string }> = {
  freeze: { label: "SLOW-MO", words: ["freeze", "chill", "brrr", "matrix"], color: "#6fe7ff", desc: "Slows every monster to a crawl" },
  nuke: { label: "NUKE", words: ["kaboom", "nuke", "yeet", "boom"], color: "#ff7a1a", desc: "Obliterates every regular monster" },
  heal: { label: "+1 HEART", words: ["pizza", "coffee", "heal", "snack"], color: "#ff2e55", desc: "Restores one heart" },
  shield: { label: "SHIELD", words: ["shield", "firewall", "block", "armor"], color: "#8dff6b", desc: "Blocks the next hit" },
  double: { label: "2X SCORE", words: ["double", "jackpot", "bonus", "money"], color: "#ffb340", desc: "Double points for 10 seconds" },
};

export const DEATH_MESSAGES = [
  "Your keyboard has betrayed you.",
  "The monster typed faster than you.",
  "Your fingers left the chat.",
  "Have you tried using both hands?",
  "404: Survival skills not found.",
  "You were eaten. Politely, but still.",
  "Your WPM stands for Worryingly Poor Movement.",
  "Somewhere, a typing teacher sheds a single tear.",
  "Next time, maybe don't type with your elbows.",
  "The monsters would like to thank you for dinner.",
  "Cause of death: one typo too many.",
  "Your keyboard has filed for divorce.",
  "Process exited with code 1. So did you.",
  "Your code compiled. You did not.",
  "Uncaught Exception: player is not alive.",
  "Should have written unit tests for your life.",
  "Error 500: internal player error.",
  "Even Stack Overflow could not save you.",
];

export const KILLER_LINES: Record<Exclude<MonsterKind, "powerup">, string[]> = {
  zombie: ["Eaten by a zombie looking for the WiFi password.", "The WiFi Zombie downloaded your soul at 2 kbps.", "Deployed on a Friday. The zombie did the rest."],
  chicken: ["Pecked to death by poultry. Embarrassing.", "The chicken finally got its revenge."],
  corporate: ["Scheduled into a meeting that never ends.", "Your boss assigned you to the afterlife. Unpaid.", "Hired as a free intern. Worked to death. For exposure."],
  demon: ["Autocorrected out of existence.", "The Keyboard Demon pressed ALT+F4 on your life.", "Lost in a merge conflict. Forever."],
  final: ["MEGA GLITCH deleted your save file.", "Blue-screened by the Final Boss."],
};

export const VICTORY_MESSAGES = [
  "Your keyboard is smoking. In a good way.",
  "Monsters fear you. Typing teachers respect you.",
  "Certified fast-fingered legend.",
  "You typed so hard the monsters filed a complaint.",
];

export const COMBO_LABELS: [number, string][] = [
  [5, "NICE!"],
  [10, "ON FIRE!"],
  [20, "UNSTOPPABLE!"],
  [35, "KEYBOARD GOD!"],
  [50, "TYPING DEITY!"],
  [75, "ASCENDED!"],
  [100, "IMPOSSIBLE!"],
];
