/* Illustrative geography for the two Exodus-route hypotheses already
   contained in examples/map/map_04.html (42 paired station coordinates).
   This is cartography only: MANNA_ROUTE's synthetic tile coordinates,
   simulation, story dates and recorded visits are intentionally unchanged.
   Not a claim that the disputed station locations are established facts. */
(function(root){
  'use strict';
  const DEFAULT_MODE='midian';
  const REFERENCE = [
  {
    "atlasOrder": 1,
    "name": "Rameses (Goshen)",
    "traditional": {
      "coordinates": [
        30.79,
        31.82
      ],
      "site": "Pi-Ramesses / Tell el-Dab'a (Qantir), Eastern Nile Delta"
    },
    "midian": {
      "coordinates": [
        30.79,
        31.82
      ],
      "site": "Pi-Ramesses / Tell el-Dab'a, Eastern Nile Delta"
    }
  },
  {
    "atlasOrder": 2,
    "name": "Succoth",
    "traditional": {
      "coordinates": [
        30.55,
        32.06
      ],
      "site": "Wadi Tumilat / Tell el-Maskhuta"
    },
    "midian": {
      "coordinates": [
        30.55,
        32.06
      ],
      "site": "Wadi Tumilat corridor"
    }
  },
  {
    "atlasOrder": 3,
    "name": "Etham",
    "traditional": {
      "coordinates": [
        30.58,
        32.3
      ],
      "site": "Edge of the Wilderness, near Lake Timsah / Ismailia"
    },
    "midian": {
      "coordinates": [
        30.58,
        32.3
      ],
      "site": "Eastern Egyptian frontier (before turning across central Sinai)"
    }
  },
  {
    "atlasOrder": 4,
    "name": "Pi-Hahiroth (Sea Crossing)",
    "traditional": {
      "coordinates": [
        30.22,
        32.48
      ],
      "site": "Great Bitter Lake or Northern Gulf of Suez, between Migdol and Baal-Zephon"
    },
    "midian": {
      "coordinates": [
        29.03,
        34.67
      ],
      "site": "Nuweiba Beach on the Gulf of Aqaba (reached via Wadi Watir canyon)"
    }
  },
  {
    "atlasOrder": 5,
    "name": "Marah",
    "traditional": {
      "coordinates": [
        29.55,
        32.82
      ],
      "site": "Ain Hawarah or Bir el-Mura (fifty miles south of Suez)"
    },
    "midian": {
      "coordinates": [
        28.88,
        34.86
      ],
      "site": "Brackish coastal spring on the eastern shore of the Gulf of Aqaba"
    }
  },
  {
    "atlasOrder": 6,
    "name": "Elim",
    "traditional": {
      "coordinates": [
        29.28,
        33.0
      ],
      "site": "Wadi Gharandel (lush valley oasis with perennial springs)"
    },
    "midian": {
      "coordinates": [
        28.56,
        34.83
      ],
      "site": "Tayyeb al-Ism canyon oasis in north-western Midian"
    }
  },
  {
    "atlasOrder": 7,
    "name": "By the Red Sea",
    "traditional": {
      "coordinates": [
        28.95,
        33.15
      ],
      "site": "Coastal plain along the Gulf of Suez"
    },
    "midian": {
      "coordinates": [
        28.32,
        34.92
      ],
      "site": "Eastern shoreline of the Gulf of Aqaba"
    }
  },
  {
    "atlasOrder": 8,
    "name": "Wilderness of Sin",
    "traditional": {
      "coordinates": [
        28.88,
        33.42
      ],
      "site": "South-western edge of the Tih Plateau / Plain of el-Markha"
    },
    "midian": {
      "coordinates": [
        28.25,
        35.12
      ],
      "site": "Arid desert basin in western Midian"
    }
  },
  {
    "atlasOrder": 9,
    "name": "Dophkah",
    "traditional": {
      "coordinates": [
        29.02,
        33.58
      ],
      "site": "Wadi Maghara / near Serabit el-Khadim (ancient copper & turquoise mines)"
    },
    "midian": {
      "coordinates": [
        28.38,
        35.28
      ],
      "site": "Midianite interior wadi trail"
    }
  },
  {
    "atlasOrder": 10,
    "name": "Alush",
    "traditional": {
      "coordinates": [
        28.76,
        33.65
      ],
      "site": "Wadi 'Esh"
    },
    "midian": {
      "coordinates": [
        28.48,
        35.12
      ],
      "site": "Approach wadi west of the Midian range"
    }
  },
  {
    "atlasOrder": 11,
    "name": "Rephidim",
    "traditional": {
      "coordinates": [
        28.59,
        33.78
      ],
      "site": "Wadi Refayid / Wadi Feiran in Southern Sinai"
    },
    "midian": {
      "coordinates": [
        28.53,
        35.18
      ],
      "site": "The fractured monolith (\"Split Rock of Horeb\") west of Jabal al-Lawz"
    }
  },
  {
    "atlasOrder": 12,
    "name": "Mount Sinai (Wilderness of Sinai)",
    "traditional": {
      "coordinates": [
        28.539,
        33.975
      ],
      "site": "Jabal Musa (\"Mountain of Moses\", 2,285m, Southern Sinai)"
    },
    "midian": {
      "coordinates": [
        28.654,
        35.385
      ],
      "site": "Jabal al-Lawz / Jabal Maqla (2,580m, Midian Mountains, NW Saudi Arabia)"
    }
  },
  {
    "atlasOrder": 13,
    "name": "Kibroth-Hattaavah",
    "traditional": {
      "coordinates": [
        28.82,
        34.18
      ],
      "site": "Rueis el-Ebeirig, north-east of Jabal Musa"
    },
    "midian": {
      "coordinates": [
        28.92,
        35.34
      ],
      "site": "Northern Midian plateau"
    }
  },
  {
    "atlasOrder": 14,
    "name": "Hazeroth",
    "traditional": {
      "coordinates": [
        28.98,
        34.42
      ],
      "site": "'Ain el-Khudra oasis"
    },
    "midian": {
      "coordinates": [
        29.22,
        35.12
      ],
      "site": "Desert oasis approaching the Arabah"
    }
  },
  {
    "atlasOrder": 15,
    "name": "Rithmah (Kadesh-Barnea)",
    "traditional": {
      "coordinates": [
        30.65,
        34.42
      ],
      "site": "Wadi el-Rutmi / Kadesh-Barnea oasis (Tell el-Qudeirat)"
    },
    "midian": {
      "coordinates": [
        30.65,
        34.42
      ],
      "site": "Kadesh-Barnea in the Wilderness of Paran / Zin"
    }
  },
  {
    "atlasOrder": 16,
    "name": "Rimmon-Perez",
    "traditional": {
      "coordinates": [
        29.4,
        34.35
      ],
      "site": "Rarra Rarmun, eastern Sinai / Paran interior"
    },
    "midian": {
      "coordinates": [
        29.4,
        34.35
      ],
      "site": "Rarra Rarmun, Paran plateau"
    }
  },
  {
    "atlasOrder": 17,
    "name": "Libnah",
    "traditional": {
      "coordinates": [
        29.75,
        34.18
      ],
      "site": "Wadi el-Beidha or Jebel Libni"
    },
    "midian": {
      "coordinates": [
        29.75,
        34.18
      ],
      "site": "Wadi el-Beidha"
    }
  },
  {
    "atlasOrder": 18,
    "name": "Rissah",
    "traditional": {
      "coordinates": [
        30.05,
        33.98
      ],
      "site": "Jebel Ruisset el-Negin"
    },
    "midian": {
      "coordinates": [
        30.05,
        33.98
      ],
      "site": "Jebel Ruisset el-Negin"
    }
  },
  {
    "atlasOrder": 19,
    "name": "Kehelathah",
    "traditional": {
      "coordinates": [
        30.26,
        34.34
      ],
      "site": "Possibly Kuntillet Ajrud (ancient desert crossroads)"
    },
    "midian": {
      "coordinates": [
        30.26,
        34.34
      ],
      "site": "Kuntillet Ajrud ridge"
    }
  },
  {
    "atlasOrder": 20,
    "name": "Mount Shapher",
    "traditional": {
      "coordinates": [
        30.02,
        33.58
      ],
      "site": "Jebel el-Shereif, central Tih"
    },
    "midian": {
      "coordinates": [
        30.02,
        33.58
      ],
      "site": "Jebel el-Shereif"
    }
  },
  {
    "atlasOrder": 21,
    "name": "Haradah",
    "traditional": {
      "coordinates": [
        29.74,
        33.32
      ],
      "site": "Possibly Ras el-Khorasha"
    },
    "midian": {
      "coordinates": [
        29.74,
        33.32
      ],
      "site": "Ras el-Khorasha"
    }
  },
  {
    "atlasOrder": 22,
    "name": "Makheloth",
    "traditional": {
      "coordinates": [
        29.46,
        33.6
      ],
      "site": "Central Paran gathering plain"
    },
    "midian": {
      "coordinates": [
        29.46,
        33.6
      ],
      "site": "Central Paran plain"
    }
  },
  {
    "atlasOrder": 23,
    "name": "Tahath",
    "traditional": {
      "coordinates": [
        29.24,
        33.86
      ],
      "site": "Lower Paran basin (location uncertain)"
    },
    "midian": {
      "coordinates": [
        29.24,
        33.86
      ],
      "site": "Lower Paran basin"
    }
  },
  {
    "atlasOrder": 24,
    "name": "Terah",
    "traditional": {
      "coordinates": [
        29.1,
        34.12
      ],
      "site": "Tara umm Haluf or Jebel Taret um-Basis"
    },
    "midian": {
      "coordinates": [
        29.1,
        34.12
      ],
      "site": "Tara umm Haluf"
    }
  },
  {
    "atlasOrder": 25,
    "name": "Mithcah",
    "traditional": {
      "coordinates": [
        29.55,
        34.58
      ],
      "site": "Sweet-water desert well (eastern Paran)"
    },
    "midian": {
      "coordinates": [
        29.55,
        34.58
      ],
      "site": "Eastern Paran well"
    }
  },
  {
    "atlasOrder": 26,
    "name": "Hashmonah",
    "traditional": {
      "coordinates": [
        30.48,
        34.15
      ],
      "site": "Qeseimeh, near Wadi el-Hashmim"
    },
    "midian": {
      "coordinates": [
        30.48,
        34.15
      ],
      "site": "Qeseimeh oasis"
    }
  },
  {
    "atlasOrder": 27,
    "name": "Moseroth",
    "traditional": {
      "coordinates": [
        30.36,
        34.58
      ],
      "site": "Bir al-Hafir"
    },
    "midian": {
      "coordinates": [
        30.36,
        34.58
      ],
      "site": "Bir al-Hafir"
    }
  },
  {
    "atlasOrder": 28,
    "name": "Bene-Jaakan",
    "traditional": {
      "coordinates": [
        30.46,
        34.82
      ],
      "site": "Birein near Nitzana ('Wells of the Jaakanites')"
    },
    "midian": {
      "coordinates": [
        30.46,
        34.82
      ],
      "site": "Birein wells"
    }
  },
  {
    "atlasOrder": 29,
    "name": "Hor-Haggidgad",
    "traditional": {
      "coordinates": [
        30.12,
        34.76
      ],
      "site": "Wadi Hadahad"
    },
    "midian": {
      "coordinates": [
        30.12,
        34.76
      ],
      "site": "Wadi Hadahad"
    }
  },
  {
    "atlasOrder": 30,
    "name": "Jotbathah",
    "traditional": {
      "coordinates": [
        29.85,
        34.92
      ],
      "site": "Arabah oasis (Taba / Ein Yotvata region north of Eilat)"
    },
    "midian": {
      "coordinates": [
        29.85,
        34.92
      ],
      "site": "Arabah flowing-stream oasis"
    }
  },
  {
    "atlasOrder": 31,
    "name": "Abronah",
    "traditional": {
      "coordinates": [
        29.66,
        35.04
      ],
      "site": "'Ain ed-Defiyeh"
    },
    "midian": {
      "coordinates": [
        29.66,
        35.04
      ],
      "site": "'Ain ed-Defiyeh"
    }
  },
  {
    "atlasOrder": 32,
    "name": "Ezion-Geber",
    "traditional": {
      "coordinates": [
        29.46,
        34.96
      ],
      "site": "Tell el-Kheleifeh at the northern tip of the Gulf of Aqaba"
    },
    "midian": {
      "coordinates": [
        29.46,
        34.96
      ],
      "site": "Tell el-Kheleifeh (Gulf of Aqaba head)"
    }
  },
  {
    "atlasOrder": 33,
    "name": "Kadesh (Wilderness of Zin)",
    "traditional": {
      "coordinates": [
        30.72,
        34.48
      ],
      "site": "Tell el-Qudeirat / Ein el-Qudeirat, Wilderness of Zin"
    },
    "midian": {
      "coordinates": [
        30.72,
        34.48
      ],
      "site": "Tell el-Qudeirat, Wilderness of Zin"
    }
  },
  {
    "atlasOrder": 34,
    "name": "Mount Hor",
    "traditional": {
      "coordinates": [
        30.32,
        35.42
      ],
      "site": "Jebel Harun (near Petra) or Ras el-Khorasha on Edom's border"
    },
    "midian": {
      "coordinates": [
        30.32,
        35.42
      ],
      "site": "Border of Edom"
    }
  },
  {
    "atlasOrder": 35,
    "name": "Zalmonah",
    "traditional": {
      "coordinates": [
        30.08,
        35.34
      ],
      "site": "'Ain es-Salamani, skirting Edom southwards"
    },
    "midian": {
      "coordinates": [
        30.08,
        35.34
      ],
      "site": "'Ain es-Salamani"
    }
  },
  {
    "atlasOrder": 36,
    "name": "Punon",
    "traditional": {
      "coordinates": [
        30.63,
        35.49
      ],
      "site": "Khirbat Faynan (ancient copper-smelting centre in Wadi Arabah)"
    },
    "midian": {
      "coordinates": [
        30.63,
        35.49
      ],
      "site": "Khirbat Faynan"
    }
  },
  {
    "atlasOrder": 37,
    "name": "Oboth",
    "traditional": {
      "coordinates": [
        30.85,
        35.28
      ],
      "site": "'Ain el-Weiba or Khirbet Ghweibah"
    },
    "midian": {
      "coordinates": [
        30.85,
        35.28
      ],
      "site": "'Ain el-Weiba"
    }
  },
  {
    "atlasOrder": 38,
    "name": "Iye-Abarim",
    "traditional": {
      "coordinates": [
        31.05,
        35.64
      ],
      "site": "South-eastern border of Moab near Wadi al-Hasa (Brook Zered)"
    },
    "midian": {
      "coordinates": [
        31.05,
        35.64
      ],
      "site": "Border of Moab near Wadi al-Hasa"
    }
  },
  {
    "atlasOrder": 39,
    "name": "Dibon-Gad",
    "traditional": {
      "coordinates": [
        31.48,
        35.78
      ],
      "site": "Dhiban, north of the Arnon Gorge (Jordan)"
    },
    "midian": {
      "coordinates": [
        31.48,
        35.78
      ],
      "site": "Dhiban plateau"
    }
  },
  {
    "atlasOrder": 40,
    "name": "Almon-Diblathaim",
    "traditional": {
      "coordinates": [
        31.66,
        35.86
      ],
      "site": "Khirbet Deleilat esh-Sherqiyeh or Nitl"
    },
    "midian": {
      "coordinates": [
        31.66,
        35.86
      ],
      "site": "Moabite plateau north of Dibon"
    }
  },
  {
    "atlasOrder": 41,
    "name": "Mount Nebo (Abarim)",
    "traditional": {
      "coordinates": [
        31.77,
        35.73
      ],
      "site": "Mount Nebo / Pisgah (Abarim Range overlooking the Jordan Valley)"
    },
    "midian": {
      "coordinates": [
        31.77,
        35.73
      ],
      "site": "Mount Nebo / Abarim Range"
    }
  },
  {
    "atlasOrder": 42,
    "name": "Plains of Moab",
    "traditional": {
      "coordinates": [
        31.86,
        35.61
      ],
      "site": "Lower Jordan Valley from Beth-jeshimoth to Abel-shittim (opposite Jericho)"
    },
    "midian": {
      "coordinates": [
        31.86,
        35.61
      ],
      "site": "Plains of Moab along the Jordan River"
    }
  }
];
  // The playable game has 35 catalogued halts; their order is not the
  // reference atlas's 42-station numbering. Bind by stable IDs, not index.
  const ALIASES = {"rameses":1,"succoth":2,"etham":3,"pihahirot":4,"shore":4,"marah":5,"elim":6,"sin":8,"dophkah":9,"alush":10,"rephidim":11,"sinai":12,"kibroth":13,"hazeroth":14,"rithmah":15,"rimmon":16,"libnah":17,"makheloth":22,"tahath":23,"terah":24,"mithcah":25,"hoshel":26,"moseroth":27,"benejaakan":28,"hor":34,"zalmona":35,"punon":36,"oboth":37,"ieabarim":38,"dibongad":39,"almon":40,"moab":42,"kadesh":33,"nebo":41};
  const EXTRAS = {"arnon":{"name":"The Brook of Arnon","coordinates":[31.42,35.78],"site":"Arnon (approximate map annotation)"},"zionwild":{"name":"The wilderness of Paran","coordinates":[29.8,34.3],"site":"Wilderness of Paran (approximate map annotation)"}};
  const GAME_ORDER = ["rameses","succoth","etham","pihahirot","marah","elim","sin","dophkah","alush","rephidim","sinai","kibroth","hazeroth","rithmah","rimmon","libnah","makheloth","tahath","terah","mithcah","hoshel","moseroth","benejaakan","hor","zalmona","punon","oboth","ieabarim","dibongad","almon","arnon","zionwild","moab","kadesh","nebo"];
  function normalize(mode){return mode==='traditional'?'traditional':DEFAULT_MODE;}
  function selected(mode){
    return normalize(mode===undefined && typeof mapRouteMode!=='undefined' ? mapRouteMode : mode);
  }
  function label(mode){
    return selected(mode)==='traditional'?'Traditional Sinai':'Saudi / Midian';
  }
  function atlasRecord(row,mode,id='st-'+row.atlasOrder,order=row.atlasOrder){
    const ref=row[selected(mode)];
    return {id,order,atlasOrder:row.atlasOrder,name:row.name,lat:ref.coordinates[0],lon:ref.coordinates[1],site:ref.site};
  }
  function station(idOrOrder,mode){
    // A number is a game halt order; 'st-N' explicitly addresses an atlas row.
    const input=typeof idOrOrder==='object'&&idOrOrder ? idOrOrder.id || idOrOrder.order : idOrOrder;
    const gameHalts=root.MANNA_ROUTE?.halts||[];
    const id=Number.isInteger(input) ? gameHalts.find(h=>h.order===input)?.id || GAME_ORDER[input-1] : input;
    if(typeof id!=='string')return null;
    const direct=/^st-(\d+)$/.exec(id);
    if(direct){const row=REFERENCE[Number(direct[1])-1];return row?atlasRecord(row,mode):null;}
    const order=gameHalts.find(h=>h.id===id)?.order || GAME_ORDER.indexOf(id)+1 || null;
    if(Object.hasOwn(ALIASES,id))return atlasRecord(REFERENCE[ALIASES[id]-1],mode,id,order);
    if(Object.hasOwn(EXTRAS,id)){
      const ref=EXTRAS[id];return {id,order,atlasOrder:null,name:ref.name,lat:ref.coordinates[0],lon:ref.coordinates[1],site:ref.site};
    }
    return null;
  }
  function coordinate(idOrOrder,mode){
    const row=station(idOrOrder,mode);
    return row ? [row.lat,row.lon] : null;
  }
  function itinerary(mode){return REFERENCE.map(row=>atlasRecord(row,mode));}
  root.MannaJourneyGeography=Object.freeze({DEFAULT_MODE,normalize,label,station,coordinate,itinerary});
})(typeof window!=='undefined'?window:globalThis);
