/* Guide steps, instruments and viva questions for the workspace layout (experiment 03). */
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
   "title": "Measuring cylinder",
   "src": "hV",
   "max": 300,
   "step": 25,
   "unit": "mL",
   "dec": 0,
   "btns": [
    [
     "Empty",
     "bemp"
    ]
   ]
  },
  {
   "type": "scale",
   "title": "Water level in the tank, head h",
   "src": "hH",
   "max": 450,
   "step": 50,
   "unit": "mm",
   "dec": 0
  },
  {
   "type": "toggles",
   "title": "Orifice plate and water supply",
   "btns": [
    [
     "3 mm",
     "o3"
    ],
    [
     "6 mm",
     "o6"
    ],
    [
     "Start flow",
     "bstart",
     "go"
    ],
    [
     "Stop flow",
     "bstop"
    ],
    [
     "@",
     "bsup"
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
   "t": "Choose the orifice plate",
   "x": "Select the <b>3 mm</b> or the <b>6 mm</b> plate. The plate in the tank changes and so does the area A = π d² / 4.",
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
   "t": "Set the head",
   "x": "Move the <b>head slider</b> to the water level above the orifice (the report used 0.26 to 0.39 m). Read the level on the scale.",
   "on": [
    "hs"
   ],
   "show": [
    "hs"
   ]
  },
  {
   "t": "Start the water flow",
   "x": "Press <b>Start flow</b>. A jet leaves the orifice and falls into the collection tank.",
   "on": [
    "bstart"
   ],
   "show": [
    "bstart"
   ]
  },
  {
   "t": "Set the collection time",
   "x": "The report collects for 20 s (3 mm) and 10 s (6 mm). Enter the time or volume in the boxes.",
   "on": [
    "stopT",
    "stopV"
   ],
   "show": [
    "stopT",
    "stopV"
   ]
  },
  {
   "t": "Time the collection",
   "x": "Press <b>Start stopwatch</b>; stop it with <b>Stop stopwatch</b>. Read the volume in the cylinder.",
   "on": [
    "bts",
    "btp"
   ],
   "show": [
    "bts",
    "btp"
   ]
  },
  {
   "t": "Read Cd",
   "x": "The table gives the actual discharge Q = V / t, the theoretical discharge A √(2 g h) and the coefficient of discharge Cd = Q / Qth.",
   "show": [
    "thA"
   ]
  },
  {
   "t": "Repeat at five heads",
   "x": "Change the head, repeat, and do the same with the other orifice. Then compare the two orifices in the graphs.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is the coefficient of discharge?",
   "Cd = actual discharge / theoretical discharge. It is always smaller than 1 because of the contraction of the jet and the friction."
  ],
  [
   "What is the theoretical discharge?",
   "Q = A √( 2 g h ), from Bernoulli’s equation for the frictionless jet leaving the orifice with v = √( 2 g h )."
  ],
  [
   "Why is the actual discharge smaller?",
   "The jet contracts to the vena contracta (smaller area than the orifice) and viscosity reduces the velocity."
  ],
  [
   "Why does Q increase with the head?",
   "Q is proportional to √h: a larger head gives a higher jet velocity."
  ],
  [
   "What graph gives Cd directly?",
   "A plot of Q against √h is a straight line through the origin whose slope is Cd A √(2 g)."
  ],
  [
   "Why is Cd of the 3 mm orifice different from the 6 mm one?",
   "Viscous effects and surface tension are relatively more important for the smaller opening, and the readings carry larger relative errors."
  ]
 ],
 "extra": {
  "samp": "<p><b>3 mm orifice, trial 1 (h = 0.263 m, V = 0.000225 m³, t = 20 s)</b></p><span class=\"eq\">A = π d² / 4 = π × 0.003² / 4 = 7.069×10⁻⁶ m²</span><span class=\"eq\">Q<sub>th</sub> = A √( 2 g h ) = 7.069×10⁻⁶ × √( 2 × 9.81 × 0.263 ) = 16.06×10⁻⁶ m³/s</span><span class=\"eq\">Q<sub>actual</sub> = V / t = 0.000225 / 20 = 11.25×10⁻⁶ m³/s</span><span class=\"eq\">C<sub>d</sub> = Q<sub>actual</sub> / Q<sub>th</sub> = 11.25 / 16.06 = 0.701</span><p><b>6 mm orifice, trial 1 (h = 0.260 m, V = 0.00044 m³, t = 10 s)</b></p><span class=\"eq\">A = 2.827×10⁻⁵ m²,   Q<sub>th</sub> = 63.86×10⁻⁶ m³/s,   Q = 44.0×10⁻⁶ m³/s,   C<sub>d</sub> = 0.689</span><p>Mean C<sub>d</sub> from the five report trials: 0.709 for the 3 mm orifice and 0.682 for the 6 mm orifice.</p>",
  "disc": "<p>For both orifices the discharge increases with the head, as Q ∝ √h. From the report readings the coefficient of discharge is 0.701 to 0.724 (mean 0.709) for the 3 mm orifice and 0.659 to 0.703 (mean 0.682) for the 6 mm orifice. Both values are in the range expected for a small sharp-edged orifice (0.60 to 0.75), and the small orifice has the slightly larger coefficient. The variation between trials comes from the reading of the volume in the cylinder (±5 mL is about 2 % of the 3 mm volume) and of the head, and from the timing. The table shows the values calculated from V, t and h next to the values printed in the report.</p>",
  "concl": "<p>The coefficient of discharge of the orifices is below 1: about 0.71 for the 3 mm orifice and 0.68 for the 6 mm orifice. The actual discharge is therefore 68 to 71 % of the theoretical discharge. The result is nearly independent of the head in the range tested, which confirms that Q is proportional to √h.</p>",
  "prec": "<ul><li>Wait until the head is steady before the collection and read it at eye level.</li><li>Keep the orifice plate clean and the edge sharp; a damaged edge changes Cd.</li><li>Read the volume at the bottom of the meniscus.</li><li>Use a collection time long enough for a volume that can be read to a small fraction of itself.</li><li>The jet must fall freely into the collection tank without touching the edge.</li></ul>"
 }
};
