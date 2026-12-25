// PONT Brain Powers - Task & Ability Configuration
// All wording in plain language for non-academic audiences.

window.PONT_CONFIG = {
  version: "0.1.0",
  autoHomeSeconds: 90,
  autoHomeWarningSeconds: 75,

  groups: {
    control_td: {
      label: "Typically developing",
      shortLabel: "Typical development",
      color: "#64b5f6",
      description: "Children from the general community attending regular school programs."
    },
    clinical: {
      label: "Clinical group",
      shortLabel: "Clinical group",
      color: "#ffb74d",
      description: "Children referred for clinical assessment with a mix of strengths and challenges, not one single diagnosis."
    },
    compare: {
      label: "Compare groups",
      shortLabel: "Compare",
      color: "#b39ddb"
    }
  },

  dataKeyMap: {
    stroop: 'spatialStroop',
    sst: 'sst_stim',
    gemcpt: 'gemCpt',
    swm: 'spatialWorkingMemory'
  },

  tasks: {
    flanker: {
      key: "flanker",
      abilityTitle: "Focusing & ignoring distractions",
      gameName: "Flanker Game",
      icon: "🎯",
      accentColor: "#4dd0e1",
      steps: [
        "You see five arrows in a row on the screen.",
        "Press LEFT if the middle arrow points LEFT, or RIGHT if it points RIGHT.",
        "The arrows next to the middle one try to trick you — sometimes they point the other way!"
      ],
      plainConditions: {
        congruent: "All arrows point the same way",
        incongruent: "Side arrows point the opposite way"
      },
      contrast: "incongruent − congruent",
      contrastA: "incongruent",
      contrastB: "congruent",
      plainContrast: "Opposite direction − Same direction",
      timelinePhases: [
        {label: "Seeing the arrows", ms: "0–150 ms", color: "#4dd0e1"},
        {label: "Spotting the conflict", ms: "150–350 ms", color: "#ffb74d"},
        {label: "Deciding the answer", ms: "350–600 ms", color: "#80cbc4"},
        {label: "Pressing the button", ms: "600–800 ms", color: "#b39ddb"}
      ],
      screens: ["assets/screens/flanker/"],
      takeawayTD: "When the arrows conflict with each other, children's brains show a stronger 'conflict detection' signal around 300–500 milliseconds after the arrows appear.",
      takeawayClinical: "The clinical group also shows conflict detection signals. At our sample size, we haven't confirmed a group difference in this signal — both groups' brains respond to conflict in a similar way. That's still being studied."
    },
    stroop: {
      key: "stroop",
      abilityTitle: "Thinking flexibly",
      gameName: "Spatial Stroop Game",
      icon: "🔄",
      accentColor: "#80cbc4",
      steps: [
        "An arrow appears somewhere on the screen, pointing left or right.",
        "You need to press LEFT or RIGHT to match where the arrow POINTS, not where it IS.",
        "Sometimes the arrow appears on the wrong side — that's the tricky part!"
      ],
      plainConditions: {
        congruent: "Arrow points where you expect",
        incongruent: "Arrow points opposite to where it appears"
      },
      contrast: "incongruent − congruent",
      contrastA: "incongruent",
      contrastB: "congruent",
      plainContrast: "Tricky position − Expected position",
      timelinePhases: [
        {label: "Seeing the arrow", ms: "0–150 ms", color: "#4dd0e1"},
        {label: "Noticing the trick", ms: "150–350 ms", color: "#ffb74d"},
        {label: "Thinking it through", ms: "350–550 ms", color: "#80cbc4"},
        {label: "Answering", ms: "550–800 ms", color: "#b39ddb"}
      ],
      screens: ["assets/screens/stroop/"],
      takeawayTD: "When an arrow appears in an unexpected position, the brain has to work harder to figure out the right answer. This 'flexibility cost' shows up in the brain wave pattern.",
      takeawayClinical: "Children in the clinical group also show flexibility-related brain responses. We are still studying whether there are any subtle differences between the two groups — at our sample size, the group difference isn't confirmed."
    },
    sst: {
      key: "sst",
      abilityTitle: "Stopping an impulse",
      gameName: "Stop-Signal Game",
      icon: "🛑",
      accentColor: "#ff8a65",
      steps: [
        "An arrow appears on the screen — press LEFT or RIGHT to match it.",
        "Sometimes a special STOP signal appears right after the arrow.",
        "When you see the stop signal, you must hold back and NOT press anything!"
      ],
      plainConditions: {
        stop_success: "Stopped in time",
        stop_failed: "Couldn't stop in time"
      },
      contrast: "stop_failed − stop_success",
      contrastA: "stop_failed",
      contrastB: "stop_success",
      plainContrast: "Could not stop − Stopped successfully",
      timelinePhases: [
        {label: "Seeing the arrow", ms: "0–150 ms", color: "#4dd0e1"},
        {label: "Stop signal appears", ms: "150–300 ms", color: "#ff8a65"},
        {label: "Brain hits the brakes", ms: "300–500 ms", color: "#ffb74d"},
        {label: "Response happens", ms: "500–800 ms", color: "#b39ddb"}
      ],
      screens: ["assets/screens/sst/"],
      takeawayTD: "When children try to stop but can't quite hold back, the brain shows a different 'braking' signal compared to when they stop successfully. The stop-signal is the key moment.",
      takeawayClinical: "We are examining whether the brain's 'braking signal' differs between the two groups when children fail to stop in time. At our sample size, this difference isn't confirmed — it's still being studied."
    },
    gemcpt: {
      key: "gemcpt",
      abilityTitle: "Keeping attention steady",
      gameName: "Go / No-Go Game",
      icon: "⏱️",
      accentColor: "#b39ddb",
      steps: [
        "Pictures appear on the screen one after another.",
        "Most of the time you press a button for each picture ('Go').",
        "Sometimes a special picture appears ('No-Go') — you must NOT press!"
      ],
      plainConditions: {
        go: "Press the button",
        nogo: "Do NOT press (hold back)"
      },
      contrast: "nogo − go",
      contrastA: "nogo",
      contrastB: "go",
      plainContrast: "Hold back − Press",
      timelinePhases: [
        {label: "Seeing the picture", ms: "0–150 ms", color: "#4dd0e1"},
        {label: "Is it Go or No-Go?", ms: "150–300 ms", color: "#ffb74d"},
        {label: "Brain holds back", ms: "300–550 ms", color: "#b39ddb"},
        {label: "Response happens", ms: "550–800 ms", color: "#80cbc4"}
      ],
      screens: ["assets/screens/gemcpt/"],
      takeawayTD: "When children see a 'No-Go' picture and hold back instead of pressing, their brains show a distinct 'inhibition' response around 300–500 milliseconds after the picture.",
      takeawayClinical: "We are comparing how the brain responds to No-Go signals between the two groups to understand impulse control differences. At our sample size, the group difference isn't confirmed — it's still being studied."
    },
    swm: {
      key: "swm",
      abilityTitle: "Remembering in mind",
      gameName: "Working Memory Game",
      icon: "🧠",
      accentColor: "#64b5f6",
      steps: [
        "Doors open on the screen one by one — behind one is a hidden star!",
        "Your job is to remember where you found the star last time.",
        "Each round gets trickier as you search for the star again and again."
      ],
      plainConditions: {
        star_found: "Found the star",
        empty_open: "Empty door"
      },
      contrast: "star_found − empty_open",
      contrastA: "star_found",
      contrastB: "empty_open",
      plainContrast: "Found star − Empty door",
      timelinePhases: [
        {label: "Door opens", ms: "0–150 ms", color: "#4dd0e1"},
        {label: "Is the star here?", ms: "150–350 ms", color: "#ffb74d"},
        {label: "Brain remembers!", ms: "350–600 ms", color: "#64b5f6"},
        {label: "Keep searching", ms: "600–800 ms", color: "#b39ddb"}
      ],
      screens: ["assets/screens/swm/"],
      takeawayTD: "When children find a hidden star, their brains show a large positive 'remembering' wave around 400–800 milliseconds — much stronger than when they open an empty door!",
      takeawayClinical: "The clinical group also shows this remembering wave. At our sample size, we haven't confirmed a group difference in this signal — both groups' brains remember the star in a similar way. That's still being studied."
    }
  },

  phasePresets: [
    {label: "Seeing (0–150 ms)", startMs: 0, endMs: 150},
    {label: "Conflict (150–350 ms)", startMs: 150, endMs: 350},
    {label: "Decision (350–600 ms)", startMs: 350, endMs: 600},
    {label: "Response (600–800 ms)", startMs: 600, endMs: 800}
  ],

  roiPlainNames: {
    "Salience.ACC": "Frontal control area",
    "Salience.RPFC_R": "Right frontal pole",
    "Salience.RPFC_L": "Left frontal pole",
    "Salience.aInsula_R": "Right insula",
    "Salience.aInsula_L": "Left insula",
    "Salience.pInsula_R": "Right posterior insula",
    "Salience.pInsula_L": "Left posterior insula",
    "FrontoParietal.LPFC_L": "Left decision area",
    "FrontoParietal.LPFC_R": "Right decision area",
    "FrontoParietal.PPC_L": "Left parietal area",
    "FrontoParietal.PPC_R": "Right parietal area",
    "DorsalAttention.FEF_L": "Left eye-movement area",
    "DorsalAttention.FEF_R": "Right eye-movement area",
    "DorsalAttention.IPS_L": "Left attention area",
    "DorsalAttention.IPS_R": "Right attention area",
    "Visual.Occipital": "Visual area",
    "Visual.Medial": "Inner visual area",
    "SensoriMotor.Superior": "Movement area",
    "DefaultMode.MPFC": "Self-reflection area",
    "DefaultMode.LP_L": "Left default mode",
    "DefaultMode.LP_R": "Right default mode",
    "DefaultMode.PCC": "Posterior default mode"
  },

  // Default takeaway if no data available
  defaultTakeaway: "Touch the brain to explore it, or play the brain response to see how electrical activity changes over time."
};
