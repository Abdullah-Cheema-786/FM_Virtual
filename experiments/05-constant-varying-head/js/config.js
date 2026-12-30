/* Guide steps, instruments and viva questions for the workspace layout (experiment 05). */
window.WS_CFG={
 "ins": [
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Start (A)",
     "cstart",
     "go"
    ],
    [
     "Stop (A)",
     "cstop"
    ],
    [
     "Start drain (B)",
     "vstart",
     "go"
    ],
    [
     "Stop (B)",
     "vstop"
    ]
   ],
   "src": "hT"
  },
  {
   "type": "scale",
   "title": "Water level above the orifice, h",
   "src": "hH",
   "max": 400,
   "step": 50,
   "unit": "mm",
   "dec": 1
  },
  {
   "type": "cyl",
   "title": "Measuring cylinder",
   "src": "hV",
   "max": 1000,
   "step": 100,
   "unit": "mL",
   "dec": 0,
   "btns": [
    [
     "Empty",
     "cemp"
    ]
   ]
  },
  {
   "type": "digital",
   "title": "Experiment",
   "src": "hM"
  },
  {
   "type": "toggles",
   "title": "Mode, orifice and pump",
   "btns": [
    [
     "A · Constant head",
     "mC"
    ],
    [
     "B · Varying head",
     "mV"
    ],
    [
     "3 mm",
     "o3"
    ],
    [
     "6 mm",
     "o6"
    ],
    [
     "@",
     "cpump",
     "go"
    ],
    [
     "@",
     "bplug"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Choose the experiment",
   "x": "<b>A</b> keeps the head constant and measures the discharge; <b>B</b> lets the tank drain and measures how the head falls with time.",
   "on": [
    "mC",
    "mV"
   ],
   "show": [
    "mC",
    "mV"
   ]
  },
  {
   "t": "Choose the orifice",
   "x": "Select the 3 mm or 6 mm orifice (the diameter can also be typed).",
   "on": [
    "o3",
    "o6"
   ],
   "show": [
    "o3",
    "o6"
   ]
  },
  {
   "t": "A: set the head and start the pump",
   "x": "Start the pump and set the constant head with the head slider.",
   "on": [
    "cpump",
    "chs"
   ],
   "show": [
    "cpump"
   ]
  },
  {
   "t": "A: collect and time",
   "x": "Press <b>Start collection</b>, then stop it. Volume V, time t and Cd = V / ( t A √(2 g h) ) are added to the table.",
   "on": [
    "cstart",
    "cstop"
   ],
   "show": [
    "cstart"
   ]
  },
  {
   "t": "B: fill and drain",
   "x": "Press 1 · Fill to h₁, 2 · Close inlet, then 3 · Start drainage and stop at the chosen final head h₂.",
   "on": [
    "vfill",
    "vclose",
    "vstart"
   ],
   "show": [
    "vstart"
   ]
  },
  {
   "t": "B: record",
   "x": "Press <b>Record reading</b>. Cd = ( A<sub>t</sub> / A ) √( 2 / g ) ( √h₁ − √h₂ ) / t is calculated.",
   "on": [
    "vrec"
   ],
   "show": [
    "vrec"
   ]
  },
  {
   "t": "Compare with the report",
   "x": "Use the graphs and the report data set to compare Cd and the theory.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is the difference between constant-head and varying-head experiments?",
   "In the constant-head test the discharge is measured by volume and time at a fixed h. In the varying-head test the time for the head to fall from h₁ to h₂ is measured."
  ],
  [
   "What is the formula for Cd in the varying-head test?",
   "Cd = ( 2 A<sub>t</sub> / ( A √(2 g) ) ) ( √h₁ − √h₂ ) / t, from integrating A<sub>t</sub> dh/dt = − Cd A √(2 g h)."
  ],
  [
   "Why is h measured to the centre of the orifice?",
   "The head that drives the flow is the height of the water surface above the orifice axis."
  ],
  [
   "Which tests gives a more precise Cd?",
   "Both work; the varying-head test needs only time readings, but the constant-head test uses a directly measured volume."
  ],
  [
   "Why does the head fall faster when it is high?",
   "The outflow is proportional to √h, so the head falls fastest at the beginning of the drainage."
  ],
  [
   "How does the orifice size affect Cd?",
   "Smaller orifices have a larger relative effect of viscosity and edge shape, so Cd changes slightly."
  ]
 ],
 "extra": {}
};
