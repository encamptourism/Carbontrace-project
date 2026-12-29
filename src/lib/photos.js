import { landOf } from "@/lib/projects";

// Open-licence photos, each in public/photos as <name>-800.webp and <name>-1920.webp. Every one must keep its credit: /photos lists them. `at` is the part to keep in view when cropped.
export const PHOTOS = {
  khasi: { place: "East Khasi Hills, Meghalaya", by: "Sai Avinash", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=49626304" },
  bridge: { place: "Living root bridge, Meghalaya", by: "Vinayak Hegde", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0/", page: "https://commons.wikimedia.org/w/index.php?curid=18808200" },
  dawki: { place: "Umngot river, Dawki", by: "Vikramjit Kakati", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=45913205", at: "60% 55%" },
  boats: { place: "Boats at Dawki, Meghalaya", by: "Jyotishkardey", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=77383641", at: "50% 85%" },
  waterfall: { place: "Krang Suri falls, Meghalaya", by: "Chirnzb, edited by UnpetitproleX", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=164414293" },
  brahmaputra: { place: "Evening on the Brahmaputra", by: "Deepraj", licence: "CC BY 2.5", licenceUrl: "https://creativecommons.org/licenses/by/2.5/", page: "https://commons.wikimedia.org/w/index.php?curid=2218364" },
  tea: { place: "Tea garden, Assam", by: "ঈশান জ্যোতি বৰা", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=99014330", at: "70% 40%" },
  picker: { place: "Picking tea, Assam", by: "ঈশান জ্যোতি বৰা", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=99014332", at: "50% 22%" },
  hillside: { place: "Tea garden and hills, Assam", by: "Diganta Talukdar", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=48043079" },
  solar: { place: "Solar farm at Krishnapuram, Andhra Pradesh", by: "Saiphani02", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=168162868", at: "50% 80%" },
  turbines: { place: "Wind turbines", by: "rawpixel", licence: "Public domain (CC0)", licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/", page: "https://www.rawpixel.com/image/6045458/free-public-domain-cc0-photo", at: "45% 30%" },
  windmills: { place: "Aralvaimozhi, Tamil Nadu", by: "Hellowikidoc", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=162545508" },
  digester: { place: "Building a biogas digester near Hanoi", by: "SuSanA Secretariat", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0/", page: "https://commons.wikimedia.org/w/index.php?curid=36542963", at: "30% 40%" },
  house: { place: "House at Mawlynnong, Meghalaya", by: "Sujan Bandyopadhyay", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=49730794" },
  bamboosolar: { place: "Solar panels at Parambikulam, Kerala", by: "Parambikulam Tiger Conservation Foundation", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=42816448" },
  solarrows: { place: "Solar farm at Krishnapuram, Andhra Pradesh", by: "Saiphani02", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=168162862" },
  biogas: { place: "Household biogas unit", by: "Kevinsooryan", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/w/index.php?curid=49290746", at: "50% 45%" },
};

const BY_LAND = {
  forest: ["bridge", "hillside", "khasi"],
  solar: ["bamboosolar", "solarrows", "solar"],
  wind: ["turbines", "windmills"],
  water: ["dawki", "boats", "waterfall", "brahmaputra"],
  bio: ["biogas", "digester"],
  land: ["picker", "tea", "house"],
};
// The same project always gets the same photo; `nth` steps to another of its kind.
export const photoFor = (type, id = "", nth = 0) => {
  const set = BY_LAND[landOf(type)];
  return set[((parseInt(String(id).slice(-4), 16) || 0) + nth) % set.length];
};
