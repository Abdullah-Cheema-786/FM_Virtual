/* Guide steps, instruments and viva questions for the workspace layout (experiment 02). */
window.WS_CFG={
 "ins": [
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Collect",
     "bColl",
     "go"
    ],
    [
     "Stop",
     "bCollStop"
    ],
    [
     "Empty tank",
     "bDump"
    ]
   ],
   "js": "Ccol.t"
  },
  {
   "type": "cyl",
   "title": "Measuring tank (sight tube)",
   "js": "Vt*1000",
   "max": 5,
   "step": 0.5,
   "unit": "L",
   "dec": 3
  },
  {
   "type": "dial",
   "title": "Flow rate Q = V / t",
   "js": "S.Q*1000",
   "max": 0.3,
   "unit": "L/s",
   "dec": 4
  },
  {
   "type": "scale",
   "title": "Static head at the throat",
   "src": "hHt",
   "max": 400,
   "step": 50,
   "unit": "mm",
   "dec": 0
  },
  {
   "type": "digital",
   "title": "Velocity at tap 1 | throat",
   "src": "hV1+hVt"
  },
  {
   "type": "digital",
   "title": "Head loss, tap 1 to 6",
   "src": "hL",
   "btns": [
    [
     "Record these readings",
     "bRec",
     "go"
    ]
   ]
  },
  {
   "type": "toggles",
   "title": "Pump and probe",
   "btns": [
    [
     "Start the pump",
     "bstart",
     "go"
    ],
    [
     "Stop the pump",
     "bstop"
    ],
    [
     "Probe beside tap 4",
     "pxA"
    ],
    [
     "Probe +10 mm",
     "pxB"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Start the pump",
   "x": "Press <b>Start the pump</b>. Water flows through the converging–diverging test section.",
   "on": [
    "bstart"
   ],
   "show": [
    "bstart"
   ]
  },
  {
   "t": "Choose a run",
   "x": "Select one of the five report runs (or the student data set). The bench takes its flow rate Q = V / t and the static head at tap 1 from the run.",
   "on": [
    "runs",
    "dsSel"
   ],
   "show": [
    "dsSel"
   ]
  },
  {
   "t": "Or set the flow from V and t",
   "x": "Type the collected volume (L) and the time (s), press <b>Set the flow rate</b>, and the whole apparatus follows.",
   "on": [
    "fV",
    "fT",
    "bFn"
   ],
   "show": [
    "bFn"
   ]
  },
  {
   "t": "Read the manometer tubes",
   "x": "Read the water levels in tubes 1 to 6 on the scale: the level falls at the throat (high velocity) and rises in the diffuser.",
   "on": [
    "views"
   ],
   "show": [
    "views"
   ]
  },
  {
   "t": "Time a collection",
   "x": "Press <b>Collect</b>. The stopwatch runs while the measuring tank fills; Q = V / t appears when the volume is reached.",
   "on": [
    "bColl"
   ],
   "show": [
    "bColl"
   ]
  },
  {
   "t": "Move the total-head probe",
   "x": "Move the Pitot probe along the duct with its slider and compare its tube (P) with the ideal level (red marker).",
   "on": [
    "px"
   ],
   "show": [
    "px"
   ]
  },
  {
   "t": "Record and compare",
   "x": "Press <b>Record these readings</b>, then read the table (ideal and measured heads, errors) and the graphs.",
   "on": [
    "bRec"
   ],
   "show": [
    "bRec"
   ]
  }
 ],
 "viva": [
  [
   "State Bernoulli’s equation.",
   "p / ρg + v² / 2g + z = constant along a streamline for steady, incompressible, frictionless flow. Each term is a head in metres."
  ],
  [
   "Why does the static head fall at the throat?",
   "The velocity is highest there (continuity, Q = A v), so the dynamic head v² / 2g rises and the static head falls by the same amount."
  ],
  [
   "What is the total head?",
   "The sum of the static head, the dynamic head and the elevation head: H = h + v² / 2g + z. For real flow it falls in the direction of flow."
  ],
  [
   "Why does the static head not recover fully in the diverging part?",
   "Friction and flow separation in the diffuser dissipate energy: part of the head is lost."
  ],
  [
   "What does the Pitot probe measure?",
   "The total (stagnation) head at its tip: p / ρg + v² / 2g."
  ],
  [
   "How is the flow rate found?",
   "By collecting a volume V of water in the measuring tank and timing it: Q = V / t. Then v = Q / A at each tap."
  ]
 ],
 "extra": {}
};
