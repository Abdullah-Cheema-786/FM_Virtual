/* Guide steps, instruments and viva questions for the workspace layout (experiment 01). */
window.WS_CFG={
 "ins": [
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Start",
     "bts",
     "go"
    ],
    [
     "Stop",
     "btp"
    ],
    [
     "Reset",
     "brst"
    ]
   ],
   "src": "hT"
  },
  {
   "type": "cyl",
   "title": "Measuring tank (sight tube)",
   "src": "hV",
   "max": 6,
   "step": 0.5,
   "unit": "L",
   "dec": 3,
   "btns": [
    [
     "@",
     "bdump"
    ]
   ]
  },
  {
   "type": "dial",
   "title": "Flow rate Q = V / t",
   "src": "hQ",
   "max": 0.6,
   "unit": "L/s",
   "dec": 3
  },
  {
   "type": "toggles",
   "title": "Pump and collection",
   "btns": [
    [
     "Start pump",
     "bpon",
     "go"
    ],
    [
     "Stop pump",
     "bpoff"
    ],
    [
     "Auto collect",
     "bauto"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Start the pump",
   "x": "Press <b>Start pump</b>. Water now circulates from the sump through the flow control valve and nozzle into the measuring tank.",
   "on": [
    "bpon"
   ],
   "show": [
    "bpon"
   ]
  },
  {
   "t": "Set the flow",
   "x": "Use the <b>flow valve</b> and <b>pump speed</b> sliders until a steady stream falls into the tank. A larger opening gives a larger flow rate.",
   "on": [
    "sv",
    "sn"
   ],
   "show": [
    "sv"
   ]
  },
  {
   "t": "Close the dump valve",
   "x": "The tank can only fill when the <b>dump valve is closed</b>. If the button says “open”, press it once.",
   "on": [
    "bdump"
   ],
   "show": [
    "bdump"
   ]
  },
  {
   "t": "Choose the volume to collect",
   "x": "Type the volume you want to collect in litres (the report used 5 L).",
   "on": [
    "tgt"
   ],
   "show": [
    "tgt"
   ]
  },
  {
   "t": "Time the collection",
   "x": "Press <b>Start timer</b> (or <b>Auto collect</b> to let the bench do it) and watch the stopwatch and the tank level.",
   "on": [
    "bts",
    "bauto"
   ],
   "show": [
    "bts",
    "bauto"
   ]
  },
  {
   "t": "Stop at the target volume",
   "x": "Press <b>Stop timer</b> when the level reaches the target volume. With Auto collect the timer stops itself.",
   "on": [
    "btp"
   ],
   "show": [
    "btp"
   ]
  },
  {
   "t": "Read the result",
   "x": "The reading is added to the table: volume V, time t and the flow rate Q = V / t. Compare it with the reported value.",
   "show": [
    "thA"
   ]
  },
  {
   "t": "Repeat five times",
   "x": "Change the flow slightly and repeat. Then look at the graphs: Q for every trial and the average Q.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What does a hydraulic bench measure?",
   "The volumetric flow rate of water, by collecting a known volume in the measuring tank and timing it: Q = V / t."
  ],
  [
   "Why must the dump valve be closed during a collection?",
   "Otherwise the water leaves the tank while it is being measured and the volume and the time no longer belong together."
  ],
  [
   "How is Q related to velocity?",
   "Q = A v, so the mean velocity in a pipe of area A = π D² / 4 is v = Q / A."
  ],
  [
   "Why do you repeat the collection several times?",
   "To see the random variation of the readings and to use the mean value, which is more reliable than a single timing."
  ],
  [
   "What is the main source of error in the timing?",
   "Starting and stopping the stopwatch by hand (reaction time of about 0.2 s). It is smaller for a longer collection time."
  ],
  [
   "Why does the reported Q differ slightly from V / t?",
   "The report gives Q to two significant figures and some values are truncated instead of rounded; V / t is the exact value."
  ]
 ],
 "extra": {
  "samp": "<p><b>Trial 1 (report: V = 0.005 m³, t = 11.85 s)</b></p><span class=\"eq\">Q = V / t = 0.005 / 11.85 = 4.219×10⁻⁴ m³/s = 0.4219 L/s = 25.3 L/min</span><span class=\"eq\">Mean of the five trials: Q̄ = ( 4.219 + 4.303 + 4.472 + 4.669 + 3.900 ) ×10⁻⁴ / 5 = 4.313×10⁻⁴ m³/s</span><span class=\"eq\">Spread: ( Q<sub>max</sub> − Q<sub>min</sub> ) / Q̄ = ( 4.669 − 3.900 ) / 4.313 = 17.8 %</span><p><b>Velocity in a pipe</b> (diameter assumed, editable): for D = 20 mm, A = π D² / 4 = 3.142×10⁻⁴ m², v = Q / A = 4.219×10⁻⁴ / 3.142×10⁻⁴ = 1.343 m/s.</p>",
  "disc": "<p>The five collections of 5 L took 10.71 to 12.82 s, so the flow rate varied from 3.90 to 4.67 ×10⁻⁴ m³/s about the mean of 4.31×10⁻⁴ m³/s. Trial 5 (12.82 s) is the lowest and trial 4 (10.71 s) the highest flow; with the same volume collected, the flow rate is inversely proportional to the time. The variation comes from the position of the flow control valve and from the timing by hand. The flow rates printed in the report agree with V / t within the rounding of two figures; trials 3 and 4 are lower than V / t by more than rounding (they look truncated), which is flagged in the data notes. The average printed in the report (4.3127×10⁻⁴ m³/s) is the mean of V / t.</p>",
  "concl": "<p>The volumetric method gives the flow rate of the bench directly from a measured volume and time. The mean flow rate of the five trials is 4.31×10⁻⁴ m³/s (0.431 L/s). The method needs no calibration of an instrument but depends on accurate timing, so the collection time should be long compared with the reaction time of the operator.</p>",
  "prec": "<ul><li>Level the bench and make sure the tank is empty and the dump valve is closed before every timing.</li><li>Start and stop the stopwatch exactly when the level passes the marks of the sight tube.</li><li>Let the flow become steady before the timing starts.</li><li>Collect a volume large enough that the timing error is small compared with the time.</li><li>The pipe or nozzle diameter is not given in the report; the value in the parameter table is assumed and only affects the velocity.</li></ul>"
 }
};
