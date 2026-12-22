/* MANNA locations viewer — historical and textual context.
 * Source links distinguish what the biblical text says from later
 * identifications. The terrain coordinates in this viewer are illustrative,
 * not archaeological claims. Practice outposts are fictional game content.
 */
window.MannaLocationSources = (() => {
  "use strict";
  const verse = (book, ref) => ({
    label: book + " " + ref + " · biblical text",
    url: "https://www.sefaria.org/" + book.replace(/ /g, "_") + "." + ref.replace(/:/g, ".") + "?lang=en"
  });
  const link = (label, url) => ({ label, url });
  const uncertain = "The exact ancient location is uncertain; the terrain pin is a proposed or illustrative location.";
  const itinerary = "The itinerary names the camp without describing its terrain or an associated episode. Its modern location is not established.";
  const record = (description, sources, note = uncertain) => ({ description, sources, note });
  const n33 = ref => verse("Numbers", "33:" + ref);
  const egypt = link("Egyptian place names in Exodus · Egyptologist David A. Falk", "https://thetorah.com/article/what-we-know-about-the-egyptian-places-mentioned-in-exodus");
  const data = {
    rameses: record(
      "The biblical departure point in Egypt, Rameses is associated with the ancient royal city of Pi-Ramesses in the eastern Nile Delta. Archaeological remains from Qantir help illustrate the Egyptian setting.",
      [verse("Exodus","1:11"),verse("Exodus","12:37"),n33("3-5"),link("Pi-Ramesses palace object · Metropolitan Museum of Art","https://www.metmuseum.org/art/collection/search/567939"),link("Pi-Ramesses archaeology · ARCE","https://arce.org/event/arce-pa-piramesse-from-the-city-of-wonders-to-terra-incognita-by-dr-henning-franzmeier/")],
      "Pi-Ramesses has an archaeological location; that does not establish the Exodus route or the precise biblical departure camp."
    ),
    succoth: record(
      "Succoth is the first named encampment after the departure from Rameses. Scholars have connected its name to the Egyptian district of Tjeku in the Wadi Tumilat, but the location of the camp itself is debated.",
      [verse("Exodus","12:37"),verse("Exodus","13:20"),n33("5-6"),egypt]
    ),
    etham: record(
      "The Exodus account situates Etham where cultivated country gives way to wilderness, between Succoth and the turn toward Pi-hahiroth. Suggested Egyptian identifications differ.",
      [verse("Exodus","13:20-22"),n33("6-7"),egypt]
    ),
    pihahirot: record(
      "Pi-hahiroth is the coastal encampment described in Exodus near Migdol and Baal-zephon, immediately before the sea-crossing narrative. Egyptian texts illuminate some of these names without settling the route.",
      [verse("Exodus","14:1-4"),n33("7-8"),egypt],
      "The crossing location and ancient shoreline remain disputed; the game terrain is an interpretation."
    ),
    marah: record(
      "Following the sea crossing, the Israelites arrive at Marah, where the Exodus account describes undrinkable water becoming drinkable. This episode introduces the journey's recurring theme of access to fresh water.",
      [verse("Exodus","15:22-26"),n33("8-9"),link("Marah and the wilderness itinerary · scholarly discussion","https://thetorah.com/article/finding-the-source-of-water-in-marah")]
    ),
    elim: record(
      "Elim is described as a resting place with twelve springs and seventy palms, reached after Marah. The oasis landscape provides a distinctive contrast to the arid journey.",
      [verse("Exodus","15:27"),n33("9-10")]
    ),
    "by-red-sea": record("After Elim, Numbers records an additional camp by the Red Sea before the Wilderness of Sin. This is a later coastal encampment, not a duplicate of the earlier sea crossing.",[n33("10-11")],"The traditional Gulf of Suez and alternative Gulf of Aqaba pins are proposed route candidates; no precise campsite is established."),
    sin: record(
      "Between Elim and Sinai, the Wilderness of Sin is the setting for the Israelites' food complaints and the account of manna and quail. Exodus connects manna gathering with the observance of a weekly rest day.",
      [verse("Exodus","16"),n33("10-12")],
      "Sin is a named wilderness here, distinct from the Wilderness of Zin. Its boundaries and exact camp location are uncertain."
    ),
    dophkah: record("Dophkah is named on the wilderness itinerary between the Wilderness of Sin and Alush. The biblical text supplies no episode or physical description of the stop.",[n33("12-13")],itinerary),
    alush: record("Alush is the next named resting place after Dophkah and before Rephidim. Beyond this sequence, the itinerary supplies very little information.",[n33("13-14")],itinerary),
    rephidim: record(
      "At Rephidim the Exodus narrative describes a water shortage, Moses striking the rock and a later confrontation with Amalek. It is listed directly before the Wilderness of Sinai.",
      [verse("Exodus","17:1-16"),n33("14-15")]
    ),
    sinai: record(
      "Mount Sinai or Horeb is the sacred mountain associated in Exodus with the covenant and the giving of the Law. Jebel Musa in southern Sinai, near Saint Catherine's Monastery, is an important traditional identification.",
      [verse("Exodus","19"),verse("Exodus","20"),verse("Exodus","24"),n33("15-16"),link("Saint Catherine Area · UNESCO World Heritage","https://whc.unesco.org/en/list/954/"),link("Jabal al-Lawz range · Saudipedia","https://saudipedia.com/en/jabal-al-lawz"),link("Google Earth · Jebel Musa summit","https://earth.google.com/web/search/Jebel%20Musa%2C%20Saint%20Catherine%2C%20Egypt"),link("Google Earth · Jabal al-Lawz range","https://earth.google.com/web/search/Jabal%20al-Lawz%2C%20Saudi%20Arabia")],
      "Jebel Musa is a traditional holy site, not a proven identification of the mountain in the Exodus account; the viewer may show alternative route hypotheses. The prominent game summit is inspired by the real Jebel Musa and Jabal al-Lawz ranges, not a surveyed elevation model."
    ),
    kibroth: record(
      "Kibroth-hattaavah is named in the narrative about the craving for meat, the arrival of quail, and a plague. The itinerary subsequently places Hazeroth after this camp.",
      [verse("Numbers","11"),n33("16-17")]
    ),
    hazeroth: record(
      "Numbers recounts the disagreement involving Miriam, Aaron and Moses at Hazeroth, and the community waiting before continuing into the Wilderness of Paran.",
      [verse("Numbers","12"),n33("17-18")]
    ),
    rithmah: record(
      "Rithmah is listed after Hazeroth on the wilderness itinerary. Numbers separately places the mission of the scouts in the Wilderness of Paran, but it does not explicitly identify Rithmah as the departure point.",
      [n33("18-19"),verse("Numbers","12:16"),verse("Numbers","13:1-3")],
      "The precise location and any identification with a camp in the spies narrative are uncertain."
    ),
    rimmon: record("Rimmon-parek or Rimmon-perez follows Rithmah and precedes Libnah in the wilderness list. The text does not record an event occurring at this camp.",[n33("19-20")],itinerary),
    libnah: record("Libnah is named between Rimmon-perez and Rissah in the wilderness itinerary. The later Canaanite town called Libnah is mentioned in Joshua, but the shared name does not establish that these are the same place.",[n33("20-21"),verse("Joshua","10:29-31")],itinerary),
    rissah: record("Rissah is the named encampment between Libnah and Kehelathah. Numbers does not describe an episode occurring at this stop.",[n33("21-22")],itinerary),
    kehelathah: record("Kehelathah is listed after Rissah and before Mount Shapher. Its suggested position at a desert crossroads is not an established identification.",[n33("22-23")],itinerary),
    "mount-shapher": record("Mount Shapher is the encampment between Kehelathah and Haradah. The name records a mountain waypoint, but the text does not specify the modern peak.",[n33("23-24")],itinerary),
    haradah: record("Haradah follows Mount Shapher and precedes Makheloth in the itinerary. The game uses a rugged desert hill landscape as an illustrative terrain setting.",[n33("24-25")],itinerary),
    makheloth: record("Makheloth is named between Haradah and Tahath in the wilderness itinerary. No camp activity or topographic details are given.",[n33("25-26")],itinerary),
    tahath: record("Tahath is listed following Makheloth and before Terah among the wilderness encampments.",[n33("26-27")],itinerary),
    terah: record("Terah is a wilderness camp recorded between Tahath and Mithcah. The itinerary gives no link between this location and the personal name Terah elsewhere in the Bible.",[n33("27-28")],itinerary),
    mithcah: record("Mithcah or Mithkah is listed after Terah and before Hashmonah. Its significance in the biblical account is as an itinerary waypoint, not a separately described event.",[n33("28-29")],itinerary),
    hoshel: record("Hashmonah is the wilderness camp named after Mithcah and before Moseroth. Numbers does not describe what happened there.",[n33("29-30")],"The label Hoshel is part of the game's naming; Numbers 33 names Hashmonah. The exact ancient camp is uncertain."),
    moseroth: record(
      "Numbers lists Moseroth after Hashmonah and before Bene-jaakan. Deuteronomy separately refers to Moserah as the place where Aaron died, while Numbers associates his death with Mount Hor.",
      [n33("30-31"),verse("Deuteronomy","10:6"),n33("37-39")],
      "The names and accounts are not identical; the precise relation between Moserah, Moseroth and Mount Hor is debated."
    ),
    benejaakan: record("Bene-jaakan is named after Moseroth in Numbers. Deuteronomy also mentions the wells of Bene-jaakan in a differently ordered itinerary passage.",[n33("31-32"),verse("Deuteronomy","10:6")],itinerary),
    "hor-haggidgad": record("Hor-Haggidgad follows Bene-jaakan in the Numbers itinerary. Deuteronomy relates a journey from Gudgodah to Jotbathah in a separate passage.",[n33("32-33"),verse("Deuteronomy","10:7")],"The proposed ravine and relation between the ancient names are uncertain; this is a distinct site from Mount Hor."),
    jotbathah: record("Jotbathah is the next named camp before Abronah. Deuteronomy describes a land with brooks of water; that description inspires the game oasis.",[n33("33-34"),verse("Deuteronomy","10:7")],"The Taba/Arabah oasis candidate is illustrative, not a confirmed ancient campsite."),
    abronah: record("Abronah is the named waypoint after Jotbathah and before Ezion-Geber; the itinerary gives no separate event or specific description of the camp.",[n33("34-35")],itinerary),
    "ezion-geber": record("The itinerary leads from Abronah to Ezion-Geber and then to the Wilderness of Zin at Kadesh. Other biblical passages associate Ezion-Geber with Elath and the southern Red Sea/Arabah setting.",[n33("35-36"),verse("Deuteronomy","2:8"),verse("1 Kings","9:26")],"The Tell el-Kheleifeh candidate and exact ancient campsite remain debated. The game uses an illustrative coastal landscape."),
    hor: record(
      "Mount Hor lies on the border of Edom in the Numbers narrative and is associated with Aaron's death and the succession of Eleazar. Jabal Harun near Petra is revered in later Jewish, Christian and Islamic traditions.",
      [verse("Numbers","20:22-29"),n33("37-39"),link("Mount Aaron archaeological research · University of Helsinki","https://375humanistia.helsinki.fi/en/jaakko-frosen/archaeological-digs-at-mount-aaron-in-petra"),link("Jabal Harun summit · Visit Petra","https://www.visitpetra.jo/en/Location/76"),link("Google Earth · Jabal Harun","https://earth.google.com/web/search/Jabal%20Harun%2C%20Petra%2C%20Jordan")],
      "Jabal Harun is a traditional identification of Mount Hor and Aaron's burial place, not archaeological proof of the biblical event. The game uses an illustrative summit and terraced approaches."
    ),
    zalmona: record("Zalmonah, sometimes written Zalmona, occurs in the itinerary after Mount Hor and before Punon. Its exact modern location and terrain are not established.",[n33("41-42")],itinerary),
    punon: record("Punon is a stop between Zalmonah and Oboth in the Numbers itinerary. Biblical geography places the late journey in the Edom and Moab region, but Numbers does not describe this camp's landscape.",[n33("42-43")],itinerary),
    oboth: record("Oboth appears after Punon in Numbers 33, and before Iye-abarim in both wilderness itineraries. The place itself is not described in detail.",[verse("Numbers","21:10-11"),n33("43-44")],itinerary),
    ieabarim: record("Iye-abarim is described as a campsite in the wilderness east of Moab, reached from Oboth. It precedes the movement through the frontier region near the Arnon.",[verse("Numbers","21:10-13"),n33("44-45")]),
    dibongad: record(
      "Dibon-gad is a named station between Iye-abarim and Almon-diblathaim. Modern Dhiban in west-central Jordan preserves remains of the ancient Moabite settlement of Dibon, providing a useful geographical and archaeological reference.",
      [n33("45-46"),verse("Joshua","13:8-9"),link("Dhiban Excavation and Development Project · archaeological research data","https://opencontext.org/projects/01d080df-2f6b-4f59-bcf0-87543ac89574")],
      "The Dhiban archaeological site is known, but it does not establish the exact place or date of the wilderness encampment."
    ),
    almon: record("Almon-diblathaim is recorded between Dibon-gad and the mountains of Abarim facing Nebo, close to the final stages of the Numbers itinerary.",[n33("46-47")],itinerary),
    arnon: record(
      "Numbers describes the Arnon as a frontier between Moab and Amorite territory. It is traditionally identified with Wadi Mujib, a dramatic gorge draining into the eastern Dead Sea; its surviving landscape offers a useful terrain reference.",
      [verse("Numbers","21:12-15"),verse("Deuteronomy","2:24"),link("Wadi Mujib / Arnon · Jordan Tourism Board","https://biblical.visitjordan.com/en/BiblicalSite/64"),link("Mujib Biosphere Reserve · Royal Society for the Conservation of Nature","https://www.rscn.org.jo/reserve/9?lang=en")],
      "The geographical gorge is a regional reference; the exact ancient crossing or camp is uncertain."
    ),
    zionwild: record("Paran is a broad wilderness named in Genesis and Numbers. Numbers places the community there after Hazeroth and describes the sending of scouts from the wilderness of Paran.",[verse("Genesis","21:21"),verse("Numbers","10:12"),verse("Numbers","12:16"),verse("Numbers","13:3")],"Paran denotes a region, not a precisely established campsite; the terrain pin represents part of that landscape."),
    moab: record("The Plains of Moab lie across the Jordan from Jericho in the Numbers narrative. This is the setting of Balaam, Peor and the final preparations before the crossing under Joshua.",[verse("Numbers","22:1"),verse("Numbers","25:1-3"),n33("48-50"),verse("Joshua","2:1")],"The plains are a broad region; the exact position of the final camp is uncertain."),
    kadesh: record(
      "Kadesh is associated with the scouts and the people's refusal to enter Canaan, and later with the water dispute at Meribah. Archaeological work at Tell el-Qudeirat in the northern Sinai identifies it as a candidate for Kadesh-barnea.",
      [verse("Numbers","13:25-26"),verse("Numbers","14"),verse("Numbers","20:1-13"),n33("36-37"),link("Tell el-Qudeirat excavation report · Israel Antiquities Authority","https://publications.iaa.org.il/iaareports/44/")],
      "The archaeological oasis is a proposed identification; the ancient camp and all events in the narrative cannot be independently established."
    ),
    nebo: record(
      "Numbers names the Abarim mountains facing Nebo, and Deuteronomy recounts Moses ascending from the Plains of Moab to a viewpoint from which he could see the land of Canaan. Modern Mount Nebo in Jordan preserves that tradition.",
      [verse("Numbers","27:12-14"),n33("47-48"),verse("Deuteronomy","34:1-6"),link("Mount Nebo · Jordan Tourism Board","https://international.visitjordan.com/wheretogo/mount-nebo/"),link("Ras Siyagha and the summit · Custody of the Holy Land","https://mountneboonline.com/en/visit"),link("Google Earth · Mount Nebo","https://earth.google.com/web/search/Mount%20Nebo%2C%20Jordan")],
      "Mount Nebo is a traditional geographical reference, not proof of the precise biblical viewpoint. The game uses a lower illustrative ridge and summit rather than surveyed heights."
    ),
    "yam-suf": record(
      "The sea crossing is the account of Israel's departure from Egyptian pursuit and passage through the waters. The Hebrew name Yam Suf is often translated Sea of Reeds or Red Sea; its geographical identification has several competing interpretations.",
      [verse("Exodus","14"),verse("Exodus","15"),n33("7-8"),egypt],
      "The game shows an illustrative shoreline; neither route hypothesis establishes a definitive crossing site."
    ),
    "amalek-rephidim": record("Exodus places the confrontation with Amalek at Rephidim and links the episode to Moses, Joshua and the altar commemorating the outcome.",[verse("Exodus","17:8-16")],"The biblical setting is named, but the modern location and terrain of the encounter are uncertain."),
    hormah: record("Hormah is associated with two episodes: Numbers 14 names it after the unsuccessful attempt to enter the land, while Numbers 21 records the encounter involving the king of Arad and the naming of Hormah.",[verse("Numbers","14:39-45"),verse("Numbers","21:1-3")],"The exact location of biblical Hormah and the relationship of the encounters to nearby sites are uncertain."),
    "hormah-first": record("Numbers 14 records the presumptuous morning assault from Kadesh, mounted without Moses and without the ark to undo the sentence that followed the spies' report; the Amalekites and Canaanites drove the column back as far as Hormah.",[verse("Numbers","14:39-45")],"The failed invasion is a narrative episode without an established battlefield; the game placement above Kadesh is illustrative."),
    jahaz: record("Jahaz is named in Numbers as the place of the encounter with Sihon, king of the Amorites, after the Israelites requested passage through his territory.",[verse("Numbers","21:21-31"),verse("Deuteronomy","2:26-36")],"Several proposed locations exist; the modern site of the biblical encounter is not established."),
    edrei: record("Numbers records Edrei as the location associated with the encounter with Og, king of Bashan, in the region north of the Arnon and Jabbok.",[verse("Numbers","21:33-35"),verse("Deuteronomy","3:1-3")],"The terrain placement represents the biblical setting; the exact battlefield is not established."),
    "midian-vengeance": record("Numbers 31 recounts an encounter with Midian near the end of the wilderness journey, following the Peor narrative in Numbers 25. The preceding text places the community in the Plains of Moab.",[verse("Numbers","25"),verse("Numbers","31:1-12"),n33("48-50")],"The narrative does not establish a precise modern location for the encounter.")
  };
  const practiceAnchors = {
    shore: ["Pi-hahiroth / sea crossing", verse("Exodus","14")],
    marah: ["Marah",verse("Exodus","15:22-26")],
    elim: ["Elim",verse("Exodus","15:27")],
    sin: ["Wilderness of Sin",verse("Exodus","16")],
    rephidim: ["Rephidim",verse("Exodus","17")],
    sinai: ["Sinai",verse("Exodus","19")],
    kadesh: ["Kadesh",verse("Numbers","20:1-13")],
    moab: ["Plains of Moab",verse("Numbers","22:1")]
  };
  for(const [anchor,[name,source]] of Object.entries(practiceAnchors)){
    for(let i=1;i<=2;i++) {
      data["practice-"+anchor+"-"+i] = record(
        "An invented training outpost near "+name+", created for the game's practice encounters. This is not a named location or event in the biblical itinerary.",
        [{ label: source.label.replace(" · biblical text", " · nearby narrative context only"), url:source.url }],
        "Fictional game location. Its map pin and terrain are illustrative; the source concerns the nearby biblical setting, not the outpost."
      );
    }
  }
  return data;
})();
