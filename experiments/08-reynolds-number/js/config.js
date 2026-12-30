/* Guide steps, instruments and viva questions for the workspace layout (experiment 08). */
window.WS_CFG={
 "ins": [
  {
   "type": "dial",
   "title": "Reynolds number Re",
   "src": "hRe",
   "max": 8000,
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
   ],
   "sub": "green laminar · amber transitional · red turbulent"
  },
  {
   "type": "digital",
   "title": "Flow rate | velocity",
   "src": "hQ+hV"
  },
  {
   "type": "digital",
   "title": "Flow | dye dispersion",
   "src": "hS+hM"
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
   "title": "Pump, dye and flow regime",
   "btns": [
    [
     "@",
     "bpump",
     "go"
    ],
    [
     "@",
     "bdye"
    ],
    [
     "Refill dye",
     "bfill"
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
   "x": "Water flows from the constant-head tank through the glass tube.",
   "on": [
    "bpump"
   ],
   "show": [
    "bpump"
   ]
  },
  {
   "t": "Open the dye valve",
   "x": "Dye is injected through a needle on the axis of the tube. Open the dye valve.",
   "on": [
    "bdye"
   ],
   "show": [
    "bdye"
   ]
  },
  {
   "t": "Set a very small flow",
   "x": "Use the flow slider to give a small flow. Re is below 2300 and the dye forms a thin straight thread: <b>laminar</b> flow.",
   "on": [
    "qsl",
    "iQ"
   ],
   "show": [
    "qsl",
    "iQ"
   ]
  },
  {
   "t": "Increase the flow slowly",
   "x": "Near Re ≈ 2300 to 4000 the thread starts to wave and break up: <b>transitional</b> flow.",
   "on": [
    "qsl"
   ]
  },
  {
   "t": "Increase it further",
   "x": "Above Re ≈ 4000 the dye mixes across the tube: <b>turbulent</b> flow.",
   "on": [
    "qsl"
   ]
  },
  {
   "t": "Measure the flow rate",
   "x": "Press <b>Collect</b> and time the collection of a volume. Then Q = V / t, v = Q / A and Re = v D / ν.",
   "on": [
    "bcol"
   ],
   "show": [
    "bcol"
   ]
  },
  {
   "t": "Record the reading",
   "x": "Press <b>Record reading</b> and compare the regime you saw with the Re from the table and the graph.",
   "on": [
    "bcrec"
   ],
   "show": [
    "bcrec"
   ]
  }
 ],
 "viva": [
  [
   "What is the Reynolds number?",
   "Re = ρ v D / μ = v D / ν, the ratio of inertia forces to viscous forces."
  ],
  [
   "What are the usual limits for flow in a pipe?",
   "Laminar below about 2300, turbulent above about 4000, and transitional in between (guidelines, not sharp limits)."
  ],
  [
   "What did Osborne Reynolds observe?",
   "A thread of dye in a glass tube stays straight at low velocity and mixes across the tube at high velocity."
  ],
  [
   "How is the velocity found?",
   "From the flow rate by timed collection, v = Q / A with A = π D² / 4."
  ],
  [
   "Why does the temperature change Re?",
   "The viscosity of water falls as the temperature rises, so ν is smaller and Re larger at the same velocity."
  ],
  [
   "Why does a smooth entry matter?",
   "Disturbances at the entry make the flow turbulent at a lower Re; a calm entry delays the transition."
  ]
 ],
 "extra": {}
};
