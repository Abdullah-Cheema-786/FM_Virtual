/* Guide steps, instruments and viva questions for the workspace layout (experiment 11). */
window.WS_CFG={
 "ins": [
  {
   "type": "dial",
   "title": "Speed of the tank (tachometer)",
   "src": "hRpm",
   "max": 150,
   "unit": "rev/min",
   "dec": 1
  },
  {
   "type": "scale",
   "title": "Rise of the surface, centre to wall",
   "src": "hRise",
   "max": 200,
   "step": 20,
   "unit": "mm",
   "dec": 1
  },
  {
   "type": "digital",
   "title": "Revolutions / time",
   "src": "hN",
   "btns": [
    [
     "Start the counter",
     "bCnt",
     "go"
    ],
    [
     "Clear",
     "bCntR"
    ]
   ]
  },
  {
   "type": "digital",
   "title": "Centre of the surface z₀",
   "src": "hZ"
  },
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Record six needle readings",
     "bRec",
     "go"
    ]
   ],
   "src": "runtag"
  },
  {
   "type": "toggles",
   "title": "Motor",
   "btns": [
    [
     "@",
     "bRun",
     "go"
    ],
    [
     "@",
     "bDir"
    ],
    [
     "Reach steady state",
     "bSteady"
    ],
    [
     "70 rev/min (counted)",
     "bRep70"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Fill the tank",
   "x": "The tank holds water at rest. Fill it to the chosen depth.",
   "on": [
    "bFill",
    "iDepth"
   ],
   "show": [
    "bFill"
   ]
  },
  {
   "t": "Start the motor",
   "x": "Press the motor button and set the speed with the slider or the box (the report counted 70 rev/min).",
   "on": [
    "bRun",
    "rpmSl",
    "iRpm"
   ],
   "show": [
    "bRun",
    "rpmSl"
   ]
  },
  {
   "t": "Wait for steady state",
   "x": "The water spins up slowly. Press <b>Reach steady state</b> to jump to the steady rotation.",
   "on": [
    "bSteady"
   ],
   "show": [
    "bSteady"
   ]
  },
  {
   "t": "Count the revolutions",
   "x": "Press <b>Start the counter</b> and count the revolutions in a measured time to find ω = 2π N / t.",
   "on": [
    "bCnt"
   ],
   "show": [
    "bCnt"
   ]
  },
  {
   "t": "Read the needles",
   "x": "Read the height of the surface at the six needles on the scale.",
   "show": [
    "views"
   ]
  },
  {
   "t": "Record",
   "x": "Press <b>Record six needle readings</b>. The depth, h and h<sub>t</sub> are added to the table.",
   "on": [
    "bRec"
   ],
   "show": [
    "bRec"
   ]
  },
  {
   "t": "Compare with theory",
   "x": "The surface is a parabola z = z₀ + ω² r² / 2g. Compare the measured profile with it in the graphs.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is a forced vortex?",
   "Water rotating as a solid body, driven by a rotating container: v = ω r."
  ],
  [
   "What is the shape of its free surface?",
   "A paraboloid: z = z₀ + ω² r² / 2g."
  ],
  [
   "How is the angular speed found?",
   "ω = 2π N / t from the number of revolutions N counted in the time t."
  ],
  [
   "Why is the pressure distribution not hydrostatic?",
   "The pressure increases with the radius: p = p₀ + ρ ω² r² / 2 + ρ g depth."
  ],
  [
   "What stays constant when the speed changes?",
   "The volume of the water, which fixes the height z₀ of the centre."
  ],
  [
   "What is the difference from a free vortex?",
   "In a free vortex v = C / r (irrotational); the forced vortex has v = ω r and vorticity 2ω."
  ]
 ],
 "extra": {}
};
