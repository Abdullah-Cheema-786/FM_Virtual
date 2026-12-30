/* Guide steps, instruments and viva questions for the workspace layout (experiment 06). */
window.WS_CFG={
 "ins": [
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Start",
     "cstart",
     "go"
    ],
    [
     "Stop",
     "cstop"
    ],
    [
     "Dump",
     "cdump"
    ]
   ],
   "src": "hT"
  },
  {
   "type": "dial",
   "title": "Force of the jet (momentum)",
   "src": "hF",
   "max": 2,
   "unit": "N",
   "dec": 3
  },
  {
   "type": "dial",
   "title": "Jet velocity",
   "src": "hV",
   "max": 15,
   "unit": "m/s",
   "dec": 2
  },
  {
   "type": "digital",
   "title": "Flow rate Q",
   "src": "hQ"
  },
  {
   "type": "digital",
   "title": "Force from the masses, m g Lw / Lj",
   "src": "hE"
  },
  {
   "type": "toggles",
   "title": "Vane, balance and trial",
   "btns": [
    [
     "Flat plate",
     "vf"
    ],
    [
     "Curved vane",
     "vc"
    ],
    [
     "Deflector",
     "vd"
    ],
    [
     "Balance the lever",
     "bbal"
    ],
    [
     "Remove masses",
     "bm0"
    ],
    [
     "Record trial",
     "brec",
     "go"
    ],
    [
     "@",
     "cpump"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Start the pump",
   "x": "Press the pump button to supply water to the nozzle.",
   "on": [
    "cpump"
   ],
   "show": [
    "cpump"
   ]
  },
  {
   "t": "Choose the vane",
   "x": "Select the flat plate, the curved vane or the deflector. The angle of deflection changes the force.",
   "on": [
    "vf",
    "vc",
    "vd"
   ],
   "show": [
    "vf",
    "vc",
    "vd"
   ]
  },
  {
   "t": "Set the flow",
   "x": "Use the flow slider (or type Q) to set the jet. Read the velocity V = Q / A on the dial.",
   "on": [
    "cvs",
    "qIn"
   ],
   "show": [
    "cvs"
   ]
  },
  {
   "t": "Balance the jet force",
   "x": "Add balancing mass on the lever until it is level (or press <b>Balance the lever</b>). The force from the masses equals the jet force.",
   "on": [
    "msl",
    "bbal"
   ],
   "show": [
    "bbal",
    "msl"
   ]
  },
  {
   "t": "Time a collection",
   "x": "Collect a volume in the tank and time it with the stopwatch to find Q = V / t.",
   "on": [
    "cstart",
    "cstop"
   ],
   "show": [
    "cstart"
   ]
  },
  {
   "t": "Record the trial",
   "x": "Press <b>Record trial</b>: V, t, Q, jet velocity, mass and the forces are added to the table.",
   "on": [
    "brec"
   ],
   "show": [
    "brec"
   ]
  },
  {
   "t": "Repeat and plot",
   "x": "Repeat for 5 flow rates and read the graph of force against velocity squared.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "State the momentum equation used for the jet.",
   "F = ρ Q ( v<sub>in</sub> − v<sub>out,x</sub> ), the rate of change of momentum of the jet; for a flat plate F = ρ Q v, for a 180° vane F = 2 ρ Q v."
  ],
  [
   "Why does the curved vane give a larger force?",
   "The jet leaves with a velocity component opposite to the entry, so the change of momentum is larger (up to twice that of the flat plate)."
  ],
  [
   "How is the jet force measured?",
   "By balancing the moment of the jet force with a mass on a lever: F L<sub>j</sub> = m g L<sub>w</sub>."
  ],
  [
   "What does the plot of F against v² show?",
   "A straight line, because F = ρ A v² ( 1 − cos θ ) is proportional to v²."
  ],
  [
   "Why is the measured force often lower than the theory?",
   "Friction on the vane, the weight of the water and the speed of the jet leaving the vane are smaller than assumed."
  ],
  [
   "How is the jet velocity found?",
   "From the flow rate and the nozzle area, v = Q / A, with Q = V / t."
  ]
 ],
 "extra": {}
};
