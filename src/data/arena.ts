// Fix-It Arena items. Every round targets a mistake Dev keeps making in his
// essays: run-ons, missing capitals (well, AI, I, sentence starts), know/now,
// a/an, "funner", quotes he restates instead of explains, fake life examples,
// and "Firstly" openers. Items marked "Dev" come from his real essays.

export type Kind = "runon" | "capital" | "duel" | "prove" | "realfake" | "life" | "hook" | "proof";

/** Run-on: " / " marks where a cut goes. " /- " cuts and drops the next word (an extra "and"/"so"). */
export type RunOn = { id: string; kind: "runon"; t: string };
/** Capital Catch: a "*" before a word means it needs a capital. */
export type Capital = { id: string; kind: "capital"; t: string; why: string };
export type Duel = { id: string; kind: "duel"; s: string; o: [string, string]; why: string };
export type Prove = { id: string; kind: "prove"; reason: string; quote: string; o: [string, string, string]; a: number; why: string };
export type RealFake = { id: string; kind: "realfake"; t: string; real: boolean; why: string };
export type Life = { id: string; kind: "life"; reason: string; hint: string };
export type Hook = { id: string; kind: "hook"; topic: string; bad: string; o: [string, string, string]; a: number; why: string };
/** Proofread Patrol: fix every mistake in a short paragraph. n = how many mistakes hide in it. */
export type Proof = { id: string; kind: "proof"; bad: string; good: string; n: number };
export type Item = RunOn | Capital | Duel | Prove | RealFake | Life | Hook | Proof;

const runons: string[] = [
  // From Dev's Dec 16 essay (AI game worlds).
  "Well, it's true, so why not have AI make games /- and I think that it should because players will never run out of adventures / it feels like you're the first person to explore the world.",
  "AI can make a new world every day / you never play the same map twice.",
  "The article says AI can build a whole city in seconds / that is faster than any person.",
  // Original items on games and tech.
  "I love building in block games / my favorite thing to make is a giant castle.",
  "My tablet ran out of battery / I had to wait an hour to finish the level.",
  "Robots can help doctors in hospitals / they never get tired.",
  "Ellie barked at the vacuum robot / she thinks it is a monster.",
  "The boss had three health bars / I beat it on my fifth try.",
  "Some games teach you math / you have to count coins to buy gear.",
  "Self-driving cars use cameras / they can see in every direction at once.",
  "I saved up two hundred coins / I bought the golden sword.",
  "Video games can be good for kids /- and they teach you to never give up / you keep trying until you win.",
  "My friend and I built a racetrack / it had a loop and a giant jump.",
  "Coding is like giving a computer a recipe / it follows every step in order.",
  "The new update added dragons / everyone at school wants to play it now.",
  "AI can help you learn / it can explain a hard word in a simple way.",
  "We played a team game at recess / my team won because we talked to each other.",
  "Screens can hurt your eyes / you should take a break every twenty minutes.",
  "I think kids should learn to code / it helps them solve problems.",
  "The rocket launched at noon / it reached space in eight minutes.",
  "Ellie loves the park / she runs in circles until she flops on the grass.",
  "Some people think games waste time / I think they teach teamwork.",
  "My dad showed me an old game console / the graphics were just tiny squares.",
  "The robot dog could do flips / it could not fetch a ball like Ellie.",
  "First you mine the ore / then you smelt it into metal.",
  "AI can write a story in seconds /- but it does not know how you feel / only you know that.",
  "I got stuck on level nine / I watched how my sister did it.",
  "Drones can carry packages / some stores already use them.",
];

const capitals: [string, string][] = [
  ["*well, it's true. *ai can make games.", "Start every sentence with a capital. AI is always ALL capitals."],
  ["*i think *ai games are fun.", "\"I\" is always a capital, and so is AI."],
  ["*my dog *ellie loves the snow.", "Sentence starts and names get capitals."],
  ["*in *dallas, *i played a new game.", "Cities like Dallas are names. \"I\" is always a capital."],
  ["*so why not let *ai build worlds?", "A sentence start, even \"so\", gets a capital. So does AI."],
  ["*some people say games are bad. *i disagree.", "Every new sentence starts with a capital."],
  ["*last *saturday *i beat the final boss.", "Days of the week are names. \"I\" is always a capital."],
  ["*first, *dev opened the chest.", "Sentence starts and names get capitals."],
  ["*the article says *ai is fast. *it is also cheap.", "AI is all capitals. A new sentence needs a capital."],
  ["*when *i grow up, *i want to build robots.", "\"I\" is a capital every single time."],
  ["*in *january, *i will take the test.", "Months are names. They get capitals."],
  ["*well, *i know *ai can help kids learn.", "Capital at the start, capital I, capital AI."],
  ["*my friend *sam and *i play on *fridays.", "People's names and days are capitals."],
  ["*can *ai think like a person? *no, it cannot.", "Each new sentence, even after a question mark, gets a capital."],
  ["*this proves that *ai can be helpful.", "A sentence start and AI both get capitals."],
  ["*on *monday, *ellie chased a squirrel.", "Days and names get capitals."],
  ["*texas is huge. *dallas is in *texas.", "States and cities are names."],
  ["*picture this: *you are in a world made by *ai.", "After a colon a full sentence can start with a capital. AI is all capitals."],
];

const duels: [string, [string, string], string][] = [
  ["I ___ the answer to the puzzle.", ["know", "now"], "KNOW is about your brain (it has a silent K, like Knowledge). NOW is about time."],
  ["Do you ___ how to beat this level?", ["know", "now"], "Knowing is in your brain: know."],
  ["We need to leave right ___.", ["now", "know"], "NOW means this very moment."],
  ["___ I can finally play the new update!", ["Now", "Know"], "This moment = Now."],
  ["I didn't ___ AI could draw pictures.", ["know", "now"], "Brain = know."],
  ["___ experience from my life is when I built a robot.", ["An", "A"], "Use AN before a vowel sound: an experience, an apple, an AI."],
  ["I found ___ huge treasure chest.", ["a", "an"], "HUGE starts with a consonant sound, so use A."],
  ["It took me ___ hour to beat the boss.", ["an", "a"], "HOUR sounds like \"our\" (silent H), so use AN."],
  ["Ellie is ___ amazing dog.", ["an", "a"], "AMAZING starts with a vowel sound: an."],
  ["I want to build ___ robot.", ["a", "an"], "ROBOT starts with a consonant sound: a."],
  ["Making the world with AI is ___.", ["more fun", "funner"], "\"Funner\" isn't a real word in an essay. Say \"more fun.\""],
  ["Racing games are the ___ games of all.", ["most fun", "funnest"], "\"Funnest\" isn't essay English. Say \"the most fun.\""],
  ["The kids grabbed ___ controllers.", ["their", "there"], "THEIR shows it belongs to them. It has \"heir\" in it, like an heir who owns stuff."],
  ["The chest is over ___.", ["there", "their"], "THERE is a place. It has \"here\" inside it."],
  ["___ going to love this game.", ["They're", "There"], "They're = they are."],
  ["I want to play, ___.", ["too", "to"], "TOO means also (it has an extra o, so it's extra)."],
  ["I am going ___ the park.", ["to", "too"], "TO points somewhere."],
  ["___ the best player on the team.", ["You're", "Your"], "You're = you are."],
  ["Is this ___ sword?", ["your", "you're"], "YOUR means it belongs to you."],
  ["The game is fun, ___ it is also hard.", ["but", "and so"], "BUT shows a turn: fun, but hard."],
  ["Robots can work ___ than people.", ["faster", "more faster"], "Just \"faster.\" Never \"more faster.\""],
  ["This level is ___ than the last one.", ["harder", "more harder"], "Just \"harder.\""],
  ["___ the game was over, we ate pizza.", ["After", "Then"], "\"After the game was over\" joins the two ideas. \"Then the game was over, we ate\" is a run-on."],
  ["I ___ my homework before I played.", ["did", "done"], "\"I did\" or \"I have done.\" Never \"I done.\""],
  ["Me and Sam played. → Better: ___ played.", ["Sam and I", "Me and Sam"], "Put the other person first, and use I when you're doing the action."],
  ["I could ___ beaten him if I had more health.", ["have", "of"], "Could HAVE. \"Could of\" is a sound mistake."],
  ["The AI ___ the picture in two seconds.", ["drew", "drawed"], "DRAW becomes DREW in the past."],
  ["I ___ the whole map yesterday.", ["explored", "explore"], "Yesterday means past: explored."],
  ["___ you know AI can write music?", ["Did", "Do"], "Both work, but for something you just learned, \"Did you know\" is the hook phrase."],
  ["It's ___ to make friends online.", ["harder", "more hard"], "Use \"harder\" for short words."],
];

const proves: Omit<Prove, "id" | "kind">[] = [
  {
    reason: "AI should make game worlds because players never run out of adventures.",
    quote: "\"AI can create a brand-new world every time you start a game.\"",
    o: [
      "This proves that AI can create a brand-new world every time you start a game.",
      "This proves that you could play every day and still find places nobody has ever seen, so the game never gets boring.",
      "This proves that games cost money.",
    ],
    a: 1,
    why: "The winner says what the quote MEANS for a kid. The first one just repeats the quote.",
  },
  {
    reason: "Kids should get recess every day because it helps them focus.",
    quote: "\"Students who take short breaks pay better attention in class.\"",
    o: [
      "This proves that recess is outside.",
      "This proves that students who take short breaks pay better attention.",
      "This proves that ten minutes of running around can help a kid finally understand a hard math lesson.",
    ],
    a: 2,
    why: "It explains what better attention looks like for a real kid.",
  },
  {
    reason: "Video games can teach kids to never give up.",
    quote: "\"Players fail a level about eight times before they beat it.\"",
    o: [
      "This proves that kids learn to try again and again, the same way you have to keep practicing a hard spelling test.",
      "This proves that players fail a level about eight times.",
      "This proves that levels are hard.",
    ],
    a: 0,
    why: "It connects the number to a lesson for kids: keep trying.",
  },
  {
    reason: "Self-driving cars could make roads safer.",
    quote: "\"Most crashes happen because a driver was distracted.\"",
    o: [
      "This proves that most crashes happen because of distracted drivers.",
      "This proves that a computer that never looks at its phone could stop a lot of crashes.",
      "This proves that cars are fast.",
    ],
    a: 1,
    why: "It explains WHY the quote helps the reason: robots don't get distracted.",
  },
  {
    reason: "Schools should teach coding.",
    quote: "\"Many of the fastest-growing jobs use computer code.\"",
    o: [
      "This proves that jobs use code.",
      "This proves that coding is a word.",
      "This proves that kids who learn coding now will be ready for the jobs that will be everywhere when they grow up.",
    ],
    a: 2,
    why: "It tells what the quote means for a kid's future.",
  },
  {
    reason: "Too much screen time can hurt sleep.",
    quote: "\"Screens give off blue light that tells your brain it is still daytime.\"",
    o: [
      "This proves that playing a game right before bed can trick your brain, so you lie awake and feel tired the next day.",
      "This proves that screens give off blue light.",
      "This proves that it is daytime.",
    ],
    a: 0,
    why: "It explains what blue light does to a kid at bedtime.",
  },
  {
    reason: "AI can help kids learn.",
    quote: "\"AI tutors can explain the same idea in many different ways.\"",
    o: [
      "This proves that AI tutors explain ideas in different ways.",
      "This proves that if you don't get fractions the first time, AI can keep trying new examples until it clicks for you.",
      "This proves that tutors are people.",
    ],
    a: 1,
    why: "It shows how the quote would help a real kid who is stuck.",
  },
  {
    reason: "Robots should help in hospitals.",
    quote: "\"Robots can work all night without getting tired.\"",
    o: [
      "This proves that robots can work all night.",
      "This proves that robots are metal.",
      "This proves that a sick kid at 3 a.m. could still get help right away, even when nurses are worn out.",
    ],
    a: 2,
    why: "It makes the quote matter to a person.",
  },
  {
    reason: "Kids should be allowed to have pets.",
    quote: "\"Kids who care for pets learn responsibility.\"",
    o: [
      "This proves that feeding a dog like Ellie every morning teaches you to remember jobs without being told.",
      "This proves that kids who care for pets learn responsibility.",
      "This proves that dogs are fluffy.",
    ],
    a: 0,
    why: "It shows what responsibility looks like in real life.",
  },
  {
    reason: "Game makers should not use AI for everything.",
    quote: "\"Some players say AI worlds feel empty and repeat the same ideas.\"",
    o: [
      "This proves that some players say AI worlds feel empty.",
      "This proves that a game with no human ideas could feel like walking through the same boring hallway over and over.",
      "This proves that AI is a computer.",
    ],
    a: 1,
    why: "It explains what \"empty\" would feel like to a player.",
  },
];

const realfakes: [string, boolean, string][] = [
  ["Lots of kids like games.", false, "Fake. No moment, no place, no \"I.\" It could be anyone."],
  ["Last summer, I beat every level of my favorite game in two weeks, and then I was bored because there was nothing new.", true, "Real! A time (last summer), what happened, and how you felt."],
  ["Everyone knows AI is cool.", false, "Fake. It's an opinion, not a moment from your life."],
  ["When I was seven, my sister and I built a robot from a kit, and it took us three tries to make it walk.", true, "Real! A time, people, and what happened."],
  ["Games are fun for many people.", false, "Fake. No \"I,\" no time, no story."],
  ["Yesterday, Ellie got scared of the robot vacuum and hid under my bed for an hour.", true, "Real! When, who, and what happened."],
  ["Many students use computers at school.", false, "Fake. It's a fact about everyone, not a moment."],
  ["One time at recess, my team lost because nobody talked, so the next day we made a plan and won.", true, "Real! It tells a moment and a lesson."],
  ["I like coding.", false, "Fake. It's true, but it's not a moment. WHEN did you code? What happened?"],
  ["Last weekend, I asked an AI to explain volcanoes, and it gave me an example with soda that finally made sense.", true, "Real! When, what you did, and what happened."],
  ["Some kids play too much.", false, "Fake. No \"I\" and no moment."],
  ["On my birthday, I got a new game, and I played it so long that my eyes hurt the next morning.", true, "Real! A day, what happened, and a result."],
  ["Technology is everywhere.", false, "Fake. A big general statement, not your life."],
  ["In second grade, I was scared to read out loud, but I practiced with my mom every night and got better.", true, "Real! A time, a feeling, and what changed."],
  ["People say exercise is good.", false, "Fake. That's what OTHER people say, not your moment."],
  ["This morning, I typed my essay faster than ever because I kept my fingers on the home row.", true, "Real! When, what you did, and why it worked."],
];

const lives: [string, string][] = [
  ["AI-made game worlds would keep games exciting.", "Think of a time a game got boring because you finished everything."],
  ["Video games teach kids to never give up.", "Think of a level or boss you failed again and again before you won."],
  ["Kids should have pets.", "Think of something you did with Ellie."],
  ["Recess helps kids focus.", "Think of a day you came in from recess and felt ready (or a day you missed it)."],
  ["Kids should learn to code.", "Think of a time you built or programmed something, or followed steps to make something work."],
  ["Practice makes you better.", "Think of something you were bad at and got better at by practicing."],
  ["Working as a team beats working alone.", "Think of a game, sport, or project where your team had to work together."],
  ["Screens before bed are a bad idea.", "Think of a night you played or watched something late."],
];

const hooks: Omit<Hook, "id" | "kind">[] = [
  {
    topic: "Should AI make video game worlds?",
    bad: "Firstly, I think AI should make games because of three reasons.",
    o: [
      "Have you ever finished a game and wished there was still more to explore?",
      "Firstly, AI is good. Secondly, games are good.",
      "This essay is about AI and games.",
    ],
    a: 0,
    why: "A question pulls the reader in. \"Firstly\" and \"This essay is about\" are boring starts.",
  },
  {
    topic: "Should kids have a daily screen time limit?",
    bad: "Firstly, screen time is something I will write about.",
    o: [
      "I am going to tell you about screen time.",
      "It's 10 p.m., your eyes burn, and you whisper, \"Just one more level.\"",
      "Firstly, screens. Secondly, limits.",
    ],
    a: 1,
    why: "A mini-scene drops the reader into a moment.",
  },
  {
    topic: "Should schools teach coding?",
    bad: "Firstly, coding is important because of reasons.",
    o: [
      "In this essay I will talk about coding.",
      "Firstly, coding. Secondly, school.",
      "What if you could build your own game before you turn ten?",
    ],
    a: 2,
    why: "A \"What if\" question makes the reader curious.",
  },
  {
    topic: "Should robots help in hospitals?",
    bad: "Firstly, robots should help in hospitals.",
    o: [
      "Imagine a robot rolling into your hospital room at midnight with exactly the medicine you need.",
      "Robots are a topic.",
      "Firstly, robots. Secondly, doctors.",
    ],
    a: 0,
    why: "\"Imagine...\" paints a picture.",
  },
  {
    topic: "Can video games be good for kids?",
    bad: "Firstly, video games are good for three reasons.",
    o: [
      "My essay is about video games.",
      "Did you know some surgeons warm up for operations by playing video games?",
      "Firstly, games. Secondly, kids.",
    ],
    a: 1,
    why: "A surprising fact as a question grabs attention.",
  },
  {
    topic: "Should every kid have a pet?",
    bad: "Firstly, pets are good. Secondly, they are fun.",
    o: [
      "Pets will be talked about in this essay.",
      "Firstly, I like dogs.",
      "Every morning, a fluffy sheepadoodle named Ellie jumps on my bed like an alarm clock with fur.",
    ],
    a: 2,
    why: "A real mini-scene from your life is a great hook.",
  },
  {
    topic: "Should self-driving cars be allowed?",
    bad: "Firstly, self-driving cars are cool.",
    o: [
      "Picture a car pulling up to your school with nobody in the driver's seat.",
      "I will now explain self-driving cars.",
      "Firstly, cars. Secondly, driving.",
    ],
    a: 0,
    why: "\"Picture...\" puts the reader right there.",
  },
  {
    topic: "Should kids get homework?",
    bad: "Firstly, homework is a thing kids get.",
    o: [
      "This essay is about homework.",
      "Have you ever finished your homework and realized you finally understood fractions?",
      "Firstly, homework. Secondly, kids.",
    ],
    a: 1,
    why: "A question about the reader's own life works.",
  },
];

const proofs: [string, string, number][] = [
  [
    "well it's true AI can make games and I think it should because players never run out of adventures.",
    "Well, it's true. AI can make games. I think it should because players never run out of adventures.",
    4,
  ],
  ["i now that ai is fast. it can build a city in seconds", "I know that AI is fast. It can build a city in seconds.", 5],
  ["A experience from my life is when i beat a hard level it was funner than any other game.", "An experience from my life is when I beat a hard level. It was more fun than any other game.", 4],
  ["ellie ran to the door and she barked at the robot and then she hid under the bed.", "Ellie ran to the door. She barked at the robot. Then she hid under the bed.", 4],
  ["some people think games are bad i think they teach kids to never give up.", "Some people think games are bad. I think they teach kids to never give up.", 3],
  ["last summer i played every level and got bored this shows that games need new worlds.", "Last summer I played every level and got bored. This shows that games need new worlds.", 4],
  ["Do you now how ai works? it learns from lots of examples", "Do you know how AI works? It learns from lots of examples.", 4],
  ["robots can help doctors they never get tired and they can work all night.", "Robots can help doctors. They never get tired, and they can work all night.", 3],
  ["In dallas we have a huge library it has a whole room of computers.", "In Dallas we have a huge library. It has a whole room of computers.", 3],
  ["the article says that ai can draw. this proves that kids could make art with a computer", "The article says that AI can draw. This proves that kids could make art with a computer.", 3],
];

let n = 0;
const id = (k: string) => `${k}${++n}`;
export const ITEMS: Item[] = [
  ...runons.map((t) => ({ id: id("r"), kind: "runon" as const, t })),
  ...capitals.map(([t, why]) => ({ id: id("c"), kind: "capital" as const, t, why })),
  ...duels.map(([s, o, why]) => ({ id: id("d"), kind: "duel" as const, s, o, why })),
  ...proves.map((p) => ({ id: id("p"), kind: "prove" as const, ...p })),
  ...realfakes.map(([t, real, why]) => ({ id: id("f"), kind: "realfake" as const, t, real, why })),
  ...lives.map(([reason, hint]) => ({ id: id("l"), kind: "life" as const, reason, hint })),
  ...hooks.map((h) => ({ id: id("h"), kind: "hook" as const, ...h })),
  ...proofs.map(([bad, good, k]) => ({ id: id("x"), kind: "proof" as const, bad, good, n: k })),
];
export const itemById = (i: string) => ITEMS.find((x) => x.id === i);

export const BOSSES: Record<Kind, { name: string; icon: string; color: string; job: string }> = {
  runon: { name: "Run-On Monster", icon: "🐲", color: "#ff6b81", job: "Cut the crashing sentence where one thought ends." },
  capital: { name: "Capital Catch", icon: "⚡", color: "#ffd166", job: "Zap every word that needs a capital letter." },
  duel: { name: "Word Duel", icon: "⚔️", color: "#4cc9f0", job: "Pick the right word." },
  prove: { name: "Prove It Boss", icon: "🧠", color: "#8f78ff", job: "Pick the explanation that says what the quote MEANS for a kid." },
  realfake: { name: "Real or Fake?", icon: "🕵️", color: "#3ddc97", job: "Is this a REAL life example (a moment) or a FAKE one?" },
  life: { name: "Life Example Forge", icon: "🔨", color: "#3ddc97", job: "Write a real moment from your life." },
  proof: { name: "Proofread Patrol", icon: "🔍", color: "#ff6b81", job: "Fix EVERY mistake: run-ons, capitals, end marks, wrong words." },
  hook: { name: "Hook Forge", icon: "🪝", color: "#ff9f43", job: "Turn a boring \"Firstly\" opener into a hook." },
};

/** Parse a run-on: words, the word indexes a cut goes after, and the fixed sentence. */
export function parseRunOn(t: string) {
  const words: string[] = [];
  const cuts: number[] = [];
  const drop = new Set<number>();
  const parts = t.split(/\s+/);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p === "/" || p === "/-") {
      cuts.push(words.length - 1);
      if (p === "/-") drop.add(words.length);
    } else words.push(p);
  }
  const fixed: string[] = [];
  words.forEach((w, i) => {
    if (drop.has(i)) return;
    let out = w;
    if (cuts.includes(i - 1) || (drop.has(i - 1) && cuts.includes(i - 2))) out = out[0].toUpperCase() + out.slice(1);
    if (cuts.includes(i)) out = out.replace(/[,;]$/, "") + ".";
    fixed.push(out);
  });
  return { words, cuts, drop, fixed: fixed.join(" ") };
}

/** Parse a Capital Catch line: display words (lowercase) and which need capitals. */
export function parseCapital(t: string) {
  const raw = t.split(/\s+/);
  const need: number[] = [];
  const words = raw.map((w, i) => {
    if (w.startsWith("*")) {
      need.push(i);
      return w.slice(1);
    }
    return w;
  });
  const fix = (w: string) => (/^ai\b/i.test(w) ? "AI" + w.slice(2) : w[0].toUpperCase() + w.slice(1));
  return { words, need, fixed: words.map((w, i) => (need.includes(i) ? fix(w) : w)).join(" "), fix };
}
