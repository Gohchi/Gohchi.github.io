export default [
  {
    "id": "bb001",
    "title": "Walter Gustavo",
    "mood": ["tense", "isolated"],
    "visualTags": ["sunset", "orange", "desert"],
    "extraTags": ["two-characters"],
    "image":
      "./images/walter-gustavo.png"
  },
  {
    "id": "bb002",
    "title": "Walter in the Parking Lot",
    "mood": ["tense", "isolated"],
    "visualTags": ["daylight", "suburban", "muted-colors"],
    "extraTags": ["single-characters"],
    "image":
      "./images/breaking-bad012.png"
  },
  {
    "id": "bb003",
    "title": "Face to Face",
    "mood": ["tense", "intense"],
    "visualTags": ["close-up", "faces", "warm"],
    "extraTags": ["three-characters"],
    "image":
      "./images/breakingb.png"
  },
  {
    "id": "bb004",
    "title": "Jesse and Jane",
    "mood": ["melancholic", "romantic"],
    "visualTags": ["daylight", "courtyard", "autumn"],
    "extraTags": ["two-characters"],
    "image":
      "./images/jessejoy-jane.png"
  },
  {
    "id": "bb005",
    "title": "Mike by the River",
    "mood": ["melancholic", "isolated"],
    "visualTags": ["golden-hour", "grass", "green"],
    "extraTags": ["single-characters"],
    "image":
      "./images/mike.png"
  },
  {
    "id": "bb006",
    "title": "Better Call Saul",
    "mood": ["playful", "tense"],
    "visualTags": ["office", "interior", "warm"],
    "extraTags": ["single-characters"],
    "image":
      "./images/saul.png"
  }
].map(img => ({
  "show": "Breaking Bad",
  "year": 2008,
  "director": "Vince Gilligan",
  "movieTags": ["drama", "thriller", "crime"],
  ...img,
}));
