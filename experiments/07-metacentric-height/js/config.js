/* Guide steps, instruments and viva questions for the workspace layout (experiment 07). */
window.WS_CFG={
 "ins": [
  {
   "type": "dial",
   "title": "Angle of heel θ (plumb-line scale)",
   "src": "hA",
   "min": -20,
   "max": 20,
   "unit": "°",
   "dec": 2
  },
  {
   "type": "scale",
   "title": "Position of the sliding weight x",
   "src": "hX",
   "max": 100,
   "step": 10,
   "unit": "mm",
   "dec": 1
  },
  {
   "type": "digital",
   "title": "GM, theory | from the reading",
   "src": "hG+hE",
   "full": true
  },
  {
   "type": "digital",
   "title": "Condition of the body",
   "src": "hS"
  },
  {
   "type": "toggles",
   "title": "Sliding weight",
   "btns": [
    [
     "Return the weight to the centre",
     "bctr"
    ],
    [
     "Record reading",
     "brec",
     "go"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Check the floating body",
   "x": "The pontoon floats with its centre of gravity G at a given height. Its dimensions and mass can be edited.",
   "on": [
    "iL",
    "ib",
    "iH",
    "im"
   ],
   "show": [
    "iL",
    "ib"
   ]
  },
  {
   "t": "Move the sliding weight",
   "x": "Slide the weight to the side with the slider (or type x). The body heels until the moments balance.",
   "on": [
    "xsl",
    "xIn"
   ],
   "show": [
    "xsl",
    "xIn"
   ]
  },
  {
   "t": "Wait for equilibrium",
   "x": "The run time restarts when the weight moves and stops when the body is at rest.",
   "on": [
    "xsl"
   ]
  },
  {
   "t": "Read the angle",
   "x": "Read the angle of heel θ on the plumb-line scale in the instrument panel.",
   "show": [
    "insGrid"
   ]
  },
  {
   "t": "Record the reading",
   "x": "Press <b>Record reading</b>. GM = P x / ( W tan θ ) is calculated for this position.",
   "on": [
    "brec"
   ],
   "show": [
    "brec"
   ]
  },
  {
   "t": "Repeat for five positions",
   "x": "Move the weight further each time (15, 30, 45, 60, 75 mm) and record each reading.",
   "on": [
    "xsl"
   ]
  },
  {
   "t": "Compare with theory",
   "x": "The theoretical GM = I / V − BG is shown beside the experimental value in the table and graphs.",
   "show": [
    "tabs"
   ]
  }
 ],
 "viva": [
  [
   "What is the metacentre?",
   "The point where the line of action of the buoyancy force cuts the axis of the body when it is slightly heeled."
  ],
  [
   "What is the condition of stability?",
   "The metacentre must lie above the centre of gravity: GM &gt; 0."
  ],
  [
   "How is GM found in the experiment?",
   "GM = P x / ( W tan θ ), with the weight P moved a distance x, the total weight W and the angle of heel θ."
  ],
  [
   "What is the theoretical metacentric height?",
   "GM = I / V − BG, with I the second moment of the waterline area, V the displaced volume and BG the distance from the centre of buoyancy to G."
  ],
  [
   "Why is the angle small in the experiment?",
   "The formula assumes small angles; for large angles the metacentre moves and the formula is no longer valid."
  ],
  [
   "What happens if the sliding weight is raised?",
   "G rises, GM falls, and the body heels more for the same shift; above a certain height it is unstable."
  ]
 ],
 "extra": {}
};
