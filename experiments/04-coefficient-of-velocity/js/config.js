/* Guide steps, instruments and viva questions for the workspace layout (experiment 04). */
window.WS_CFG={
 "ins": [
  {
   "type": "stopwatch",
   "title": "Stopwatch",
   "btns": [
    [
     "Start",
     "sw1",
     "go"
    ],
    [
     "Stop",
     "sw2"
    ],
    [
     "Reset",
     "sw3"
    ]
   ],
   "src": "hT"
  },
  {
   "type": "scale",
   "title": "Head h above the orifice",
   "src": "hH",
   "max": 500,
   "step": 50,
   "unit": "mm",
   "dec": 1
  },
  {
   "type": "cyl",
   "title": "Collection tank",
   "src": "hV",
   "max": 10,
   "step": 1,
   "unit": "L",
   "dec": 2,
   "btns": [
    [
     "Empty",
     "bemp"
    ]
   ]
  },
  {
   "type": "digital",
   "title": "Needle board (x, y)",
   "src": "hC",
   "sub": "Click the board in the 3D view to place the probe"
  },
  {
   "type": "toggles",
   "title": "Jet, needles and readings",
   "btns": [
    [
     "@",
     "bjet"
    ],
    [
     "@",
     "bsup"
    ],
    [
     "Set needles to the jet",
     "bal"
    ],
    [
     "Record needle readings",
     "brec",
     "go"
    ],
    [
     "Record 5 heads",
     "bser"
    ]
   ]
  }
 ],
 "guide": [
  {
   "t": "Set the orifice",
   "x": "Check the orifice diameter d and the diameter of the vena contracta d<sub>c</sub> (editable boxes).",
   "on": [
    "dIn",
    "dcIn"
   ],
   "show": [
    "dIn",
    "dcIn"
   ]
  },
  {
   "t": "Set the head",
   "x": "Use the head slider to choose h, the water level above the centre of the orifice.",
   "on": [
    "hs"
   ],
   "show": [
    "hs"
   ]
  },
  {
   "t": "Let the jet flow",
   "x": "Make sure the orifice and the water supply are open. The jet leaves horizontally and falls in a parabola.",
   "on": [
    "bjet",
    "bsup"
   ],
   "show": [
    "bjet",
    "bsup"
   ]
  },
  {
   "t": "Place the measuring needles",
   "x": "Move the probe along the board (slider) and press <b>Set needles to the jet</b> so that the needle touches the jet.",
   "on": [
    "pxs",
    "bal"
   ],
   "show": [
    "pxs",
    "bal"
   ]
  },
  {
   "t": "Record x and y",
   "x": "Press <b>Record needle readings</b>. The table stores h, x (horizontal distance from the vena contracta) and y (vertical drop).",
   "on": [
    "brec"
   ],
   "show": [
    "brec"
   ]
  },
  {
   "t": "Repeat for 5 heads",
   "x": "Use <b>Record 5 heads</b> or change h by hand and repeat, so that the graph of x against √(y h) has several points.",
   "on": [
    "bser"
   ],
   "show": [
    "bser"
   ]
  },
  {
   "t": "Read Cv",
   "x": "The table calculates v = x √( g / 2y ), v<sub>th</sub> = √( 2 g h ) and C<sub>v</sub> = v / v<sub>th</sub>, and Cd = Cc × Cv.",
   "show": [
    "thA"
   ]
  }
 ],
 "viva": [
  [
   "What is the coefficient of velocity?",
   "Cv = actual velocity / theoretical velocity at the vena contracta, Cv = v / √( 2 g h ). It is slightly below 1."
  ],
  [
   "How do you find the actual velocity from the jet?",
   "Horizontal motion x = v t and vertical fall y = g t² / 2 give v = x √( g / 2y )."
  ],
  [
   "How is Cv different from Cc and Cd?",
   "Cc = A<sub>c</sub> / A (contraction of the area), Cv (loss of velocity), and Cd = Cc × Cv (discharge)."
  ],
  [
   "What is the vena contracta?",
   "The section of the jet where it is narrowest, about half a diameter downstream of the orifice, where the streamlines are parallel and the pressure is atmospheric."
  ],
  [
   "Why is Cv less than 1?",
   "Friction between the water and the orifice edge and viscosity reduce the velocity below the ideal √( 2 g h )."
  ],
  [
   "Why must the jet be horizontal at the orifice?",
   "So that the vertical velocity is zero at the start and y = g t² / 2 holds, with x measured from the vena contracta."
  ]
 ],
 "extra": {
  "samp": "<p><b>Coefficient of contraction from the report (orifice d = 12 mm, vena contracta d<sub>c</sub> = 11.4 mm)</b></p><span class=\"eq\">C<sub>c</sub> = ( d<sub>c</sub> / d )² = ( 11.4 / 12 )² = 0.9025    (report: 0.902)</span><span class=\"eq\">( 11.5 / 12 )² = 0.9184    (report 0.908);   ( 11.6 / 12 )² = 0.9344    (report 0.934)</span><p><b>Worked example for the method (illustrative numbers, not report data): h = 0.300 m, x = 0.475 m, y = 0.200 m</b></p><span class=\"eq\">v = x √( g / 2y ) = 0.475 × √( 9.81 / 0.4 ) = 2.352 m/s</span><span class=\"eq\">v<sub>th</sub> = √( 2 g h ) = √( 2 × 9.81 × 0.300 ) = 2.426 m/s</span><span class=\"eq\">C<sub>v</sub> = v / v<sub>th</sub> = 2.352 / 2.426 = 0.969,    C<sub>d</sub> = C<sub>c</sub> C<sub>v</sub> = 0.9025 × 0.969 = 0.875</span><p>The report gives no head, x or y readings; they are entered by the student (or recorded from the bench) and then calculated in the same way.</p>",
  "disc": "<p>The report gives the orifice diameter (12 mm), the diameters of the jet at the vena contracta (11.4, 11.5 and 11.6 mm) and the coefficients 0.902, 0.908 and 0.934. The values 0.902 and 0.934 are the coefficient of contraction (d<sub>c</sub> / d)²; for the middle reading the calculation gives 0.918, not 0.908. The report does not record the heads or the coordinates of the jet, so the coefficient of velocity cannot be calculated from the report and these cells are left blank. For a sharp-edged orifice the coefficient of contraction is usually 0.61 to 0.65, so the high values suggest that the jet diameter was measured close to the plane of the orifice rather than at the vena contracta. With the virtual bench the student records h, x and y and the table calculates C<sub>v</sub> (about 0.97 for the bench model) and C<sub>d</sub>.</p>",
  "concl": "<p>The coefficient of velocity is found from the trajectory of the jet, not from diameters: C<sub>v</sub> = x / ( 2 √( y h ) ). It is close to 0.97 for a sharp-edged orifice. The coefficient of contraction follows from the diameters of the jet and of the orifice, and the coefficient of discharge is their product.</p>",
  "prec": "<ul><li>Keep the head constant (overflow arrangement) while the needles are set.</li><li>Measure x from the vena contracta, not from the plate; y is the drop below the axis of the jet at the orifice.</li><li>Avoid very small drops: a reading error of 1 mm is a large fraction of y.</li><li>Do not calculate C<sub>v</sub> from the diameters.</li></ul>"
 }
};
