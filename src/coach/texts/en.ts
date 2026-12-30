import type { Pattern } from "../detect.ts";
import type { CauseId, ExerciseId } from "../knowledge.ts";
import type { CallVerdict, Verdict } from "../progress.ts";

interface Cause { title: string; why: string; example: string }
interface Exercise { title: string; goal: string; steps: string[]; example: string; basis: string }

export interface CoachTexts {
  patterns: Record<Pattern, string>;
  /** hit: the side on which the shots are. */
  causes: Record<CauseId, (hit: string) => Cause>;
  exercises: Record<ExerciseId, Exercise>;
  sides: { right: string; left: string };
  hint: {
    first: (pattern: string) => string;
    confirmed: (pattern: string, agreeing: number, trainings: number) => string;
    open: string;
  };
  case: {
    title: (pattern: string) => string;
    seen: (shots: number, offset: string | null) => string;
    exampleSeen: string;
    first: string;
    suspects: string; example: string; test: string; positive: string; sights: string; limits: string; standing: string;
    sources: string; examplePicture: string;
  };
  notebook: { title: string; intro: string; patterns: string; exercises: string; open: string };
  focus: {
    title: string; none: string; label: (name: string) => string; choose: string; hint: string; set: string; remove: string;
    helped: (name: string) => string; compared: (before: number, after: number) => string;
    collecting: (before: number, after: number) => string;
    before: string; with: string; result: string; score: string; offset: string; spread: string;
    verdicts: Record<Verdict, string>; caution: string;
  };
  calls: {
    button: string; continue: (n: number) => string; title: string; how: string; undo: string; clear: string; done: (n: number) => string;
    belongs: (n: number) => string; mismatch: (called: number, found: number) => string;
    report: string; called: string; hit: string; picture: string;
    verdicts: Record<CallVerdict, (distance: string, direction: string) => string>;
  };
  settings: { title: string; on: string; off: string; show: string; hand: string; right: string; left: string; onHint: string };
  back: string;
  steps: string; goal: string; basis: string; safety: string;
}

export const en: CoachTexts = {
  patterns: {
    right: "right", left: "left", high: "high", low: "low",
    highRight: "high right", highLeft: "high left", lowRight: "low right", lowLeft: "low left",
    tightOff: "tight, but off centre", horizontal: "spread sideways", vertical: "spread up and down",
    rising: "low left to high right", falling: "high left to low right", spread: "spread in all directions",
  },
  sides: { right: "right", left: "left" },
  causes: {
    thumb: (hit) => ({
      title: "Thumb presses along",
      why: `If the thumb tenses up while you pull the trigger, it pushes the pistol to the ${hit}.`,
      example: "Rest your thumb as if a sleeping chick were under it.",
    }),
    sightSide: (hit) => ({
      title: `Front sight too far ${hit}`,
      why: `If there is less light on the ${hit} of the front sight than on the other side, the shot goes ${hit}.`,
      example: "Two strips of light, both equally wide. Only then the shot may go.",
    }),
    fingertip: (hit) => ({
      title: "Only the fingertip on the trigger",
      why: `The tip easily pushes at an angle instead of straight back. The shot can then go ${hit}. Sources disagree on the side, so test it.`,
      example: "On a pistol, the middle of the first finger pad belongs on the trigger.",
    }),
    fingerDeep: (hit) => ({
      title: "Finger too far through",
      why: `If the trigger sits in the joint, the finger pulls at an angle and takes the pistol to the ${hit}.`,
      example: "Is the trigger in the crease of your finger? Move it back to the middle of the pad.",
    }),
    fingerOnGrip: () => ({
      title: "Trigger finger touches the grip",
      why: "If the finger lies against the grip, it pushes the pistol aside when it bends.",
      example: "A sheet of paper should fit between finger and grip.",
    }),
    gripSqueeze: (hit) => ({
      title: "Hand squeezes along",
      why: `If the whole hand closes with the trigger, the wrist bends to the ${hit}.`,
      example: "Grip firmly first, then only the finger moves. Like ringing a bell without shaking the house.",
    }),
    jerk: () => ({
      title: "Trigger jerked",
      why: "A sudden pull drags the muzzle down before the pellet has left the barrel.",
      example: "Does the front sight dip at the moment of the shot? Then you were in a hurry.",
    }),
    wristLoose: () => ({
      title: "Wrist gives way",
      why: "If the wrist gets softer at the shot, the muzzle tips away.",
      example: "Forearm and pistol are one piece, like a wing in gliding flight.",
    }),
    cant: (hit) => ({
      title: `Pistol tilted to the ${hit}`,
      why: `If the pistol leans to the ${hit}, the shots go there and slightly low. This often comes from a tired arm.`,
      example: "Is the top edge of the rear sight level like a shelf? Check before each shot.",
    }),
    heel: () => ({
      title: "Heel of the hand pushes",
      why: "Pressure from below at the shot lifts the muzzle.",
      example: "Do you brace for a bang? An air pistol hardly kicks at all.",
    }),
    pullBack: () => ({
      title: "Pistol pulled towards you",
      why: "If the arm pulls back with the trigger finger, the muzzle rises.",
      example: "The arm stays long and still, only the finger comes to you.",
    }),
    elbow: () => ({
      title: "Elbow gives way",
      why: "If the elbow bends slightly at the shot, the arm loses its line.",
      example: "Stretch the arm before you aim and leave it like that until after the shot.",
    }),
    sightHigh: () => ({
      title: "Front sight too high",
      why: "If the front sight sticks out above the rear sight, or you aim into the black, the shots go high.",
      example: "Front and rear sight make one straight line, with a strip of white below the black.",
    }),
    sightLow: () => ({
      title: "Front sight too low",
      why: "If the front sight sinks into the notch, the shots go low.",
      example: "If your eyes drift to the target, the front sight sinks without you noticing.",
    }),
    followThrough: () => ({
      title: "Lowered too early",
      why: "After the trigger breaks, the pellet stays in the barrel for a moment. If you relax by then, the shot goes down too.",
      example: "Stay on target for two seconds after the shot. The hole won’t run away.",
    }),
    breathing: () => ({
      title: "Breathing while aiming",
      why: "Every breath lifts and lowers the gun, so the shots spread up and down.",
      example: "Breathe out, hold, shoot. Running out of air? Lower the gun and start again.",
    }),
    tired: () => ({
      title: "Arm and shoulder are tired",
      why: "A tired shoulder can’t hold the height. It often shows in the last targets.",
      example: "Compare your first target with the last one. Did it get longer? Take a break.",
    }),
    stance: () => ({
      title: "Stance doesn’t point at the target",
      why: "If your body points beside the target, your arm must push sideways all the time and swings back.",
      example: "Close your eyes, raise the gun, open them: where does it point? Correct with your feet, not your arm.",
    }),
    gripChanges: () => ({
      title: "Grip is different every time",
      why: "If the hand sits differently, the same trigger pull moves the gun differently.",
      example: "Always grip in the same order, like putting on your uniform.",
    }),
    lateShot: () => ({
      title: "Aimed for too long",
      why: "The hold gets shakier after a few seconds. Then you want to force the ten and pull.",
      example: "Good shots come early. If it takes too long, lower the gun. That is strength, not weakness.",
    }),
    sights: () => ({
      title: "Sights not adjusted",
      why: "If the group is tight and always in the same place, you are shooting evenly and only the sights are off.",
      example: "Two trainings, the same place? Then adjust the sights in small steps, as your gun’s manual says.",
    }),
    zeroPosition: () => ({
      title: "Natural position is off",
      why: "If your body relaxes towards a point beside the centre, every shot is pulled there.",
      example: "Aim, look away for 2 to 3 seconds, look back: that is where you really stand.",
    }),
    cheek: (hit) => ({
      title: "Cheek presses too hard",
      why: `A heavy head pushes the rifle to the ${hit}. Turning the sights then hardly helps.`,
      example: "Lay your head down as if on a pillow, not on a stamp.",
    }),
    eyeCentre: () => ({
      title: "Eye not centred in the rear sight",
      why: "If the rings in the sight are not evenly round each other, the shots go sideways without you noticing.",
      example: "Look for equal rings of light first, then the black.",
    }),
    rifleTrigger: () => ({
      title: "Trigger not pulled straight back",
      why: "Sideways pressure on the trigger turns the rifle at the last moment.",
      example: "On a rifle, a spot near the fingertip helps to press straight back.",
    }),
    shoulderSway: () => ({
      title: "Shoulder or upper body sways",
      why: "An unsteady shoulder at the butt or a badly placed back foot moves the rifle diagonally.",
      example: "Set the back foot anew and check whether the butt sits in the same place every time.",
    }),
    hipTwist: () => ({
      title: "Hip twisted or leaning back too far",
      why: "If hip and back shoulder are tense, the rifle swings diagonally.",
      example: "Build your position from the bottom up: feet, hip, shoulder, head.",
    }),
  },
  exercises: {
    coin: {
      title: "Coin test",
      goal: "Shows whether the gun moves when you pull the trigger.",
      steps: [
        "Use the dry-fire setting of your gun. No setting? Then ask your coach first.",
        "Have somebody lay a small coin flat on the barrel, near the front sight. They stand beside you, never in front.",
        "Pull the trigger 10 times slowly and evenly.",
        "Count how often the coin stays on.",
      ],
      example: "8 of 10 coins stay on? Clean work. If it always falls to the same side, we have our suspect.",
      basis: "Coaching practice. Fits the research: across 22 studies, a clean trigger pull goes along clearly with better results.",
    },
    fingerTest: {
      title: "Finger test",
      goal: "Finds the spot on your finger that moves the gun least.",
      steps: [
        "Shoot 10 shots with the middle of the first finger pad on the trigger.",
        "Shoot 10 shots a little closer to the fingertip, on a new target.",
        "Change nothing else and don’t touch the sights.",
        "Scan both targets and compare where the groups lie.",
      ],
      example: "Pad: centred. Tip: 6 mm to the side. Then the case is clear, for your finger.",
      basis: "My own test. Teaching material names the pad for pistols and a spot near the tip for rifles. There is no good study on the direction.",
    },
    whiteTarget: {
      title: "White target",
      goal: "Takes away the ten, so that you only watch sights and trigger.",
      steps: [
        "Turn the target round so that the white back faces you.",
        "Shoot 5 shots at the middle of the paper and only watch sights and trigger.",
        "Take a short break and repeat, 4 groups in all.",
        "Then shoot 10 shots at a normal target and scan it.",
      ],
      example: "Without a black circle there is nothing to hurry for. Many shots suddenly feel calm.",
      basis: "Teaching material of the Austrian Shooting Federation. I know of no study that measured the effect.",
    },
    followThrough: {
      title: "Follow through",
      goal: "Keeps the gun still until the pellet is out, and shows you where the shot went.",
      steps: [
        "Shoot and keep aiming for 2 seconds as if nothing had happened.",
        "Remember where the front sight was at the moment of the shot.",
        "Only then lower the gun.",
        "Do 6 groups of 5 shots, then 20 shots as a check.",
      ],
      example: "Count “twenty-one, twenty-two”, then land. Owls don’t brake in mid-air either.",
      basis: "Teaching material for pistol and rifle. Once the pellet has left the barrel you can’t steer it any more. The 2 seconds make sure that you don’t relax too soon.",
    },
    frontSight: {
      title: "Watch the sights",
      goal: "Trains your eyes to stay with the sights and not jump to the target.",
      steps: [
        "Aim at a white target without shooting.",
        "Pistol: see the front sight sharply, level at the top, equal light left and right.",
        "Rifle: see all rings of the sight evenly round each other.",
        "Hold for 5 seconds, lower, 10 times. Then shoot 10 shots like this.",
      ],
      example: "Front sight sharp, black blurred? Perfect. The other way round, your eye has escaped.",
      basis: "Teaching material. Across 22 studies, accurate aiming goes along clearly with better results.",
    },
    zeroPosition: {
      title: "Blind check",
      goal: "Shows where your body points without force.",
      steps: [
        "Take your position and aim at the centre without shooting.",
        "Close your eyes for 3 seconds, stay relaxed, then look again.",
        "Pointing sideways? Move your back foot by 1 to 2 cm and test again.",
        "Repeat before every group of 5 shots.",
      ],
      example: "Eyes open and you are looking at the 7 on the left? Then your feet are lying, not your hands.",
      basis: "Teaching material for rifle and pistol.",
    },
    regrip: {
      title: "Start fresh",
      goal: "Makes grip and stance the same every time.",
      steps: [
        "Shoot 5 shots.",
        "Put the gun down and leave your place.",
        "Build up stance and grip again, always in the same order.",
        "Do 4 groups, one target each, and compare them.",
      ],
      example: "Four groups in four places? Then it’s not your aiming, it’s how you set up.",
      basis: "Teaching material for air rifle, applied to the pistol grip as well.",
    },
    hold: {
      title: "Hold without a shot",
      goal: "Trains a steady hold.",
      steps: [
        "Aim at the target without shooting.",
        "Hold for 30 seconds, then rest for 30 seconds.",
        "Repeat 3 times. Stop if something hurts.",
        "Two or three times a week is enough.",
      ],
      example: "Watch how small you can make the wobble. It never disappears completely, not even for me.",
      basis: "Teaching material of the Austrian Shooting Federation. In a small study with 12 biathletes, relaxation plus special shooting training helped.",
    },
    lower: {
      title: "Have the courage to lower",
      goal: "Prevents forced shots.",
      steps: [
        "Count the seconds as soon as you aim at the centre.",
        "Shot not gone after 8 seconds? Lower the gun.",
        "Breathe deeply twice and start again.",
        "Shoot 20 shots like this and note how often you lowered.",
      ],
      example: "Lowered five times and not one bad shot? Excellent police work.",
      basis: "Teaching material names about 4 to 8 seconds for the trigger pull. In one pistol study, 2 to 3 seconds of viewing were enough for the best result.",
    },
    breathing: {
      title: "Double breath",
      goal: "Your breath lifts and lowers the arm, and at the shot everything is still.",
      steps: [
        "Breathe deeply into your belly and raise the gun above the target.",
        "Breathe out normally and lower it to the top edge of the target. Wait briefly.",
        "Take one more shallow breath and let it out slowly while the gun sinks into your holding area.",
        "Hold your breath, shoot within 1 to 4 seconds and stay on target for 2 seconds. Do it 10 times without a shot, then 10 times with one.",
        "Then breathe strongly 2 to 3 times. Rifle: 3 calm breaths, each one shallower, then pause and shoot.",
      ],
      example: "If you feel short of air, the pause was already too long. Lower the gun before that.",
      basis: "Teaching material from Bavaria and Baden-Württemberg. The pause should last 10 seconds at most. In a small study with 20 air pistol shooters, 4 weeks of training the breathing muscles with a device also helped. It did not test this sequence.",
    },
    callShots: {
      title: "Call your shots",
      goal: "Trains you to feel the shot before you see the hole.",
      steps: [
        "Tap “Call shots” in the scan menu.",
        "Shoot. Don’t look at the hole.",
        "Tap where you think the shot went.",
        "After the last shot, scan the target and compare.",
      ],
      example: "You say ten, the paper says seven on the right? Then something happened that you didn’t see.",
      basis: "Teaching material from Bavaria and coaching practice from the USA. I found no study that measured the effect.",
    },
  },
  hint: {
    first: (pattern) => `First lead: ${pattern}. That can still be chance. If your next training shows it too, I’ll follow it up.`,
    confirmed: (pattern, agreeing, trainings) => `Hot lead: ${pattern}. Seen in ${agreeing} of ${trainings} trainings.`,
    open: "Possible causes",
  },
  case: {
    title: (pattern) => `Lead: ${pattern}`,
    seen: (shots, offset) => `I looked at ${shots} shots.${offset ? ` On average they are ${offset}.` : ""}`,
    exampleSeen: "This is what the picture looks like. Do you know it from your targets?",
    first: "So far it’s only one lead, not proof.",
    suspects: "The suspects",
    example: "Hoot’s tip:",
    test: "Put it to the test",
    positive: "Tell yourself what to do, for example “finger straight back”. Not “don’t go wide”: in a study with 57 pistol shooters, those who were nervous hit the forbidden side more often.",
    sights: "Has the group been in the same place for weeks? Then the sights may simply be off.",
    limits: "I only see the holes, not your hand. Often several things come together. Your coach sees more than I do.",
    standing: "The rifle leads come from teaching material for standing. Lying down, some of it is different.",
    sources: "Sources",
    examplePicture: "Example",
  },
  notebook: {
    title: "Hoot’s notebook",
    intro: "Tap on the picture that looks like your target, or pick an exercise.",
    patterns: "Leads", exercises: "Exercises", open: "Hoot’s notebook",
  },
  focus: {
    title: "Focus", none: "Choose a focus", label: (name) => `Focus: ${name}`,
    choose: "What are you working on in this training?",
    hint: "Pick one thing only. Later I’ll compare your trainings before and with this focus.",
    set: "Make this my focus", remove: "Remove focus",
    helped: (name) => `Did “${name}” help?`,
    compared: (before, after) => `${before} trainings before, ${after} with this focus.`,
    collecting: (before, after) =>
      `I’m still collecting evidence. I need 2 trainings before and 2 with this focus, each side with 30 hits. So far: ${before} before, ${after} with it.`,
    before: "Before", with: "With", result: "Verdict", score: "Rings per shot", offset: "Off centre (mm)", spread: "Spread (mm)",
    verdicts: { better: "better", worse: "worse", unclear: "may be chance" },
    caution: "Other things can play a part too, such as more practice or a new gun.",
  },
  calls: {
    button: "Call shots", continue: (n) => `Call shots (${n} so far)`,
    title: "Where did the shot go?",
    how: "After each shot, tap where you expect it. Look at the hole only at the end.",
    undo: "Undo last one", clear: "Delete all", done: (n) => (n === 0 ? "Close" : `Keep ${n} called`),
    belongs: (n) => `Your ${n} called shots belong to this target`,
    mismatch: (called, found) => `${called} called, but ${found} ${found === 1 ? "hole" : "holes"} marked. I can only compare if both numbers are the same.`,
    report: "Called and hit", called: "Called", hit: "Hit",
    picture: "Target with called shots as rings and hits as dots",
    verdicts: {
      tooFew: () => "Good start. From 10 called shots on, I’ll draw a conclusion.",
      surprise: (distance, direction) =>
        `Your shots land ${distance} mm further ${direction} than you feel. So something happens that you don’t see: check the sights first, then trigger and follow-through.`,
      expected: () => "You feel correctly where your shots go. You see the error coming, so work on aiming and holding. Lower the gun if the picture isn’t right.",
      fine: () => "Your feeling and your holes agree. Sharp senses!",
    },
  },
  settings: {
    title: "Hoot as coach", show: "Tips and exercises", on: "On", off: "Off",
    hand: "I shoot with my", right: "right hand", left: "left hand",
    onHint: "Leads, exercises and called shots. If you switch it off, your data stays.",
  },
  back: "Back",
  steps: "How to do it", goal: "What for?", basis: "What I base this on",
  safety: "When practising without a shot: only at the range, gun unloaded and checked, barrel always towards the target.",
};
