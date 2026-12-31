import type { LessonId } from "../lessons.ts";

export interface LessonText {
  title: string;
  /** What Hoot says at the start. */
  hoot: string;
  points: string[];
  /** Only shown if somebody wants to know more. */
  more: string[];
  quiz: { question: string; answers: string[]; because: string };
}

export interface SchoolTexts {
  title: string;
  open: { start: string; goOn: (done: number, all: number) => string; done: string };
  welcome: string;
  welcomeBack: string;
  finished: string;
  begin: string;
  goOn: string;
  again: string;
  lessons: string;
  progress: (done: number, all: number) => string;
  lessonNumber: (n: number, all: number) => string;
  isDone: string;
  back: string;
  next: string;
  finish: string;
  more: string;
  sources: string;
  quiz: string;
  right: string;
  wrong: string;
  cheatSheet: string;
  cheatSheetHint: string;
  steps: string[];
  scope: string;
  pictures: {
    describe: Record<Exclude<LessonId, "sights">, string>;
    muzzle: string; backstop: string; touches: string; fromAbove: string; fromFront: string;
    wrong: string; right: string; feet: string;
    breath: string[]; tooShort: string; middle: string; tooDeep: string;
    release: string; leaves: string; stay: string; shoot: string; lowerNow: string; seconds: string; groupCentre: string;
  };
  sightsGame: { hint: string; side: string; height: string; centred: string; result: (sight: string, hit: string) => string; reset: string };
  lesson: Record<LessonId, LessonText>;
}

export const en: SchoolTexts = {
  title: "Shooting school",
  open: { start: "Learn to shoot", goOn: (done, all) => `Keep learning (${done}/${all})`, done: "Tips & tricks" },
  welcome: "Welcome to my shooting school! In 13 short lessons I’ll show you everything you need to get started.",
  welcomeBack: "Good to see you again! We’ll carry on where you stopped.",
  finished: "You know the basics! Come back whenever you want to look something up.",
  begin: "Start",
  goOn: "Continue",
  again: "Start again",
  lessons: "Lessons",
  progress: (done, all) => `${done} of ${all} done`,
  lessonNumber: (n, all) => `Lesson ${n} of ${all}`,
  isDone: "done",
  back: "Back",
  next: "Next",
  finish: "Finish",
  more: "More about this",
  sources: "Sources",
  quiz: "Quick question",
  right: "Correct!",
  wrong: "Not quite.",
  cheatSheet: "Cheat sheet: one shot in 8 steps",
  cheatSheetHint: "Always the same order. That way it becomes a habit.",
  steps: [
    "Stand, grip, breathe calmly.",
    "Breathe in deeply and raise the gun above the target.",
    "Breathe out and lower it to the top edge of the target. Take up the first stage of the trigger.",
    "Breathe in lightly, then breathe out slowly while the gun sinks below the black.",
    "Hold your breath. Look at the front sight, not at the target.",
    "Press evenly until the shot breaks.",
    "Stay on target for 2 seconds.",
    "Lower the gun and think: where did the shot go?",
  ],
  scope: "Written for the 10 m air pistol. Safety, breathing, trigger and follow-through matter just as much with a rifle, but stance, grip and sights are different there. The drawings show right-handed shooters. If you shoot left-handed, imagine them mirrored.",
  pictures: {
    describe: {
      safety: "The pistol points at the backstop",
      target: "A hole that touches the line of the 10",
      stance: "Side-on stance, seen from above and from the front",
      grip: "Pistol with four numbered spots",
      zero: "Moving the feet turns the arm onto the target",
      hold: "The sights float in an area below the black",
      breathing: "The gun rises and sinks with two breaths",
      trigger: "Three positions of the finger on the trigger",
      follow: "Trigger, pellet leaves the barrel, 2 seconds of follow-through",
      lower: "Shoot within 6 seconds, otherwise lower the gun",
      read: "A tight group to the upper right of the centre",
      start: "White back of the target with a group",
    },
    muzzle: "Muzzle", backstop: "Backstop", touches: "touches the line: 10", fromAbove: "from above", fromFront: "from the front",
    wrong: "next to it", right: "on target", feet: "move your feet",
    breath: ["breathe in", "breathe out", "lightly in, slowly out", "hold + shot"], tooShort: "tip", middle: "middle", tooDeep: "joint",
    release: "Trigger breaks", leaves: "Pellet is out", stay: "stay on target for 2 seconds", shoot: "shoot", lowerNow: "lower the gun", seconds: "s", groupCentre: "centre of the group",
  },
  sightsGame: {
    hint: "Try it: move the front sight and see where the shot lands.",
    side: "Front sight left or right", height: "Front sight low or high", centred: "Perfectly aligned: the shot hits the centre.",
    result: (sight, hit) => `Front sight ${sight}: the shot lands ${hit}.`, reset: "Align the sights",
  },
  lesson: {
    safety: {
      title: "Safety first",
      hoot: "This is the most important lesson. These rules always apply, even with an air pistol and even if it’s not loaded.",
      points: [
        "The muzzle always points towards the backstop. Never turn around with the gun in your hand.",
        "Only load and aim at the firing point. Your finger touches the trigger only when the muzzle points at the target.",
        "Only put the gun down when it’s unloaded and open.",
        "Is somebody at the targets? Then hands off guns and pellets.",
      ],
      more: [
        "Something jams? Keep the muzzle pointing at the backstop, take your finger off the trigger, raise your free hand and wait for the range officer.",
        "Never shoot without a range officer. What they say goes, always.",
        "Every model is loaded differently. Before your first shot, let somebody show you how your gun is loaded, unloaded and checked. No app can replace that.",
        "Practising without a pellet is great training. The range officer has to allow it, and the gun must be unloaded and checked.",
        "Pellets are usually made of lead. Wash your hands after shooting and before eating.",
      ],
      quiz: {
        question: "Your pistol jams. What do you do?",
        answers: ["I turn around and show it to somebody.", "Muzzle stays forward, finger off, raise my free hand.", "I quickly put it on the table."],
        because: "The muzzle stays on the backstop, and help comes to you.",
      },
    },
    target: {
      title: "The target",
      hoot: "The 10 is as small as a shirt button. You don’t have to hit it right away!",
      points: [
        "You shoot from 10 metres. The 10 is 11.5 mm wide, every further ring adds 8 mm on each side.",
        "If the hole only touches the line of a ring, the higher ring counts.",
        "At first, it matters more that your shots are close together than that they are in the centre.",
      ],
      more: [
        "The black area contains the rings 7 to 10. It’s just there so you can see where to aim.",
        "In decimal scoring there are points in between: the best shot is worth 10.9. My scan works out both.",
        "Why close together first? It means you do the same thing every time. Moving the group to the centre is easy afterwards.",
      ],
      quiz: {
        question: "The hole lies in the 9 but just touches the line of the 10. What does it count?",
        answers: ["10", "9", "The average"],
        because: "Touching is enough, the higher ring counts.",
      },
    },
    stance: {
      title: "Stance",
      hoot: "A good shot starts at your feet. I should know, I stand on branches!",
      points: [
        "Stand side-on: the shoulder of your shooting arm points at the target.",
        "Feet about shoulder-width apart, weight evenly on both. Legs straight, but not cramped.",
        "Upper body and head are upright. Only turn your head towards the target.",
        "Put your free hand in your pocket or on your belt so that it doesn’t swing.",
      ],
      more: [
        "If your neck is tense, open the stance a little: turn your feet slightly towards the target until your head sits easily.",
        "You can lean back slightly to balance the weight of the gun. Don’t overdo it, your back won’t like it.",
        "Shoulders stay down. Pull them up once on purpose and let them drop: that’s where they belong.",
        "The arm is straight, the elbow and wrist are firm. Arm and pistol move as one piece.",
      ],
      quiz: {
        question: "Where does your free hand go?",
        answers: ["On the pistol, to support it", "It hangs loose", "In your pocket or on your belt"],
        because: "It’s still there. In air pistol you may only hold the gun with one hand.",
      },
    },
    grip: {
      title: "Grip",
      hoot: "Always grip the same way. Your hand should fit like a key in a lock.",
      points: [
        "Your free hand holds the barrel, the muzzle points forward. Push the shooting hand up high into the grip, between thumb and index finger.",
        "The middle finger carries most of the weight.",
        "The thumb just rests there. It doesn’t press.",
        "The index finger doesn’t touch the grip. Only then can it move freely.",
      ],
      more: [
        "How firm? Firm enough to hold the gun safely. If your knuckles turn white, it’s too much. It matters most that the pressure is always the same.",
        "The test: grip, raise, look. If the front sight is in the middle of the rear sight by itself, your grip is right. If not, grip again instead of bending your wrist.",
        "Many grips and triggers can be adjusted. Ask somebody experienced in your club before you file or turn anything.",
      ],
      quiz: {
        question: "You raise the pistol and the front sight is off to one side. What now?",
        answers: ["Grip again", "Correct it with the wrist", "Press harder with the thumb"],
        because: "A bent wrist doesn’t stay bent the same way. A good grip aligns the sights by itself.",
      },
    },
    zero: {
      title: "Zero position",
      hoot: "Your body has a favourite direction. Let’s point it at the target!",
      points: [
        "Raise the pistol, breathe out and close your eyes for 2 to 3 seconds.",
        "Open your eyes: where are you pointing now? That’s where your body wants to go.",
        "Next to the target? Then move your feet, not your arm. Repeat until it fits.",
      ],
      more: [
        "If you pull your arm onto the target with muscle power, it drifts back in the moment of the shot.",
        "Pointing too far right? Turn your whole stance a little to the left, and the other way round.",
        "Check it again after every break and as soon as several shots go off to the same side.",
        "Do this with the gun unloaded.",
      ],
      quiz: {
        question: "After opening your eyes you’re pointing left of the target. What do you do?",
        answers: ["Pull the arm to the right", "Move your feet", "Turn the sights"],
        because: "Your feet turn your whole body, so your arm stays relaxed.",
      },
    },
    sights: {
      title: "Rear sight and front sight",
      hoot: "Here’s the secret: look at the front sight, not at the target. The black circle may be blurry!",
      points: [
        "The front sight stands in the middle of the notch, with equal light on both sides.",
        "At the top, both form a straight line.",
        "Your eye stays on the front sight. Below the black circle there’s a narrow white strip.",
      ],
      more: [
        "Your eye can only see one distance sharply. If it’s the target, you won’t notice that the sights are crooked.",
        "The maths: with 32 cm between the sights, a front sight that’s off by 1 mm moves the shot by 31 mm. That’s almost four rings.",
        "If the whole aligned pistol is off by 1 mm sideways, without tilting, the shot only moves by 1 mm. So clean sights beat a steady hand.",
        "Why below the black? Black sights are hard to see against black. The sights are set so that the shot still lands in the centre.",
      ],
      quiz: {
        question: "What should be sharp?",
        answers: ["The target", "Both, alternately", "The front sight"],
        because: "Jumping back and forth tires your eye. Stay on the front sight.",
      },
    },
    hold: {
      title: "It’s allowed to wobble",
      hoot: "Nobody can hold perfectly still, not even me. The trick is to shoot anyway.",
      points: [
        "Your sights float in a small area below the black. That’s normal.",
        "Accept the floating. Don’t wait for the perfect moment.",
        "Keep the sights aligned and press evenly, even while it’s moving.",
      ],
      more: [
        "If you wait for the moment when everything is right, you’ll jerk the trigger. That costs far more rings than the wobbling.",
        "The area gets smaller all by itself with practice.",
        "A good exercise: turn the target around and shoot at the white back. Without a 10 there’s nothing to force.",
      ],
      quiz: {
        question: "Your pistol floats slightly, the sights are aligned. What do you do?",
        answers: ["Pull quickly when it’s in the middle", "Keep pressing evenly", "Grip tighter"],
        because: "A calm trigger in the wobble beats a jerk in the middle.",
      },
    },
    breathing: {
      title: "Breathing",
      hoot: "Your breath is a lift for your arm. It raises the pistol and lets it down softly.",
      points: [
        "Breathe in deeply and raise the pistol above the target.",
        "Breathe out normally and lower it to the top edge of the target. Pause briefly.",
        "Breathe in lightly, then breathe out slowly and let the pistol sink below the black.",
        "Hold your breath and shoot. You breathe again after the follow-through.",
      ],
      more: [
        "Breathe into your belly. That calms you, while breathing into your chest tends to wake you up.",
        "The pause should last 10 seconds at most. If you feel short of air, it was already too long.",
        "Before the first shot and between shots: breathe calmly in and out 1 to 3 times.",
        "Practise the lift without a pellet first, 10 times in a row. Soon you won’t have to think about it.",
      ],
      quiz: {
        question: "You’re aiming and running out of air. What now?",
        answers: ["Lower the gun and start again", "Shoot quickly", "Take a quick breath and keep aiming"],
        because: "With too little air your eye and hand get worse. Starting again costs nothing.",
      },
    },
    trigger: {
      title: "Trigger",
      hoot: "The heart of shooting! Press slowly, as if you didn’t want to wake anybody.",
      points: [
        "The middle of the first part of your finger lies on the trigger, neither the tip nor the joint.",
        "First press lightly until you feel resistance. That’s the end of the first stage.",
        "Then increase the pressure evenly, straight back. Only the finger moves.",
        "The shot may surprise you a little. That’s a good sign.",
      ],
      more: [
        "For the air pistol the trigger must weigh at least 500 grams. For beginners, one teaching booklet suggests 300 grams for the first stage and 200 grams for the rest.",
        "Practise it without a pellet, using the dry-fire setting of your gun. If the front sight stays still when it clicks, you’ve done it right.",
        "Say to yourself: “Front sight … front sight … front sight …” That keeps your head busy while your finger works.",
      ],
      quiz: {
        question: "When does the shot break?",
        answers: ["When I say “now”", "As soon as the 10 is in the middle", "At some point while I keep pressing evenly"],
        because: "If you decide on a moment, you’ll jerk. If you keep pressing, the pistol stays still.",
      },
    },
    follow: {
      title: "Follow-through",
      hoot: "The shot is out? Act as if nothing happened. We owls don’t brake in mid-flight either.",
      points: [
        "After the shot, stay on target for 2 seconds. Arm, eye and finger stay where they are.",
        "Remember where the front sight was when the shot broke.",
        "Only then lower the gun and breathe on.",
      ],
      more: [
        "The pellet needs roughly a hundredth of a second from the trigger to the end of the barrel. If you get used to lowering at once, you’ll soon relax too early.",
        "Some say that you can still influence the pellet in the air. You can’t. Once it’s out, it flies alone.",
        "Tip: before you look at the target, say where the shot went. The more often you’re right, the better you feel what you’re doing.",
      ],
      quiz: {
        question: "Why do you follow through?",
        answers: ["To steer the pellet in the air", "So that I don’t relax while it’s still in the barrel", "Because it looks good"],
        because: "And you also see where the shot went.",
      },
    },
    lower: {
      title: "Lowering is a strength",
      hoot: "Not every raise needs a shot. Lowering is free, a bad shot costs rings.",
      points: [
        "Once you’re below the black, the shot should come within 3 to 6 seconds.",
        "It’s getting shakier, blurry or you’re short of air? Take your finger off and lower the gun.",
        "Take a few breaths and start again from the beginning.",
      ],
      more: [
        "The teaching booklet of the Gau NAB tells the story of Uwe Potteck at the 1976 Olympics in Montreal: he raised the gun twelve times for his last shot. Then he won gold with a world record.",
        "Lowering also counts if your thoughts wander.",
        "The muzzle still points at the backstop while you lower and rest. The gun is loaded!",
      ],
      quiz: {
        question: "You’ve been aiming for 8 seconds and it’s getting shaky. What now?",
        answers: ["Lower the gun", "Pull through quickly", "Hold tighter"],
        because: "The best moment is over. The next raise is a fresh chance.",
      },
    },
    read: {
      title: "Reading the target",
      hoot: "Every target is a clue. But one shot isn’t proof yet!",
      points: [
        "Look at the group, not at single shots. 10 shots are a start, 30 say more.",
        "Tight group, but off-centre? You shoot evenly. The sights or your stance don’t fit yet.",
        "Shots all over the place? Leave the sights alone and practise grip, trigger and follow-through.",
      ],
      more: [
        "Adjusting the sights: move the rear sight to where the hits should go. Group too far right? Rear sight to the left. Too low? Rear sight up. The manual says which screw to turn and which way.",
        "Only adjust in small steps, then shoot 10 more. Only change one thing at a time.",
        "If you scan your targets here, I work out the centre of your group and show you how it changes.",
      ],
      quiz: {
        question: "Three shots are on the left, seven are spread around the centre. Adjust the sights?",
        answers: ["Yes, to the right", "Yes, to the left", "No, shoot more first"],
        because: "That can be chance. Only a group that keeps landing in the same spot is a reason.",
      },
    },
    start: {
      title: "Your first training",
      hoot: "You’re ready! This is what your first training could look like.",
      points: [
        "Without a pellet: find your zero position, then raise, breathe and press 10 times.",
        "Turn the target around and shoot 10 shots at the white side. Only the sights and trigger count.",
        "Shoot 3 normal targets with 10 shots each. Take a break in between.",
        "Scan the targets. Next time, choose just one thing to practise.",
      ],
      more: [
        "This plan is my own suggestion, put together from exercises in the teaching material.",
        "40 good shots are better than 100 tired ones. If your arm gets heavy, stop.",
        "A club gun is fine to begin with. Buy your own once you know what fits your hand.",
        "If you can, ask an experienced person in the club to watch you for 5 minutes. They’ll see things that neither you nor I can see.",
      ],
      quiz: {
        question: "How many things do you practise at a time?",
        answers: ["As many as possible", "One", "None, just shoot"],
        because: "Only then do you know what has helped.",
      },
    },
  },
};
