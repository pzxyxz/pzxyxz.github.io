/* =========================================================================
   SITE DATA — edit this file to update the portfolio. No build step needed.
   ========================================================================= */

/* Where images load from.
   Right now images are served from your existing Framer CDN.
   To self-host them: run `python3 scripts/download_images.py` from the repo
   root, then change IMG_BASE to "assets/img/". */
window.IMG_BASE = "https://framerusercontent.com/images/";

/* The projects shown big on the home page, in this order (use each project's slug). */
window.FEATURED = ["voxvest", "manta-ray", "abb-elsp", "abb-nema"];

window.SITE = {
  name: "Preisha Mishra",
  // book recs from visitors are saved in a Google Sheet through this Apps Script web app
  recsUrl: "https://script.google.com/macros/s/AKfycbzR70KPXP1vGRaQ83g2dn6TaaVIbQUrUIGz37fK6Yjb5mWAYaeNAdipHsFw78iUALasvw/exec",
  // section names on the projects page and project pages
  labels: { eng: "engineering", design: "product design", figures: "figures", date: "date", title: "title", subject: "subject", reading: "currently reading", sources: "sources" },
  tagline: "Building things that move us forward :)",
  role: "Mechanical Engineer · Rutgers University",
  headshot: "kz869j81BmHrBGPgJPBhJcfjQ.jpg",
  banner: "2I0VLRBNxhzFJ1Lv9bryQMjFXE.jpeg",
  links: {
    linkedin: "https://www.linkedin.com/in/preisha-mishra/",
    devpost: "https://devpost.com/software/voxvest",
    email: "" // optional: add an email address to show a mail button
  },
  intro:
    "I'm a mechanical engineering student at Rutgers who likes the whole arc of a problem — from the free-body diagram to the UL test lab. I've designed mechanisms that shipped at ABB, built and characterized cold-plasma devices for published research, and hacked together assistive wearables in 24 hours.",
  affiliations: [
    "ABB Electrification",
    "Princeton Plasma Physics Laboratory",
    "Rutgers Mechanical & Aerospace Eng.",
    "Mazzeo Tech Group",
    "M-TED Lab",
    "IWOPA-5",
    "Society of Women Engineers",
    "Rutgers Blueprint",
    "Rutgers Calisthenics Club"
  ],
  stats: [
    { n: 20000, suffix: "", label: "UL-98 endurance cycles passed, near-zero wear", unit: "cycles" },
    { n: 20, suffix: "×", label: "increase in localized ozone output from a plasma jet I prototyped", unit: "O₃" },
    { n: 30, suffix: "+", label: "SDBD plasma devices fabricated across 9 material combinations", unit: "devices" },
    { n: 9.9, suffix: "", label: "bearing-stress safety factor on an 8 mm knee-brace hinge pin", unit: "SF", decimals: 1 },
    { n: 10, suffix: "+", label: "UL-98 certification tests executed, incl. temp rise at 640 A", unit: "tests" },
    { n: 3, suffix: "", label: "competition awards: Best Social Good, 2nd Place, 3rd Place", unit: "awards" }
  ],
  featured: [
    { kind: "Award", title: "VoxVest", sub: "RIEEE × RU HART Build-a-thon — Best Social Good", href: "https://devpost.com/software/voxvest" },
    { kind: "Award", title: "Where's Waldo?", sub: "CreateRU Design-a-thon — Second Place", href: "https://devpost.com/software/where-s-waldo-04k1v2" },
    { kind: "Publication", title: "Antibacterial efficacy of combined atmospheric cold plasma and hydrogen peroxide treatment on a wound surrogate", sub: "Biochemistry and Biophysics Reports · Oct 2025", href: "https://www.sciencedirect.com/science/article/pii/S2405580825003838" },
    { kind: "Talk", title: "PPPL Graduate Summer School of Microelectronics", sub: "Flash Talk — Princeton Plasma Physics Laboratory", href: "https://drive.google.com/file/d/1N7bkVFWSc3u7Q5PRSx1ruJ6B2C8jUXfc/view" }
  ],
  skills: [
    { group: "CAD", items: ["SolidWorks", "PTC Creo (Pro/ENGINEER)", "Onshape", "Fusion 360", "GD&T", "Tolerance Stack-Up", "2D Engineering Drawings"] },
    { group: "Materials & DFM", items: ["Injection Molding", "Plastic & Metal Part Design", "DFM/DFA", "DFMEA", "Fixture & Tooling Design"] },
    { group: "Testing & Analysis", items: ["ANSYS (Structural & Thermal FEA)", "DOE", "Root-Cause Analysis", "Product Validation", "UL-489 / UL-98 Testing"] },
    { group: "Prototyping & Code", items: ["FDM/SLA 3D Printing", "Vertical Mill", "Lathe", "CNC", "Arduino", "Raspberry Pi", "Python", "C++", "Java", "SwiftUI", "Figma", "MATLAB/Simulink"] }
  ],
  art: [
    "sONIlGJ187gysemwQGty18a0Y.png",
    "mTvkjUu0s2HlyVQci8SKe6UiEk0.png",
    "SHQwtzlKpl8NpVz9M1MlnkoaABU.png",
    "uD6VxVnx0W1D3vlLoxHDG2UeP0Q.png",
    "CnEyQAWpkCJenzVGsAen7Dnx6k.jpg",
    "dzEJMDDbx8hyRR4HkQjiBS8bU4A.jpg",
    "PmPzQmoxDa8vFF669DkXhkLCNg8.jpg"
  ],
  /* Describe each artwork in one sentence, in the same order as above.
     Screen readers read these aloud to blind visitors. */
  artAlt: [
    "", "", "", "", "", "", ""
  ]
};

/* -------------------------------------------------------------------------
   PROJECTS
   group: "eng" (Engineering) or "design" (Product Design)
   sections: [{ h, p?, items?: [[label, text]] | [text], note? }]
   ------------------------------------------------------------------------- */
window.PROJECTS = [
  {
    slug: "abb-nema",
    group: "eng",
    title: "ABB: Finger-Safe Barrier",
    subtitle: "NEMA Circuit Breakers",
    tag: "Hardware",
    thumb: "assets/img/abb/tmax-breakers.png",
    object: true,  // product cut-out: shown whole on a plain tile
    meta: { Industry: "Electrification", Role: "R&D Product Development Engineering Intern", Location: "Bloomfield, CT", When: "Summer 2026" },
    metric: ["UL-67", "compliant accessory shipped"],
    lede:
      "My summer 2026 internship on ABB's NEMA Circuit Breakers team in Bloomfield, CT (the summer after my ELSP internship). I took a finger-safe barrier from a plain hole in a 3D print to an injection-molded accessory kit, built breakers for pre-UL and UL testing, made a steel force tool for trip testing, and started an automated voltage sensor for contact depression tests.",
    sections: [
      {
        h: "Finger-Safe Barrier: The Problem",
        p: "Sometimes a breaker gets reverse fed inside a lighting panel, so power comes in on the load side. When the breaker is off, the panel's busbars go dead and are safe to work on, but the lugs on the load side are still live. UL-67 (US) and CSA (Canada) need a barrier there so nobody can touch a live part. My job was to design that barrier as an optional accessory for 2-pole and 3-pole breakers that works with every cable size and fits the breaker geometry that already exists.",
        items: [["My Role", "I owned the barrier from the first concept through production release."]]
      },
      {
        h: "Six Rounds of Prototypes",
        items: [
          ["Round 1: just a hole", "Can one hole fit every wire size? No. It failed the worst case (16 AWG), cracked and deformed a lot, and was hard to assemble."],
          ["Round 2: plastic knockout", "A knockout you pop out for bigger wires. It worked, but knocking it out was really hard and some hole dimensions needed to change."],
          ["Round 3: extruded knockout with coring", "Tested with the US and Canada finger probes. ANSYS showed 4.2 mm of total deformation, and the weak spot was where the wall thickness wasn't uniform."],
          ["Round 4: uniform wall thickness", "Adding an extrusion and evening out the walls dropped the simulated deformation to 1.36 mm under a 5 N whipping-cable load. It passed every probe case, but it was still hard to knock out, the part bowed when assembled, and I hadn't checked it with a multimeter yet."],
          ["Round 5: new cable range", "Partway through, the requirement changed from 16 AWG to 2/0 AWG down to 3 AWG to 2/0 AWG. I added spacing and three supports so the knockout came out easier. Then I tested every case with a multimeter and found out we didn't need a knockout at all."],
          ["Round 6: final", "One hole that takes 3 AWG (5.83 mm) up to 2/0 AWG (9.27 mm). It passed the US and Canada probe tests at both ends of the range and fit 2-pole and 3-pole breakers with steel and aluminum lugs."]
        ]
      },
      {
        h: "Final Design",
        items: [
          ["Material", "Durethan BKV25F30, a 25% glass-fiber reinforced, flame-retardant, heat-stabilized polyamide 6. It's rigid, stays tough at moderate temperatures and has good surface hardness for wear."],
          ["Tooling", "Injection molded."],
          ["Cable range", "3 AWG (5.83 mm) to 2/0 AWG (9.27 mm), with a 20 mm strip length."],
          ["Process", "Concepts in Creo, ANSYS static FEA before physical testing, prototypes tested against the finger probes and worst-case cables, then DFA and DFMEA before release. I worked with the engineers on the molded geometry, material and tooling."]
        ],
        note: "Outcome: the final injection-molded design met CSA/UL-67 and a quote was put in to add it as an accessory kit for 2-pole and 3-pole breakers. A lot of the progress came from testing things physically instead of trying to work everything out analytically, which was way faster."
      },
      {
        h: "Pre-UL and UL Testing",
        p: "I assembled 20+ 1-pole and 3-pole breakers for pre-UL and UL testing and wrote a 10-page assembly guide for them, which the Arecibo plant and new hires now use. I also helped with root cause analysis when test results came back out of spec.",
        items: [
          ["800 A lighting panel simulation", "We compared an STEY breaker with the Tmax XB. The Tmax XB was more current limiting, and with its open vent (an exhaust port for arc chamber outgassing) it had a thinner plume and less debris."],
          ["High-capacity tests", "Tested a new top cover with coring to avoid sink marks in the plastic."],
          ["Calibration screw test", "On a 15 A 1-pole breaker."]
        ]
      },
      {
        h: "Trip Force and Contact Depression Tests",
        p: "These tests check that a breaker trips safely on an overcurrent or short circuit and that it was made in spec. For trip force, the breaker is on, a tool pushes the trip paddle, and you measure the max force and displacement until it trips. For contact depression, you touch the cradle with a tool, trip it by hand, and measure force against displacement until a multimeter shows the contacts open.",
        items: [
          ["The problem", "We were using an Allen wrench as the tool and it kept hitting the mid-cover, which threw off the force readings. Without the top cover screwed down, the handle also had trouble latching and cycling."],
          ["Force tool", "I designed a custom steel force tool, checked it with an ANSYS elastic strain analysis, and made its drawing."],
          ["Fixture", "First I reused a fixture to clamp the 1-pole and stand in for the top cover, but the results came out way too low, so we went back to screwing the real cover down."],
          ["Results", "With the cover screwed down and the new tool, 1-pole trip results got closer to the expected 1.94 to 2.37 mm: 1.615 to 1.91 mm of displacement at 1.05 to 1.37 N (lower force makes sense because the 1-pole mechanism spring is less stiff). Most 3-pole results were in spec. For contact depression at the cradle, 3-pole measured 2.10 to 2.75 mm against an expected 2.25 to 2.75 mm, while 1-pole came in at 1.19 to 1.61 mm."]
        ],
        note: "Outcome: the new method made the measurements more accurate and repeatable and got adopted into the test process."
      },
      {
        h: "Contact Depression Voltage Sensor",
        p: "Checking continuity with multimeters is tedious to set up, especially on 3-pole breakers, and leaves a lot of room for error. I proposed automating it with a voltage sensor, so the test outputs voltage vs. time data you can export and use to find the exact depression for each pole.",
        items: [
          "Proposed a Raspberry Pi 5 based setup.",
          "Read and integrated a custom voltage sensor PCB (I²C communication and ADC measurements). This was my first time reading a PCB circuit and using Raspberry Pi GPIO.",
          "Worked out the logic for capturing and exporting voltage vs. time data for 1-pole and 3-pole cases."
        ],
        note: "Outcome: a proposed architecture for automated contact depression testing that cuts setup and makes measurements more repeatable."
      },
      {
        h: "GD&T Drawings",
        p: "I made GD&T drawings in Creo for legacy parts and cleaned up old models. That's where I learned surface tolerances and finishes, datums, screw specs, ordinate dimensions, position control frames for holes and material specs."
      },
      {
        h: "Looking Back",
        items: [
          ["Hardest part", "Debugging ANSYS when it kept crashing, and reading a PCB circuit and using Raspberry Pi GPIO for the first time."],
          ["What I appreciated most", "Everyone was willing to share what they knew, so I learned a lot of technical stuff across really different areas."]
        ],
        figs: [["assets/img/abb-nema/team-dinner.jpg", "Dinner with the team"]]
      }
    ],
    gallery: []
  },
  {
    slug: "li-ion-soh",
    group: "eng",
    title: "Li-Ion Battery SOH",
    subtitle: "JJ Slade Thesis · PI: Dr. Amin Reihani",
    tag: "Heat Transfer",
    thumb: "Rqmp5mvdy06X5WdlLDhAhRTwLAA.jpg",
    meta: { Program: "JJ Slade Thesis", PI: "Dr. Amin Reihani", Domain: "Heat Transfer" },
    lede: "Probing Anisotropic Thermal Transport in Batteries via Rapid Optical Sensing — J.J. Slade Scholar thesis in the TEAMS Lab with Prof. Amin Reihani. The idea: map how heat moves through a lithium-ion cell, and use that thermal signature to estimate its state of health. Thesis and poster in progress.",
    link: ["The lab's paper", "https://mae.rutgers.edu/news/mae-professors-paper-introduces-real-time-thermal-transport-sensor-track-battery-degradation"],
    sections: [
      { h: "Where it starts", p: "My thesis is the next step after a recent paper from Prof. Reihani's lab in Advanced Functional Materials. That paper introduced a thin, flexible sensor that sits on the outside of a battery and measures how heat moves through it in different directions, in real time, without pulling the cell out of its pack." },
      { h: "Why heat says something about health", items: [
        "As a cell ages, lithium plates onto the anode. Lithium conducts heat well, so heat moves more easily along the layers (in-plane).",
        "At the same time, a thicker SEI layer and cracked cathode particles block heat going through the layers (through-plane).",
        "So the ratio of in-plane to through-plane conductivity climbs as the battery's state of health drops, which gives a clear thermal signature of degradation."
      ] },
      { h: "Why it matters", p: "Voltage-based methods get unreliable when cells are wired in parallel, like in an EV pack, and impedance testing needs the cell isolated. A thermal reading can check each cell where it sits, which matters for EVs, electric aviation, grid storage, and reusing old EV batteries." },
      {
        h: "My Role",
        items: [
          ["Setup", "We iterated on the test setup until the methodology was finalized. I machined the aluminum housing (drilling the holes for the electronics) and helped set up the methodology."],
          ["Post-processing", "Converted the raw camera data into videos and individual frames so it could be analyzed."]
        ],
        note: "This project is under an NDA, so I can't share the setup, data or results here yet."
      }
    ],
    gallery: []
  },
  {
    slug: "manta-ray",
    group: "eng",
    title: "MantaRay",
    subtitle: "TechStart 2026 · 3rd Place",
    tag: "Robotics",
    thumb: "assets/img/mantaray-render.jpg",
    cover: "manta",  // animated cover drawn by manta.js
    meta: { Role: "Idea, technical concept, fin mechanism design & CAD", Event: "TechStart 2026", Result: "3rd Place", Stage: "Early-stage startup" },
    metric: ["62° / 52°", "front and rear fin swing from one motor"],
    lede: "MantaRay is a low-mass robot that swims like a manta ray under docks and hulls, picks up sunken plastic only when its camera sees debris and no animal, and returns to a floating station that empties its basket and recharges it. We pitched it as a $750 to $1,500/month cleanup service at about half the per-ton cost of paid divers, aimed at marinas and under-resourced harbors internationally. It placed 3rd at TechStart 2026, and I'm now working on turning it into a real startup. We're at the idea stage with a CAD design of the fin mechanism, and applying to Tie-U next.",
    sections: [
      {
        h: "TechStart",
        p: "Most of my original team left before TechStart, so while other teams had 6 or 7 people, we were down to two and had to pivot. I came up with the idea, the whole technical concept and the pitch. Our freshman teammate researched competitors, and another teammate presented the finance numbers on pitch day. We made it through two rounds of judging and placed 3rd.",
        figs: [
          ["assets/img/manta/techstart-3rd-place.jpg", "After placing 3rd at TechStart 2026"],
          ["assets/img/manta/techstart-pitch.jpg", "Pitching MantaRay"],
          ["assets/img/manta/techstart-pitch-2.jpg", "Going through the competitor comparison"]
        ]
      },
      {
        h: "The Problem",
        p: "A lot of waterways deal with plastic pollution that keeps coming back, especially debris that sinks and is hard to reach. They need a way to keep it clean that's cheaper, more consistent and less labor-intensive. Our answer is an autonomous manta-ray robot that swims in, collects the plastic, and docks to unload."
      },
      {
        h: "Why a Manta Ray",
        items: [
          ["Efficient", "Mantas reach about 89% propulsive efficiency, so the robot gets more run time per charge."],
          ["Flaps and waves at once", "The fins flap up and down while a wave travels toward the tips, which gives strong thrust from slow motion."],
          ["Agile", "Large, flexible fins let it turn tightly for its size."],
          ["Stable when gliding", "Wide wings keep it steady and let it coast to save energy."],
          ["Safe", "No propeller to tangle in lines, hurt wildlife or stir up sediment."],
          ["Proven", "Manta-inspired underwater vehicles are already being built for seafloor mapping and inspection."]
        ]
      },
      {
        h: "The Fin Mechanism",
        p: "The goal was to copy how a real manta moves its fins with an oscillating mechanism: turn a motor's rotation into the fin motion for each stroke, and keep the transmission angles away from dead-center lockup under the water load from swimming. The fin also needs a wave that travels front to back, so the rear of the fin has to lag the front. I took this into my Design of Mechanisms class as a 5-person team project, building on my TechStart idea. I did the first design, CADed all the parts and made the motion study.",
        items: [
          ["Option 1: Watt 6-bar", "Two similar Watt linkages stacked on the motor shaft with a phase difference, from two motors or an offset in the back linkage. It works, but it's 1 to 2 motors, 6 links per side and 2 coupled loops."],
          ["Option 2: 3D Bennett linkage", "Gets 3D flapping out of a single input, which is cool, but it needs ball and sliding joints, 3D spatial kinematics, and it's really sensitive to build error."],
          ["Option 3: quick-return crank-rocker", "Two Grashof crank-rocker four-bars on parallel planes, sharing one ground and one crankshaft. A second crank pin set at an angle behind the front one makes the rear lag, and reversing the motor makes the rear lead."],
          ["Why we went with the crank-rocker", "Same phase lag with way less: 1 motor, 4 links and 4 pin joints, so it's easy to design and build. The crank offset sends the wave down the fin, two planar linkages give 3D motion, one crankshaft drives both front and rear, and 2:1 gearing doubles the motor torque at the crank."]
        ]
      },
      {
        h: "Design Calculations",
        p: "A teammate did the calculations to check my design against the requirements.",
        items: [
          ["Requirements", "Rocker swing of 50 to 70°, quick-return ratio of 1.05 to 1.15, minimum transmission angle of 40°, Grashof condition met, and a 35° lag between the front and rear cranks."],
          ["Grashof check", "Front: 47.5 < 54.0. Rear: 46.1 < 53.3. Both pass, so the crank can spin all the way around."],
          ["Rocker swing", "Front 62°, rear 52.1°, both inside the 50 to 70° range."],
          ["Transmission angle", "Front stays between 46.1° and 106.3°, rear between 50.9° and 101.6°, so neither drops below 40°."],
          ["Velocity and acceleration", "Peak rocker speed ratio (ω4/ω2) of 0.580 front and 0.477 rear, and rocker acceleration ratios of 0.837 front and 0.638 rear."],
          ["Method", "Vector loops for position at every input angle, toggle positions, the quick-return construction angle from the law of cosines, then velocity, acceleration, force and shear stress in the shaft."]
        ],
        note: "Next: the servo driving torque, which depends on the fin load and is still in progress."
      },
      {
        h: "What's Next",
        items: [
          ["Filter and collection bay", "Water passes through a mesh and out rear \"gill\" slits while the plastic stays in a container inside the body."],
          ["Fin material", "Fiberglass rods covered in silicone as the fin's bones."],
          ["Charging station", "A dock powered by waves and solar panels where the robot recharges."],
          ["Sealed battery pod", "A removable waterproof pod with O-ring seals and a leak sensor."],
          ["Scoop mouth", "A wide front opening with two head fins that funnel debris in, like a real manta."]
        ]
      },
      {
        h: "References",
        items: [
          "Chu, Y., Wang, X., Hao, T., Fu, Y., Duan, Y., & Yu, T. (2025). Design and performance study of a six-bar mechanism underwater robot based on cownose ray bionics. Journal of Marine Science and Engineering, 13(6), 1156.",
          "Fish, F. E., Schreiber, C. M., Moored, K. W., Liu, G., Dong, H., & Bart-Smith, H. (2016). Hydrodynamic performance of aquatic flapping: Efficiency of underwater flight in the manta. Aerospace, 3(3), 20.",
          "Huczala, D., Jung, S.-P., & Park, F. C. (2026). Bird-inspired spatial flapping wing mechanism via coupled linkages with single actuator. 2026 23rd International Conference on Ubiquitous Robots (UR), 102–106.",
          "Ye, L., Liu, H., Ding, Q., Hu, Z., Li, W., Cui, W., & Fan, D. (2026). Deep-sea biomimetic manta ray robots: A comprehensive review based on operational depth spectrum, structures, energy optimization, and control systems. Biomimetics, 11(3), 216."
        ]
      }
    ],
    gallery: []
  },
  {
    slug: "fyre",
    group: "eng",
    title: "Fyre",
    subtitle: "RIEEE × RVP Startup Challenge · 1st Place",
    tag: "Mechatronics",
    thumb: "assets/img/fyre-prototype.jpg",
    coverVideo: "assets/img/fyre-cover.mp4",  // loops on the card and at the top of the page
    meta: { Role: "Idea originator · Mechanism design · Pitch deck", Build: "2.5 hours", Stack: "Thermistors · motor-driven 5-bar linkage · serial" },
    metric: ["2.5 h", "concept → working aiming prototype"],
    lede:
      "Fyre is a stove-top fire suppression system that watches the pan itself, not the smoke. A thermal sensor flags a burner as it approaches oil's smoke point, a two-motor 5-bar linkage swings a nozzle directly over the hottest spot, and the system cuts power or gas and releases a small dry-chemical burst on that one pan, then alerts you or your family. We built a working prototype in two and a half hours and pitched Fyre as a startup.",
    sections: [
      {
        h: "My Role",
        items: [
          ["Startup Idea", "Fyre was my idea: watch the pan's heat and act before a fire starts, instead of waiting for smoke."],
          ["Mechanism Design", "Helped design the 5-bar linkage: choosing materials from what we had, placing the bars, screws and motor so the nozzle could sweep its full range of motion."],
          ["Pitch Deck", "Created the investor pitch deck covering the problem, solution, prototype, business model and market size."]
        ]
      },
      {
        h: "The Problem",
        p: "Cooking is the #1 cause of home fires, and unattended equipment is the leading factor. The US saw 329,500 home structure fires in 2024 (one every 96 seconds), 2,920 deaths and $11.4B in direct property damage (NFPA). Every product on the market reacts to smoke or flame, and by then the pan is already burning. Nobody watches the pan and acts before the fire exists."
      },
      {
        h: "How It Works",
        items: [
          ["Detect", "A thermal camera watches every burner and flags a pan approaching oil's smoke point."],
          ["Target", "A two-motor 5-bar linkage swings the nozzle directly over the hottest spot."],
          ["Suppress", "The system cuts stove power or gas and releases a fine dry-chemical burst only on the burning pan."],
          ["Alert", "An instant notification goes to you or your family."]
        ]
      },
      {
        h: "The 2.5-Hour Prototype",
        items: [
          "Two thermistors monitor two burner zones.",
          "When a reading crosses the threshold, the controller computes the target zone's location.",
          "A motor drives the 5-bar linkage (the ‘Y’ in the Fyre logo) to aim the nozzle.",
          "The nozzle reaches the hotspot and the controller confirms on the serial monitor, e.g. Thermistor 2 at 163.7 °C against a 120 °C threshold → target zone 2, aim 0.0° → 78.2°, suppress."
        ],
        note: "Next — a thermal camera array in place of the thermistors, on-device AI that learns how each household cooks to cut false alarms, and a replaceable dry-chemical cartridge."
      },
      {
        h: "The Pitch",
        p: "Our edge is predicting rather than reacting: acting at the smoke point instead of the smoke alarm, and aiming at one pan instead of coating the whole kitchen. We proposed a direct-to-consumer model (a $299 home device, a $4.99/month monitoring app and $39 replacement cartridges), first sold to adult children protecting aging parents, with a roadmap from a 50-home beta through UL certification to retail, senior living and insurer partnerships. Our vision: a Fyre above every stove in America."
      }
    ],
    gallery: [
      ["assets/img/fyre-prototype.jpg", "The prototype: thermistors, breadboard and microcontroller driving a 5-bar linkage over two burner zones"],
      ["assets/img/fyre-demo.mp4", "The 5-bar linkage swinging the nozzle to aim"],
      ["assets/img/fyre-wiring.jpg", "Wiring the motor leads into the build"],
      ["assets/img/fyre-team.jpg", "Building Fyre with the team"]
    ]
  },
  {
    slug: "abb-elsp",
    group: "eng",
    title: "ABB: Aux Switch Cam",
    subtitle: "ELSP High Ampacity Safety Switches",
    tag: "Hardware",
    thumb: "assets/img/abb/high-ampacity-safety-switch.png",
    object: true,  // product cut-out: shown whole on a plain tile
    meta: { Industry: "Electrification", Role: "R&D Design Intern", When: "Summer 2025" },
    metric: ["20,000", "UL-98 cycles, ~zero wear"],
    lede:
      "Challenge: a mechanically reliable switching mechanism was needed within a constrained electromechanical assembly, requiring precise actuation, durability, and compatibility with existing systems.",
    sections: [
      {
        h: "Auxiliary Switch Kit",
        items: [
          ["Kinematic Design", "Owned the end-to-end mechanical architecture of a new cam-follower mechanism. Translated required dwell and displacement into manufacturable Creo geometry."],
          ["Prototyping", "I made a lot of cam versions, 3D printing PLA test cams to try each one on the real lever."],
          ["Tolerance Stack-Up", "This had to be a robust design, so the stack-up was there to prove the cam would hit the metal lever every single time. It also showed me I could shrink the current dimensions, so it ended up being how I optimized the cam-follower design."],
          ["FEA", "ANSYS static structural FEA to make sure the mounting bracket held up when loaded with thick cables."],
          ["The Result", "The mechanism passed UL-98 endurance testing for 20,000 operating cycles with virtually zero wear. Delivered production-ready CAD with reduced bracket thickness and a smaller (less material) cam."],
          ["Materials", "Cold-rolled low-carbon steel (E = 200–205 GPa) for the bracket, polycarbonate (E = 2.0–2.5 GPa) for the final cam, 3D-printed PLA for test cams."]
        ],
        note: "Now a fully launched product."
      },
      {
        h: "Pivot Pin Redesign",
        p: "The existing 1215 carbon steel pivot pin wore down easily due to metal-on-metal contact (galling), and the rivet force periodically restricted rotational motion, causing the handle to stick. I determined running-fit dimensions for a cap that could go over the pin, generated two design concepts addressing hoop stress and shoulder geometry, and recommended a stainless steel cap solution with a larger slot to eliminate binding. Validated through ANSYS elastic strain analysis — the non-uniform stress distribution indicates a thick-walled cap. The cap didn't end up getting used, but it was still good simulation practice."
      },
      {
        h: "UL-98 Validation Testing",
        p: "I executed and supported 10+ UL-98 certification tests: rotor break, gasket compression, temperature rise at 640 A, hose down, handle force, pole resistance, and overload. For short-circuit testing at KEMA, I helped set up the RELT with the high-amp safety switches and built and wired samples for the 1200 A switch production launch."
      },
      {
        h: "Looking Back",
        p: "The hardest part was the end-to-end design process itself. I was new to designing and testing, so I went in with a lot of questions. This internship made me really detail oriented and taught me to notice every single thing, and I left with a lot of hands-on experience and knowledge that I've carried into a lot of projects since."
      }
    ],
    gallery: [
      ["CglOge7TlvUCKrTBj3fs8ATacQ0.png", "Auxiliary switch kit on bracket"],
      ["f0gFdCwxHaFHk1HWEsL4n60VXeM.png", ""],
      ["TluDrIZBcJubKZyrxOC3aui4baA.png", "Cam prototype"],
      ["hniwRbloibKonKVUSEnFah1YBJU.png", "Polycarbonate cam"],
      ["sJsiz2YutTh5ePgA1PDQNp454HE.jpeg", "Pivot pin in launched handle mechanism"]
    ]
  },
  {
    slug: "plasma",
    group: "eng",
    title: "Plasma Research",
    subtitle: "Mazzeo Tech Group · PI: Dr. Aaron Mazzeo",
    tag: "Energy",
    thumb: "GWeu80H49FpphScqj6L1zQ934o.png",
    meta: { Role: "Undergraduate Research Assistant", Industry: "Plasma / Energy", When: "Jan 2023 to May 2024" },
    metric: ["Published", "Biochem. & Biophys. Reports"],
    lede:
      "Plasma research started my freshman year as a complete detour into something I knew nothing about and turned into one of the most interesting things I've done in college because of how wide the field actually is. Plasma is everywhere: etching semiconductors, making crops grow faster, killing bacteria on wounds.",
    sections: [
      {
        h: "Introduction",
        p: "Working within this research group opened doors to spaces of profound impact. I had the privilege of listening to some of the leading physicists in the nation, if not the world — it was amazing how niche ideas connect to uniquely solve universal problems. Hearing people use plasma in real agricultural and medical applications made the lab work feel connected to something much bigger. I spent 16 months in Dr. Mazzeo's lab working across three parallel workstreams, centered on surface dielectric barrier discharge (SDBD) devices."
      },
      {
        h: "Bacterial Inactivation Study",
        p: "We wanted to know whether combining SDBD plasma with hydrogen peroxide produced sterilization effects beyond either treatment alone — tested on surfaces with wound-like topology. I ran controlled experiments varying time parameters, collected bacterial inactivation data, and contributed to experimental design, data interpretation, and manuscript development. I'm second author, credited for methodology, investigation and writing the original draft.",
        items: [
          ["Setup", "E. coli on two surfaces: agar (smooth and uniform) and thin-sliced chicken breast as a wound surrogate. The SDBD device was 100 µm Kapton tape between two aluminum foil electrodes, with a honeycomb of hexagon cutouts in the top electrode where the plasma forms."],
          ["On agar", "10 minutes of plasma alone gave about a 7-log reduction. Nothing grew back."],
          ["On chicken", "Way harder. After 10 minutes, plasma alone got a 0.88 log reduction and 3% H₂O₂ alone got 1.06, while the two together got 1.69. At 20 minutes that went up to 2.30 combined, compared to 1.35 and 1.49."],
          ["Why it matters", "The combination beat either treatment alone, and it's a fast way to screen treatments before moving to animal studies."]
        ],
        note: "Results published in Biochemistry and Biophysics Reports, October 2025. Presented at the PPPL Graduate Summer School and IWOPA-5. Drive signal: 2.5 kHz sinusoid at ±2.5 V, amplified to ±2.5 kV at the electrodes."
      },
      {
        h: "Material Degradation & Selection",
        p: "I fabricated 30+ SDBD devices across 9 material combinations — Kapton, PET, and paper dielectrics against aluminum, copper, and steel electrodes — systematically mapping how material choice affected performance. Kapton with aluminum held up the best. An unexpected pH decrease of 3 on treated tissue (which could cause chemical burns on open wounds) led us to investigate what was deposited on the agar during treatment. Energy-dispersive X-ray spectroscopy (EDX) detected traces of fluorine on the agar, indicating degradation of the Kapton dielectric coating or PTFE tape during operation. Because fluorine is highly electronegative, gaseous fluorine atoms trap free electrons, producing non-uniform ionization — the discharge becomes constricted and filamentary, lowering efficiency and device life. This study informed the lab's future device-optimization focus."
      },
      {
        h: "Manufacturing Process Development",
        items: [
          ["The Challenge", "Hand-assembled SDBD devices yielded erratic plasma fields. I isolated the root cause to two factors: geometric variability in individual electrode cuts and human error during layer-stack alignment and pressing."],
          ["What I Did", "CAD-ed a custom die-cut and mechanical stamping fixture to press the material layers together uniformly. While validating, I realized the lab already had a press mechanism, so I adapted the workflow to leverage existing tooling, creating a minimum manufacturing process framework."],
          ["Result", "Presented the standardized process and handed it off to the lab team before I left the lab."]
        ]
      },
      {
        h: "Plasma Jet",
        items: [
          ["The Challenge", "Standard atmospheric plasma fields suffer from geometric dissipation, severely limiting localized ozone concentration and throughput efficiency."],
          ["Aluminum Nozzle", "Machined on a lathe for rapid prototyping; serves as the grounded outer electrode."],
          ["Copper Wire Element", "Positioned inside as the primary high-voltage electrode."],
          ["Electrical Tape", "Layered between wire and nozzle as the dielectric barrier."]
        ]
      },
      {
        h: "Physics & Application",
        p: "The plasma forms via a capacitive network. When a high-voltage, high-frequency AC signal is applied to the copper wire, a large electric field builds across the dielectric layer. Because the aluminum nozzle acts as an asymmetric ground, the field eventually exceeds the breakdown voltage of the process gas (O₂), triggering surface micro-discharges that ionize the gas into a stable, non-thermal atmospheric plasma. The tape acts as a capacitor, building an opposing surface charge that self-terminates the arc within nanoseconds to preserve cold-plasma uniformity. Applying Bernoulli's principle, the nozzle acts as a convergent restriction: gas velocity rises as static pressure drops through the neck, accelerating the plasma flow into a concentrated, directional discharge — yielding a 20× increase in localized ozone output, measured with an ozonometer. Even so, the jet didn't yet look like those run with gases other than O₂."
      }
    ],
    gallery: [
      ["FRhQ71lcZelq1jOkfrPj2kjJfwk.png", "Experimental setup"],
      ["V2xVUTpJaOk3q3Zr23Ji0IoPpw.png", "SDBD layer stack"],
      ["iKYdjOiRo6YkJXDBNcN6sDV1awQ.png", ""],
      ["QXIkTcZBpDqEfsHuPY0UCu3WE.png", "Signal chain: function generator → HV amplifier → electrodes"],
      ["aPXWVvbDfYAe5YHuSY4ANlXi1kQ.png", "Die-cut fixture CAD"],
      ["9wGRqCLp197r9p258JyoublkRc.png", "Stamping fixture CAD"],
      ["eEGQiVdZAzB2oLn0iGnxEo9vg.png", ""],
      ["ZPiWXj1achh2cFT6nnvAnT6OwPc.png", ""]
    ]
  },
  {
    slug: "voxvest",
    group: "eng",
    title: "VoxVest",
    subtitle: "RIEEE × RU HART Build-a-thon · Best Social Good",
    tag: "Hardware",
    thumb: "assets/img/voxvest/cutout.webp",
    object: true,
    bleed: true,
    meta: { Role: "Ideation, design, CAD, parts sourcing", Team: "2 MechE · 1 ECE · 1 CS", Duration: "24 hours", Result: "Best Social Good" },
    metric: ["24 h", "concept → working wearable"],
    link: ["Devpost", "https://devpost.com/software/voxvest"],
    lede:
      "A low-cost wearable that gives deafblind people a sense of what's around them and a way to have a two-way conversation. We designed and built it in 24 hours.",
    sections: [
      {
        h: "What I did",
        p: "My main part was the idea and the design: figuring out what the wearable should be, then finding the electronic parts to build it with.",
        items: [
          ["Ideation and parts", "Helped come up with the concept and tracked down the electronic parts we built it from."],
          ["CAD", "CADed the 3D-printed housing for the electronics, with the haptic motors attached to an actual vest, and helped work out where everything went, like putting the vibration motors just above the shoulders."],
          ["Designing for the wearer", "I laid it out around which way the user's body would be facing, since the camera had to sit on the front. I also kept the hardware as minimal as I could so it would be comfortable to wear, using whatever parts and materials we could find."]
        ],
        figs: [
          ["assets/img/voxvest/wearing-it.jpg", "A teammate wearing VoxVest, holding the Morse button"],
          ["assets/img/voxvest/chest-unit.jpg", "Up close: the Pi, camera and mic in the printed housing on the chest harness"]
        ]
      },
      {
        h: "How It Works",
        items: [
          ["Navigation mode", "The camera and OpenCV detect obstacles and tell objects apart from people. Vibration motors above each shoulder pulse to show which direction something is in and what kind of obstacle it is, and the pulses speed up as it gets closer."],
          ["Conversation mode", "The mic turns speech into text, then into Morse code vibration patterns the user can feel. To reply, the user taps the button in short and long presses, and the speaker reads the decoded message out loud."],
          ["Software", "Python, split into separate modules for vision, motor control, speech and button input, with thresholds tuned for speech detection, Morse timing and how sensitive the object detection is."],
          ["Next", "Better detection models, speech processing that works offline, and a more refined wearable."]
        ],
        note: "Demo video: youtube.com/watch?v=nJfrlgS5Di0 · Code: github.com/suhani-mehra/VoxVest"
      },
      {
        h: "What Went Wrong",
        p: "We had a lot of problems setting up the Raspberry Pi and getting the 3D printer to finish in time. The first enclosure came out too small, so I had to do a second version fast. Since we were building everything iteratively, a lot of the physical parts depended on how the electronics turned out.",
        figs: [
          ["assets/img/voxvest/cad-enclosure.jpg", "CADing the enclosure in SolidWorks with the first print in hand"],
          ["assets/img/voxvest/overnight.jpg", "Somewhere in the middle of the 24 hours"]
        ]
      },
      {
        h: "How it went",
        p: "We had a working two-way prototype before the deadline. It runs in two modes: navigation, where vibrations at different speeds tell you where things are, and conversation, where speech becomes Morse code you can feel and your taps get read out loud. VoxVest won the Social Good Challenge at the Rutgers IEEE × RU HART Build-a-thon."
      }
    ],
    gallery: [
      ["YDB2OzAfhmm7HX2Df03kfMSE.png", ""],
      ["DkEU6BSuAszIdcvU8Uwr0WGmVg0.png", ""],
      ["mpElYLBJrttDay4bIXaosRqsrA.png", ""],
      ["6DJu8jVAT0WtCVXvxkJ2pzKj4.png", ""],
      ["VrLOw6FN3rsp0ww9Evlx1lLPGBo.png", ""],
      ["yigB36lLsQD1KRTMHT4wOYJ0Gk.png", ""]
    ]
  },
  {
    slug: "knee-brace",
    group: "eng",
    title: "Knee Brace",
    subtitle: "Design of Mechanical Components",
    tag: "Biomechanics",
    thumb: "SsI5UzkGtNfngO1LRlbRvYXwo.png",
    meta: { Role: "Cam & hinge CAD, all calculations", Team: "7 people", When: "Fall 2025", Material: "Al 7075-T6" },
    metric: ["SF 9.9", "bearing stress @ 2030 N"],
    lede:
      "Designed a purely mechanical, spring-loaded knee brace to assist osteoarthritis patients and post-surgical athletes — an electronics-free mechanism that provides biomechanical support at lower cost and weight.",
    sections: [
      {
        h: "My Role & Core Contributions",
        p: "This was a 7-person team project, and it stayed in CAD and simulation (no physical build). I CADed the cam and the hinge points and did all of the calculations.",
        items: [
          ["Kinematic Cam Design", "Engineered a custom cam profile to create a non-linear torque curve — peak assistance at high flexion angles (when the quadriceps are weakest), tapering off toward full extension for a natural gait."],
          ["Material Selection & Optimization", "Selected Aluminum 7075-T6 for the hinge pin, cam, and load-bearing brackets to maximize strength-to-weight while surviving cyclic daily use."],
          ["Engineering Validation", "Static failure analysis (shear, bending, bearing) with free-body diagrams against a peak compressive spring force of 2030 N."],
          ["Precision Sizing", "Modeled the hinge pin in a clevis joint (double shear). Optimized the pin diameter to 8 mm, achieving a bearing-stress safety factor of 9.9 to prevent hole elongation or shear failure."]
        ],
        figs: [
          ["assets/img/knee-brace/cam-front.png", "The main cam with its base plates"],
          ["assets/img/knee-brace/cam-back.png", "The cam assembly from the other side"],
          ["assets/img/knee-brace/spring-system.png", "The compression spring system"],
          ["assets/img/knee-brace/frame.png", "Assembly of the outer frame"]
        ]
      },
      {
        h: "Load Case & Sizing",
        p: "I based the loads on a peak knee extensor moment of about 1.6 Nm/kg during strenuous activity, for a 75 kg person. When we changed the design to two cams pulling on the tension member, I redid the calculations to find the minimum size of each part for a safety factor of 1.4.",
        items: [
          ["Carbon fiber frame (bending)", "15 cm arm, 30 mm wide → at least 9.91 mm thick."],
          ["Cam and wire contact (bearing)", "4 mm wire at 10 MPa allowable → cam at least 35 mm in diameter."],
          ["Spring mount (bending)", "20 mm track, 30 mm wide → at least 3.94 mm thick."],
          ["Hinge pin (double shear)", "At least 2.07 mm, before the final sizing to 8 mm above."]
        ],
        figs: [["assets/img/knee-brace/hand-calcs.jpg", "My hand calcs for the load case"]]
      },
      {
        h: "Materials",
        p: "Carbon fiber for the frame, polypropylene for the plastic parts, an ultra-high molecular weight polyethylene wire as the tension member (stronger than a steel cable and lighter), medical-grade EVA foam padding, high-tensile nylon straps, Aluminum 7075-T6 for the joints, bracket and cam, and a beta titanium alloy spring that could be calibrated for different weight classes."
      },
      {
        h: "Impact & Results",
        p: "CADed in Onshape and validated with SolidWorks static and kinematic simulations. Under worst-case loading the assembly showed a maximum deformation of only 3.24 mm. The goal was a reliable, low-maintenance alternative to electromechanical mobility aids: minimal parts and nothing to charge."
      }
    ],
    gallery: [
      ["Z7qtSHbywI3OoOGJ0pNzO8VJhkg.png", ""],
      ["GILvePhCDNgNwV5DjSVJn3d194.png", ""],
      ["gbgDCH06Nn20OKwSux3aygydA7o.png", ""],
      ["OGmst46q2C4Jk0lRvyr6cGHtxo.png", ""]
    ]
  },
  {
    slug: "mems",
    group: "eng",
    title: "MEMS Research",
    subtitle: "M-TED Lab · PI: Dr. Amin Reihani",
    tag: "Energy",
    thumb: "gN32SZQSXx1mNPQRNx1sxgMA.png",
    meta: { Role: "Research Assistant", When: "Spring 2026", Tools: "COMSOL" },
    lede: "Thermal measurement at extreme temperatures and the physics of energy loss in micro-resonators.",
    sections: [
      {
        h: "High-Temperature Calorimeter",
        items: [
          ["How the System Works", "A custom-built instrument that measures heat changes up to 700 °C. Its differential design has two identical sides — one holds the sample, the other an empty reference — so measuring the temperature difference cancels furnace noise and isolates the heat released by the sample."],
          ["What I Did", "Helped with some of the calorimeter measurements. It took me a while to understand the setup and what it was for."],
          ["Real-World Troubleshooting", "Learned how sensitive these instruments are: facility issues (water leaks and large room-temperature swings) corrupted the sensor readings, so the project paused until a fully enclosed furnace could shield the device."],
          ["The Science", "The lab uses it to study titanium hydrogenation (metal absorbing hydrogen gas), where higher gas pressure makes the reaction faster and releases more heat."]
        ]
      },
      {
        h: "MEMS Resonators",
        items: [
          ["What it is", "Micro-electro-mechanical resonators are microscopic silicon structures that vibrate at extremely fast, steady frequencies, acting as clocks and signal filters inside advanced electronics."],
          ["My Model", "Modeled a generic MEMS resonator in COMSOL."],
          ["Thermoelastic Damping (TED)", "As the structure flexes millions of times a second, compressed regions heat up and regions in tension cool. That gradient drives heat across the part and leaks energy from the vibration. Minimizing it raises the Quality Factor (Q)."],
          ["Application", "Phones, Wi-Fi routers, and radios are bombarded with signals; a filter must pass one exact frequency and block the rest. High Q means a narrow, sharp filter — low Q lets neighboring frequencies leak in, causing static, dropped calls, or cross-talk."]
        ]
      }
    ],
    gallery: []
  },
  {
    slug: "recycling-sorter",
    group: "eng",
    title: "Automatic Recycling Sorter",
    subtitle: "Intro to Mechatronics",
    tag: "Electronics",
    thumb: "9WlahSO5HkGVJUWPpKY0vqC8oo.png",
    meta: { Role: "Firmware, sensor logic, actuator calibration", Team: "5 people", When: "Sophomore year, spring", Stack: "Arduino Mega · L298N H-bridge · 6 sensors" },
    metric: ["$73.50", "in parts for 6 sensors and 2 actuators"],
    link: ["Demo video", "https://youtube.com/shorts/dkjxEGjc8xU"],
    lede:
      "A bin that figures out what you put on it and sorts it into metal, organic waste or paper/plastic, then beeps when a bin is full. I co-led the concept and how the sensors and actuators were laid out, and I owned the firmware, the sorting logic and calibrating the actuators.",
    sections: [
      {
        h: "How It Sorts",
        p: "You put something on the platform and an ultrasonic sensor notices it. Only then do the other two sensors turn on: an inductive sensor that picks up metal and a raindrop sensor that picks up moisture.",
        items: [
          ["Metal", "Inductive on, raindrop off. The LED turns blue and actuator A tilts the platform right."],
          ["Organic", "Inductive off, raindrop on. The LED turns red and actuator A tilts it left."],
          ["Paper or plastic", "Both off. The LED turns green and actuator B pushes it forward into the middle bin."],
          ["Full bin", "Each bin has its own ultrasonic sensor. If something stays within 6.5 cm for 3 seconds, the buzzer goes off until you press the button. The 3-second wait stops it from going off just because something is falling past."]
        ],
        figs: [
          ["assets/img/recycling-sorter/platform-cad.png", "The input platform, with a slot for the raindrop sensor"],
          ["assets/img/recycling-sorter/ultrasonic-mount-cad.png", "The ultrasonic sensor mount used in each bin"],
          ["assets/img/recycling-sorter/bins.jpg", "The platform over the three bins, with an ultrasonic sensor in each"]
        ]
      },
      {
        h: "Why These Sensors",
        p: "Our first plan was an RC servo platform with a capacitive sensor. After reading more, we realized a capacitive sensor probably couldn't reliably tell materials apart, and we also wanted to use parts we hadn't covered in class. So we switched to a raindrop sensor and an inductive sensor to classify things, and linear actuators to move them."
      },
      {
        h: "The Firmware",
        items: [
          ["getUltrasonicDistance()", "Sends a short pulse, times the echo, and turns that into a distance using the speed of sound."],
          ["checkBinLevels()", "Takes two readings 3 seconds apart and only calls the bin full if both are at or under 6.5 cm."],
          ["activateBuzzer()", "Uses a flag so the buzzer turns on once and stays on, instead of getting re-triggered every loop."],
          ["moveActuatorA/B()", "The actuators have no position feedback, so I tested them to measure how fast they move and then run them for exactly as long as it takes to get from where they are to where they need to be."]
        ],
        figs: [
          ["assets/img/recycling-sorter/flowchart.png", "The main loop"],
          ["assets/img/recycling-sorter/schematic.png", "Schematic"],
          ["assets/img/recycling-sorter/wiring-diagram.png", "Wiring diagram: Arduino Mega, L298N driver, boost converter, sensors and actuators"]
        ]
      },
      {
        h: "What Went Wrong",
        items: [
          ["Actuators froze once everything was connected", "They worked fine on their own, but not with the whole system. After a lot of testing we figured out we'd been treating the actuator code like a closed loop when it was really open loop, so the code had no idea where the actuators actually were. We fixed it by tracking each actuator's position in software with a currentPosition variable."],
          ["The raindrop sensor was backwards", "We assumed it acted like a normally open switch, but testing showed it acted normally closed, so we flipped the HIGH and LOW logic."],
          ["Power", "The motor driver needed 12 V for the motors and 5 V for logic, so we used a boost converter and tuned it with its potentiometer while measuring the voltage."]
        ],
        figs: [["assets/img/recycling-sorter/wiring-it-up.jpg", "Debugging the wiring"]]
      },
      {
        h: "How It Went",
        p: "We tested every sensor and actuator on its own first with small scripts and the serial monitor, then put it all together. It hit all of our goals and cost $73.50 in parts. The weak spot was the structure: we 3D printed the platform and sensor mounts and used recycled materials for the rest, and sometimes things got stuck while sorting.",
        note: "If I did it again: sturdier machined and printed parts, a load cell to split paper from plastic by weight, and a housing with an automatic lid."
      }
    ],
    gallery: []
  },

  /* ---------------- Product design ---------------- */
  {
    slug: "linkedin-coffee-chat",
    group: "design",
    title: "LinkedIn Coffee Chat",
    subtitle: "Rutgers Blueprint Design Fellowship",
    tag: "UI/UX Design",
    thumb: "NU2MBsCuMWBT1kgEMvbQrpcsc.png",
    meta: { Role: "Team Lead", Team: "5 people", Duration: "2 months", Tools: "Figma · Google Forms" },
    metric: ["81%", "of users schedule chats via back-and-forth DMs"],
    lede:
      "Conceived the original product concept and led a cross-functional design team to reimagine LinkedIn's professional networking experience. After identifying major friction points in how people set up informal professional meetings, we designed and prototyped an integrated \"Coffee Chat\" feature directly within the platform — taking it from concept to an interactive Figma prototype.",
    sections: [
      {
        h: "The Problem",
        p: "LinkedIn has over a billion members in 200 countries, but actually networking on it is clunky. You have to line up availability with people you don't know, deal with getting ghosted, and figure out who's even worth reaching out to. Following up ends up feeling like a logistics chore instead of a normal career step."
      },
      {
        h: "Our Idea",
        p: "A coffee chat feature built into LinkedIn. It recommends people to connect with based on your interests, lets you accept or decline coffee chat requests, set when you're free, and pick in-person or virtual."
      },
      {
        h: "My Role",
        items: [
          ["Leadership & Project Management", "Conceived the initial idea and acted as group lead — managing timelines and delegating research and design tasks across the team."],
          ["UX Research & Problem Validation", "Drafted most of the survey questions (see the results below)."],
          ["Collaborative Design", "Had every team member sketch independent lo-fi wireframes, then shared, critiqued, and synthesized them before moving to high fidelity."],
          ["Figma Prototyping", "Contributed hands-on to UI design and interactive prototyping, building out the end-to-end user flow."]
        ]
      },
      {
        h: "Research",
        p: "We ran a Google Form for college students and professionals: 16 questions, 33 responses over 5 days. It got us both numbers and real quotes, so we could check the problem was real and not just something we assumed.",
        items: [
          ["50%", "had never set up a coffee chat."],
          ["81%", "schedule them by messaging back and forth."],
          ["78%", "use LinkedIn at least weekly."],
          ["75%", "rated LinkedIn's authenticity 3/5 or lower."],
          ["Where chats happen", "Zoom, then Google Meet, then Teams. None of them are inside LinkedIn."]
        ],
        note: "\"It's hard because you have to switch between so many platforms, and it is hard communicating back and forth to try and set up a Zoom calendar invite.\" (survey response)"
      },
      {
        h: "Who We Designed For",
        p: "A 20-year-old college student in New Jersey who uses LinkedIn for networking, internships and jobs, wants to figure out their end-goal career and build their resume, and keeps running into professionals who don't respond and conversations that die after the first message."
      },
      {
        h: "Challenges",
        items: [
          ["Cutting a feature", "We started with two features, coffee chats and a digital business card. The research showed basically nobody uses business cards, so we cut it and put everything into the coffee chat."],
          ["Making it end to end", "It was hard to figure out how the feature should fit with what LinkedIn already has and cover everything that goes into setting up a chat. We held extra meetings to plan every screen and function and how it plugs into the app."]
        ]
      },
      {
        h: "What I Learned",
        p: "How to go from paper wireframes to lo-fi to hi-fi, designing app screens and interactive prototypes in Figma, and how to write survey questions and actually use the results. Next time I'd look at it from the recruiter side too and get feedback from real LinkedIn users on the prototype."
      }
    ],
    gallery: []
  },
  {
    slug: "wheres-waldo",
    group: "design",
    title: "Where's Waldo?",
    subtitle: "Rutgers CreativeX Designathon · 2nd Place",
    tag: "UI/UX Design",
    thumb: "qNAqzYlFrKoF6epUHY9eZGzgQ2A.png",
    meta: { Event: "CreateRU Design-a-thon", Result: "2nd Place", Team: "3 people", Tools: "Figma" },
    link: ["Devpost", "https://devpost.com/software/where-s-waldo-04k1v2"],
    lede: "A daily augmented-reality scavenger hunt on campus, built around the CreateRU prompt of bringing back nostalgia in an age of automation. Each day Waldo hides somewhere new; students follow a clue, use their phone as a compass, and find him through the AR camera, which pings friends and updates a daily leaderboard. I worked on ideation, Figma design, and prototyping. 2nd place at CreateRU 2026.",
    
    sections: [
      {
        h: "The Idea",
        p: "We wanted to bring back the feeling of finding Waldo in a crowded book, for college students who feel isolated behind their screens."
      },
      {
        h: "My Role",
        items: [
          ["Ideation", "Worked on shaping the concept around the CreateRU prompt."],
          ["Figma design and prototyping", "Designed the screens and built the prototype in Figma."]
        ]
      },
      {
        h: "Design Choices",
        p: "We went with a vintage children's-book look with hand-drawn outlines, so it feels like the original books.",
        items: [
          ["Nostalgia vs. usability", "The old-school style had to stay easy to use."],
          ["Reading on the go", "Text had to stay legible while you're walking around campus."],
          ["Making Waldo feel real", "He had to look like he's actually standing there in the AR view, not pasted on top."]
        ]
      }
    ],
    gallery: []
  },
  {
    slug: "push-up-for-charity",
    group: "design",
    title: "Push-Up For Charity",
    subtitle: "Rutgers Calisthenics Club × Embrace Kids Foundation",
    tag: "UI/UX Design",
    thumb: "assets/img/push-up-dashboard-ui.webp",
    object: true, screen: true,
    stats: [["5,000+", "push-ups, done together on the Yard"], ["$1,500+", "raised, every dollar to Embrace Kids"]],
    mosaic: "the day",
    meta: { Role: "Built the live dashboard", Stack: "Framer, HTML/CSS, Firebase", Partner: "Embrace Kids Foundation" },
    metric: ["$1,500+", "raised for kids fighting cancer"],
    lede: "A charity push-up event run by the Rutgers Calisthenics Club for the Embrace Kids Foundation, which supports kids in New Brunswick fighting cancer and other serious illnesses. Everyone did push-ups, and every dollar raised went straight to the foundation.",
    sections: [
      { h: "What I did", p: "I built the event's live dashboard with another club organizer. It showed total money raised, total push-ups done, and a leaderboard of the top contributors, all updating in real time from a Firebase database. It also tracked milestones from 2.5K up to 50K push-ups and had a control panel for adding push-ups as people finished their sets. The front end was Framer and HTML/CSS." },
      { h: "On the big screen", p: "We put the dashboard up on the big board at the Yard on College Ave, so everyone could watch the numbers climb while they did their push-ups." }
    ],
    gallery: [
      ["assets/img/push-up-yard.jpg", "The Yard on College Ave during the event"],
      ["assets/img/push-up-dashboard.jpg", "Our live dashboard on the big board at the Yard"],
      ["assets/img/push-up-line.jpg", "A round of push-ups, with the dashboard behind"],
      ["assets/img/push-up-tarp.jpg", "The tarp on the Yard during the event"],
      ["assets/img/push-up-cans.jpg", "A one-arm push-up on a stack of Celsius"],
      ["assets/img/push-up-crew.jpg", "Club members at the event"],
      ["Fw1amUZrHHO5XFgOrFgdTmrATA.png", ""]
    ]
  },

  /* ---------------- Marketing (also under product design) ---------------- */
  {
    slug: "ru-strong-streetlifting",
    group: "design",
    title: "RU STRONG? Streetlifting Tryouts",
    subtitle: "Rutgers University Calisthenics Club",
    tag: "Marketing",
    thumb: "assets/img/ru-strong-streetlifting-poster.jpg",
    meta: { Role: "Creator", Format: "Vertical reel", Length: "0:19" },
    lede: "RUCC competes in USCCO's college competitions. For this, we want to bring the best from our school. Along with building community, our mission is to also inspire others and show what's possible! My love for RUCC and its mission goes beyond what can be put simply. This reel was created for the purpose of marketing tryouts and showing what our club can do!",
    video: "assets/img/ru-strong-streetlifting.mp4",
    vertical: true,
    sections: [{ h: "My Role", p: "I created this video with Claude as my motion editor!" }],
    gallery: []
  },
  {
    slug: "cutiv-ad",
    group: "design",
    title: "CutIV",
    subtitle: "Rutgers HUSTLE startup project",
    tag: "Marketing",
    thumb: "assets/img/cutiv-ad-poster.jpg",
    meta: { Role: "Product & ops: kit design, launch video, Instagram", Timeline: "About 5 days", Team: "5 students" },
    stats: [["7 of 8", "people surveyed would pre-order"], ["$32.50", "median price they'd pay for a box"]],
    lede: "CutIV is a competition-week kit for wrestlers: one box, 16 pre-measured pouches, from five days out to the last match. We came up with it, tested whether anyone wanted it, and decided what's next in about five days. Below is the 30-second ad I made for it.",
    link: ["Interest site", "https://cutiv.framer.website/"],
    video: "assets/img/cutiv-ad.mp4",
    sections: [
      { h: "The problem", p: "Wrestlers cut weight with different supplements at different points of the week, and it's unclear how much to take and when. Two of our teammates wrestle and deal with this every season." },
      { h: "The product", p: "Every pouch is labeled with its day and moment, so there's nothing to measure. Five formulas, in the order you use them:",
        items: [["Hydrate ×8", "D-5 to D-2, morning and night. Electrolytes, zero sugar."], ["Rehydrate ×2", "First hour after weigh-in."], ["Fuel ×2", "30 to 90 minutes after weigh-in. Fast carbs."], ["Sustain ×3", "Between matches."], ["Recover ×1", "After the last match. Protein and carbs."]],
        note: "Hydration and fuel only, no diuretics, laxatives or fat burners. Priced at $30 a box or 4 for $100. Formula amounts are prototype values." },
      { h: "What I did", p: "I designed the kit, made the launch video (using Claude as my editor), and ran our Instagram." },
      { h: "Testing it", p: "We put up an interest site with a short survey: role, sport, how useful CutIV would be, what you'd pay, and whether you'd pre-order. Group chat outreach alone didn't get many responses, so we started an Instagram and reached out face to face and in DMs, which got more people to fill it out. The ad got 228 views. One lesson: people who said yes in person didn't always follow through." },
      { h: "What we heard", items: ["8 responses (7 athletes, 4 of them wrestlers).", "Usefulness averaged 3.75 out of 5, and 4.0 among wrestlers.", "Median price was $32.50, and $35 among wrestlers. 5 of 8 would pay $30 or more.", "7 of 8 would pre-order: 4 yes, 3 maybe, 1 no."] },
      { h: "What's next", p: "Selling team orders to coaches and programs, growing the Instagram, and expanding to other weight-class sports like boxing, jiu-jitsu and MMA." }
    ],
    gallery: [
      ["assets/img/cutiv-box.jpg", "The box on our interest site"],
      ["assets/img/cutiv-pouches.jpg", "Each formula is color-coded by phase"]
    ]
  },
  {
    slug: "rucc-wrapped",
    group: "design",
    title: "RUCC Wrapped 2026",
    subtitle: "Rutgers University Calisthenics Club",
    tag: "Marketing",
    thumb: "assets/img/rucc-wrapped-poster.jpg",
    meta: { Role: "Creator", Format: "Landscape version", Length: "1:41" },
    lede: "A Wrapped-style recap of RUCC's semester: practicing every Friday and Sunday rain or shine, the year's collabs, new gear, Instagram views and Substack growth, and a thank-you to everyone who kept showing up.",
    video: "assets/img/rucc-wrapped.mp4",
    sections: [{ h: "My Role", p: "I created this video and used Claude as my motion editor!" }],
    gallery: []
  }
];
