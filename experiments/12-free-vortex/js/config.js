/* Guide steps, instruments and viva questions for the workspace layout (experiment 12). */
window.WS_CFG={
 "ins": [
  {
   "type": "dial",
   "title": "Vortex strength C",
   "src": "hC",
   "max": 0.1,
   "unit": "m²/s",
   "dec": 4
  },
  {
   "type": "scale",
   "title": "Water level H",
   "src": "hH",
   "max": 250,
   "step": 25,
   "unit": "mm",
   "dec": 0
  },
  {
   "type": "digital",
   "title": "Outflow | depression at the axis",
   "src": "hQo+hZ"
  },
  {
   "type": "digital",
   "title": "Core radius r<sub>c</sub>",
   "src": "hRc"
  },
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Start",
     "bCnt",
     "go"
    ],
    [
     "Reset",
     "bCntR"
    ],
    [
     "Pitot reading",
     "bRecP"
    ],
    [
     "Needle depths",
     "bRecN"
    ]
   ],
   "src": "runtag"
  },
  {
   "type": "toggles",
   "title": "Supply, outlet and swirl",
   "btns": [
    [
     "@",
     "bPump",
     "go"
    ],
    [
     "@",
     "bOut"
    ],
    [
     "@",
     "bRot"
    ],
    [
     "Reach the steady level",
     "bSteady"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Start the supply",
   "x": "Press the water supply button: water enters through the perforated cylinder and leaves through the central outlet.",
   "on": [
    "bPump"
   ],
   "show": [
    "bPump"
   ]
  },
  {
   "t": "Choose the outlet",
   "x": "Select the 8, 16 or 24 mm outlet and open the outlet valve.",
   "on": [
    "ob8",
    "ob16",
    "ob24",
    "bOut"
   ],
   "show": [
    "ob8",
    "ob16",
    "ob24",
    "bOut"
   ]
  },
  {
   "t": "Give the water a swirl",
   "x": "Turn the tank slowly (swirl). A free vortex forms with the surface depressed at the centre.",
   "on": [
    "bRot",
    "rpmSl",
    "iRpm"
   ],
   "show": [
    "bRot",
    "rpmSl"
   ]
  },
  {
   "t": "Reach the steady level",
   "x": "Press <b>Reach the steady level</b> so that the level no longer changes.",
   "on": [
    "bSteady"
   ],
   "show": [
    "bSteady"
   ]
  },
  {
   "t": "Measure with the Pitot tube",
   "x": "Move the Pitot tube to a radius (slider) and press <b>Pitot reading</b>: v = √( 2 g h ) and k = v r are calculated.",
   "on": [
    "pSl",
    "bRecP"
   ],
   "show": [
    "bRecP"
   ]
  },
  {
   "t": "Read the needle depths",
   "x": "Press <b>Needle depths</b> to record the surface depth at the six needles.",
   "on": [
    "bRecN"
   ],
   "show": [
    "bRecN"
   ]
  },
  {
   "t": "Check the free-vortex law",
   "x": "k = v r should be constant; the graphs compare the measured values with C / r.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is a free vortex?",
   "A swirling flow without driving torque: v = C / r, irrotational, with constant angular momentum."
  ],
  [
   "How does the velocity change with the radius?",
   "It increases towards the centre in proportion to 1 / r."
  ],
  [
   "What is the shape of the free surface?",
   "z = z<sub>p</sub> − ( C² / 2g ) ( 1 / r² − 1 / r<sub>p</sub>² ); steep near the axis."
  ],
  [
   "How is the velocity measured?",
   "With a Pitot tube: v = √( 2 g h ), where h is the Pitot head."
  ],
  [
   "Why does the law fail near the axis?",
   "Viscosity makes the core rotate like a solid body, so the speed cannot be infinite."
  ],
  [
   "What is the difference from the forced vortex?",
   "A free vortex is not driven: its speed falls with the radius; the forced vortex rotates as a solid body."
  ]
 ],
 "extra": {}
};
