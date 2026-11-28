/* Scales: Western scales and modes. One scale per line, in the same JSON form as before (name, category, ascending and descending notes, blue notes, sources, tuning, tori data).
   Add a scale by adding a line here; the order in this file is the order inside each menu group. */
SCALE_DATA.push(
/* Western + Modes - Scales and Modes */
{"name":"Major","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,4,5,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Minor Natural","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,3,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Minor Harmonic","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,3,5,7,8,11],"passing":[]},"descending":{"normal":[11,8,7,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Minor Melodic","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,3,5,7,9,11],"passing":[]},"descending":{"normal":[10,8,7,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Ionian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,4,5,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Dorian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,3,5,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Phrygian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,1,3,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,3,1,0],"passing":[]},"blue":[]},
{"name":"Lydian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,4,6,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,6,4,2,0],"passing":[]},"blue":[]},
{"name":"Mixolydian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,4,5,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Aeolian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,2,3,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Locrian","category":"Western + Modes - Scales and Modes","ascending":{"normal":[0,1,3,5,6,8,10],"passing":[]},"descending":{"normal":[10,8,6,5,3,1,0],"passing":[]},"blue":[]},
/* Western + Modes - Ionian modifications */
{"name":"Harmonic Major","category":"Western + Modes - Ionian modifications","ascending":{"normal":[0,2,4,5,7,8,11],"passing":[]},"descending":{"normal":[11,8,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Major-Minor","category":"Western + Modes - Ionian modifications","ascending":{"normal":[0,2,4,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Neapolitan Major","category":"Western + Modes - Ionian modifications","ascending":{"normal":[0,1,4,5,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,5,4,1,0],"passing":[]},"blue":[]},
/* Western + Modes - Dorian modifications */
{"name":"Ukrainian Dorian Mode","category":"Western + Modes - Dorian modifications","ascending":{"normal":[0,2,3,6,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,6,3,2,0],"passing":[]},"blue":[]},
{"name":"Neapolitan Dorian","category":"Western + Modes - Dorian modifications","ascending":{"normal":[0,1,3,5,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,5,3,1,0],"passing":[]},"blue":[]},
/* Western + Modes - Phrygian modifications */
{"name":"Seven-Tone Spanish Phrygian Mode","category":"Western + Modes - Phrygian modifications","ascending":{"normal":[0,1,4,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,4,1,0],"passing":[]},"blue":[]},
{"name":"Harmonic Phrygian","category":"Western + Modes - Phrygian modifications","ascending":{"normal":[0,1,3,5,7,8,11],"passing":[]},"descending":{"normal":[11,8,7,5,3,1,0],"passing":[]},"blue":[]},
{"name":"Phrygian Major","category":"Western + Modes - Phrygian modifications","ascending":{"normal":[0,1,3,5,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,5,3,1,0],"passing":[]},"blue":[]},
/* Western + Modes - Lydian modifications */
{"name":"Lydian Minor","category":"Western + Modes - Lydian modifications","ascending":{"normal":[0,2,4,6,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,6,4,2,0],"passing":[]},"blue":[]},
{"name":"Lydian Diminished","category":"Western + Modes - Lydian modifications","ascending":{"normal":[0,2,3,6,7,9,11],"passing":[]},"descending":{"normal":[11,9,7,6,3,2,0],"passing":[]},"blue":[]},
/* Western + Modes - Mixolydian modifications */
{"name":"Neapolitan Mixolydian","category":"Western + Modes - Mixolydian modifications","ascending":{"normal":[0,1,4,5,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,5,4,1,0],"passing":[]},"blue":[]},
{"name":"Mixolydian Flat Sixth","category":"Western + Modes - Mixolydian modifications","ascending":{"normal":[0,2,4,5,7,8,10],"passing":[]},"descending":{"normal":[10,8,7,5,4,2,0],"passing":[]},"blue":[]},
{"name":"Mixolydian Sharp Second","category":"Western + Modes - Mixolydian modifications","ascending":{"normal":[0,3,4,5,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,5,4,3,0],"passing":[]},"blue":[]},
/* Western + Modes - Locrian modifications */
{"name":"Minor Locrian","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,2,3,5,6,8,10],"passing":[]},"descending":{"normal":[10,8,6,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Locrian Minor","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,2,3,5,6,8,11],"passing":[]},"descending":{"normal":[11,8,6,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Super Locrian","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,1,3,4,6,8,10],"passing":[]},"descending":{"normal":[10,8,6,4,3,1,0],"passing":[]},"blue":[]},
{"name":"Ultra Locrian","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,1,3,4,6,8,9],"passing":[]},"descending":{"normal":[9,8,6,4,3,1,0],"passing":[]},"blue":[]},
{"name":"Doric Locrian","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,2,3,5,6,9,10],"passing":[]},"descending":{"normal":[10,9,6,5,3,2,0],"passing":[]},"blue":[]},
{"name":"Major Locrian","category":"Western + Modes - Locrian modifications","ascending":{"normal":[0,2,4,5,6,8,10],"passing":[]},"descending":{"normal":[10,8,6,5,4,2,0],"passing":[]},"blue":[]},
/* Western + Modes - Synthetic Scales */
{"name":"Acoustic","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,2,4,6,7,9,10],"passing":[]},"descending":{"normal":[10,9,7,6,4,2,0],"passing":[]},"blue":[]},
{"name":"Leading Whole-Tone","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,2,4,6,8,10,11],"passing":[]},"descending":{"normal":[11,10,8,6,4,2,0],"passing":[]},"blue":[]},
{"name":"Double Harmonic","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,1,4,5,7,8,11],"passing":[]},"descending":{"normal":[11,8,7,5,4,1,0],"passing":[]},"blue":[]},
{"name":"Oriental (Minor Third)","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,1,3,5,6,9,10],"passing":[]},"descending":{"normal":[10,9,6,5,3,1,0],"passing":[]},"blue":[],"source":"Stanley Jordan Chromatic System, stanleyjordan.com/MusicTheory/ChromaticSystem/chordTypesMainPages/013569A.html - listed there as m13b5b9 = oriental. The same name is also given to a set with a major third; see Oriental (Major Third)."},
{"name":"Oriental (Major Third)","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,1,4,5,6,9,10],"passing":[]},"descending":{"normal":[10,9,6,5,4,1,0],"passing":[]},"blue":[],"source":"Stanley Jordan Chromatic System, stanleyjordan.com/MusicTheory/ChromaticSystem/chordTypesMainPages/014569A.html - listed there as Oriental, Persian and Tsinganikos (alias 13b5b9). The same name is also given to a set with a minor third; see Oriental (Minor Third). Same notes as Persian (Natural Sixth, Flat Seventh)."},
{"name":"Persian (Natural Sixth, Flat Seventh)","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,1,4,5,6,9,10],"passing":[]},"descending":{"normal":[10,9,6,5,4,1,0],"passing":[]},"blue":[],"source":"Stanley Jordan Chromatic System, stanleyjordan.com/MusicTheory/ChromaticSystem/chordTypesMainPages/014569A.html - listed there as Oriental, Persian and Tsinganikos (alias 13b5b9). \"Persian\" is used for two different note sets; the other is Persian (Flat Sixth, Major Seventh). In Western theory catalogs the name \"Persian\" is applied to this set; no Iranian source for it as a scale was found, and Iranian music is organized by dastgah (see the Iran group)."},
{"name":"Persian (Flat Sixth, Major Seventh)","category":"Western + Modes - Synthetic Scales","ascending":{"normal":[0,1,4,5,6,8,11],"passing":[]},"descending":{"normal":[11,8,6,5,4,1,0],"passing":[]},"blue":[],"source":"Stanley Jordan Chromatic System, stanleyjordan.com/MusicTheory/ChromaticSystem/chordTypesMainPages/014568B.html - listed there as the Persian scale (M7b13#5b9#11). \"Persian\" is used for two different note sets; the other is Persian (Natural Sixth, Flat Seventh). In Western theory catalogs the name \"Persian\" is applied to this set; no Iranian source for it as a scale was found, and Iranian music is organized by dastgah (see the Iran group)."}
);
