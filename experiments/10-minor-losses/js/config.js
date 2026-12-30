/* Guide steps, instruments and viva questions for the workspace layout (experiment 10). */
window.WS_CFG={
 "ins": [
  {
   "type": "scale",
   "title": "Head loss Δh across the fitting",
   "src": "hH",
   "max": 0.5,
   "step": 0.05,
   "unit": "m",
   "dec": 3
  },
  {
   "type": "dial",
   "title": "Flow rate",
   "src": "hQ",
   "max": 30,
   "unit": "L/min",
   "dec": 2
  },
  {
   "type": "dial",
   "title": "Reynolds number Re",
   "src": "hRe",
   "max": 20000,
   "unit": "",
   "dec": 0
  },
  {
   "type": "digital",
   "title": "Loss factor K | velocity",
   "src": "hK+hV"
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
   "title": "Pump",
   "btns": [
    [
     "@",
     "bpump",
     "go"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Choose the fitting",
   "x": "Set the fitting under test (bend, elbow, enlargement or contraction) with its dimensions.",
   "on": [
    "iD",
    "iAng",
    "iRb"
   ],
   "show": [
    "iD",
    "iAng",
    "iRb"
   ]
  },
  {
   "t": "Start the pump",
   "x": "Water flows through the pipe and the fitting.",
   "on": [
    "bpump"
   ],
   "show": [
    "bpump"
   ]
  },
  {
   "t": "Set the flow rate",
   "x": "Use the flow slider or type Q. The velocity v = Q / A and the loss increase.",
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
   "t": "Read the manometer",
   "x": "The difference of the water levels before and after the fitting gives the head loss Δh.",
   "on": [
    "msl"
   ]
  },
  {
   "t": "Time a collection",
   "x": "Press <b>Collect</b> and time the volume to find Q = V / t.",
   "on": [
    "bcol"
   ],
   "show": [
    "bcol"
   ]
  },
  {
   "t": "Record the reading",
   "x": "Press <b>Record reading</b>: the loss factor K = Δh / ( v² / 2g ) is calculated.",
   "on": [
    "bcrec"
   ],
   "show": [
    "bcrec"
   ]
  },
  {
   "t": "Repeat and compare",
   "x": "Repeat at several flow rates; K should be nearly constant. Compare with the theory in the graphs.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is a minor loss?",
   "A head loss caused by a fitting (bend, valve, enlargement, contraction); it is small compared with the friction loss in a long pipe."
  ],
  [
   "How is it expressed?",
   "h<sub>L</sub> = K v² / 2g, with the loss factor K that depends on the fitting."
  ],
  [
   "Why does a sudden enlargement lose energy?",
   "The jet from the small pipe spreads into the large one and the eddies dissipate energy: h<sub>L</sub> = ( v<sub>1</sub> − v<sub>2</sub> )² / 2g (Borda–Carnot)."
  ],
  [
   "Why is the manometer difference not equal to the loss?",
   "The pressure also changes with the velocity head; the loss is found from the difference of total head."
  ],
  [
   "Does K depend on the flow rate?",
   "For fully turbulent flow K is nearly constant; at low Re it is higher."
  ],
  [
   "How are the losses used in design?",
   "They are added to the friction losses to find the total head needed from the pump."
  ]
 ],
 "extra": {}
};
