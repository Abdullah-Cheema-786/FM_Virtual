/* Guide steps, instruments and viva questions for the workspace layout (experiment 09). */
window.WS_CFG={
 "ins": [
  {
   "type": "scale",
   "title": "Head loss h<sub>f</sub> (differential manometer)",
   "src": "hH",
   "max": 0.5,
   "step": 0.05,
   "unit": "m",
   "dec": 3
  },
  {
   "type": "dial",
   "title": "Reynolds number Re",
   "src": "hRe",
   "max": 5000,
   "unit": "",
   "dec": 0,
   "zones": [
    [
     0,
     2300,
     "#2e9e5b"
    ],
    [
     2300,
     4000,
     "#e0a800"
    ],
    [
     4000,
     100000,
     "#d64545"
    ]
   ]
  },
  {
   "type": "digital",
   "title": "Friction factor f",
   "src": "hF"
  },
  {
   "type": "digital",
   "title": "Flow rate | velocity",
   "src": "hQ+hV"
  },
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Collect",
     "bcol",
     "go"
    ],
    [
     "Record reading",
     "bcrec"
    ],
    [
     "Empty",
     "bcemp"
    ]
   ],
   "src": "runtag"
  },
  {
   "type": "toggles",
   "title": "Pump and flow regime",
   "btns": [
    [
     "@",
     "bpump",
     "go"
    ],
    [
     "Laminar",
     "bLam"
    ],
    [
     "Transitional",
     "bTra"
    ],
    [
     "Turbulent",
     "bTur"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Start the pump",
   "x": "Water flows through the 3 mm test pipe between the two pressure taps.",
   "on": [
    "bpump"
   ],
   "show": [
    "bpump"
   ]
  },
  {
   "t": "Set the flow rate",
   "x": "Use the flow slider (or type Q or Re). A larger flow gives a larger head loss.",
   "on": [
    "qsl",
    "iQ",
    "iRe"
   ],
   "show": [
    "qsl",
    "iQ"
   ]
  },
  {
   "t": "Read the manometer",
   "x": "The difference of the two water columns is the head loss h<sub>f</sub> between the taps. Read it on the scale.",
   "on": [
    "msl"
   ]
  },
  {
   "t": "Time a collection",
   "x": "Press <b>Collect</b> and time the collection of a volume to find Q = V / t.",
   "on": [
    "bcol"
   ],
   "show": [
    "bcol"
   ]
  },
  {
   "t": "Record the reading",
   "x": "Press <b>Record reading</b>: velocity, Re, h<sub>f</sub> and the friction factor f = h<sub>f</sub> 2 g D / ( L v² ) are calculated.",
   "on": [
    "bcrec"
   ],
   "show": [
    "bcrec"
   ]
  },
  {
   "t": "Repeat at 8 flow rates",
   "x": "Take readings from low to high flow. Then read the graphs: h<sub>f</sub> against velocity and f against Re with the theory (64 / Re).",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "State the Darcy–Weisbach equation.",
   "h<sub>f</sub> = f ( L / D ) ( v² / 2g )."
  ],
  [
   "What is f for laminar flow?",
   "f = 64 / Re, independent of the roughness."
  ],
  [
   "What does the head loss do when the velocity increases?",
   "For laminar flow h<sub>f</sub> is proportional to v; for turbulent flow it is proportional to about v<sup>1.75</sup> to v²."
  ],
  [
   "What does the differential manometer measure?",
   "The difference of the pressure heads of the two taps, which for a horizontal pipe is the friction head loss."
  ],
  [
   "Why is the pipe small (3 mm)?",
   "To reach a measurable head loss at a small flow rate and a low Re."
  ],
  [
   "What is relative roughness?",
   "The ratio ε / D of the roughness height to the diameter; it affects f only in turbulent flow."
  ]
 ],
 "extra": {}
};
