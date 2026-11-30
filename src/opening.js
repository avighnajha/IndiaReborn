import { Campaign } from "./campaign.js";
import { approveProgramme } from "./programmes.js";

export const openingScenarios = ["Typical monsoon", "Severe flood", "Dry monsoon"];

export function openingComparison(game, ids, scenario) {
  const held = Campaign.previewSeason(game, scenario);
  if (!held) return null;
  const funded = new Map(ids.flatMap((id) => {
    const approved = approveProgramme(game, id);
    return approved === game ? [] : [[id, Campaign.previewSeason(approved, scenario)]];
  }));
  return { held, funded };
}

export function openingEffects(department, report, held) {
  const rows = {
    food: [["Harvest", report.harvest - held.harvest], ["Food shortfall", report.shortage - held.shortage]],
    trade: [["Market towns", report.towns - held.towns], ["Workshop output", report.output - held.output]],
    education: [["Skills", report.skills - held.skills], ["Workshop output", report.output - held.output]],
  };
  return rows[department];
}

export const openingArt = {
  food: `<path fill="#576a47" d="M0 58 58 34 128 46 200 30v60H0z"/><path fill="#a3a268" d="m0 75 48-25 92 8-44 32H0z"/><path fill="#87995f" d="m101 90 48-32 51-10v42z"/><path d="M-8 48C40 58 43 37 75 40s54 19 78 4 37-10 55-18" fill="none" stroke="#77b5bc" stroke-width="7"/><path d="m21 80 34-19m-12 24 31-19m-8 23 28-19m41 11 38-21m-20 29 42-25" stroke="#dbcb81" stroke-width="2" fill="none"/>`,
  trade: `<path fill="#65764e" d="M0 51 60 38l49 9 91-22v65H0z"/><path d="M-4 63c46-21 76-18 107-11 30 7 50 0 105-14" fill="none" stroke="#6ca9ac" stroke-width="10"/><path d="m42 87 44-23 19-22 41-11" stroke="#beab77" stroke-width="4" fill="none"/><path d="m85 67 22-28m-27 24 22-28" stroke="#f0d391" stroke-width="2"/><path fill="#cebe93" d="M32 73h16v10H32zm108-49h20v13h-20zm24 7h13v9h-13z"/><path fill="#9e694b" d="m29 73 11-7 11 7zm107-49 14-8 14 8zm25 7 9-6 9 6z"/>`,
  skills: `<path fill="#5d714c" d="M0 65 44 48l68 9 88-21v54H0z"/><path d="M29 87 97 70l60 8" fill="none" stroke="#a4966a" stroke-width="3"/><path fill="#d6c39a" d="M54 46h92v27H54z"/><path fill="#62877b" d="m47 47 52-26 54 26zm13 4h80v4H60z"/><path fill="#485d52" d="M69 56h9v11h-9zm20 0h9v11h-9zm17 0h9v17h-9zm19 0h9v11h-9z"/><path d="M100 22V10l21 5-21 4" fill="#deb779" stroke="#deb779" stroke-width="2"/>`,
};
