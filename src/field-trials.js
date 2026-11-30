import { campaignEnd } from "./journey.js";
import { World } from "./scenario.js";

export const fieldTrialOpening = 1979;
export const fieldTrialDeadline = 1981;
const validationYears = 2;
const fieldLimit = 3;
const foodPerField = 2;
const directions = {
  flood: { title: "Floodplain trials", weather: "Severe flood" },
  dry: { title: "Dry-season trials", weather: "Dry monsoon" },
};

export function fieldTrialsVisible(game) {
  return Boolean(game.journey?.fieldTrial || (game.journey && campaignEnd(game) > fieldTrialDeadline &&
    game.year >= fieldTrialOpening - 1 && game.year <= fieldTrialDeadline));
}

function location(hex) {
  const tile = World.tiles[hex];
  if (tile.town) return { hex, name: tile.town.name };
  const distance = ({ q, r }) => (q - tile.q + (r % 2 - tile.r % 2) / 2) ** 2 + (r - tile.r) ** 2 * .75;
  let nearest;
  for (const candidate of Object.values(World.tiles)) {
    if (candidate.town && (!nearest || distance(candidate) < distance(nearest))) nearest = candidate;
  }
  const district = World.districts[tile.district];
  return { hex, name: nearest ? `${district}, near ${nearest.town.name}` : district };
}

function fieldsFor(id, farms) {
  const sites = [...new Set(farms.map(({ hex }) => hex))];
  const risk = (hex) => World.tiles[hex].flood;
  const eligible = id === "flood" ? sites.filter((hex) => risk(hex) >= 2) : sites;
  return eligible.sort((a, b) => (id === "flood" ? risk(b) - risk(a) : risk(a) - risk(b)) || a.localeCompare(b)).slice(0, fieldLimit);
}

function retainedFields(record, farms) {
  const operating = new Set(farms.map(({ hex }) => hex));
  return record.fields.filter((hex) => operating.has(hex));
}

function statusFor(game, record, readySites, funded) {
  if (!readySites) return "paused";
  if (record.opens && game.year >= record.opens) return "operating";
  return funded ? "preparing" : "paused";
}

export function fieldTrialsPlan(game, { institutes, farms, priority, pending, bulkBid }) {
  if (!fieldTrialsVisible(game)) return null;
  const signed = game.journey.fieldTrial;
  const institute = institutes[0] ? location(institutes[0].hex) : null;
  const education = priority.current?.id === "education" ? priority.current : null;
  const funded = education?.status === "funded";
  const funding = education ? { annualCost: education.annualCost, ends: education.ends, status: education.status } : null;
  const seasons = game.reports.slice(-10);
  const reason = game.year < fieldTrialOpening ? `Applications open in ${fieldTrialOpening}.`
    : pending ? "Resolve this year’s pending decision."
      : !institute ? "Open an agricultural institute."
        : !funded ? "Fund the five-year Education priority."
          : education.remaining < validationYears ? "Education funding must cover this year and next." : null;
  const options = signed ? [] : Object.entries(directions).map(([id, direction]) => {
    const fields = fieldsFor(id, farms).map(location);
    return { id, ...direction, fields, foodPerField, seasons: seasons.length,
      matches: seasons.filter(({ monsoon }) => monsoon === direction.weather).length,
      reason: reason ?? (!fields.length ? (id === "flood" ? "Needs an irrigated floodplain field." : "Needs an irrigated growing area.") : null) };
  });
  const liveFields = signed ? retainedFields(signed, farms) : [];
  const record = signed ? {
    id: signed.id, ...directions[signed.id], institute: location(signed.institute), fields: liveFields.map(location),
    years: signed.years, required: validationYears, opens: signed.opens, foodPerField,
    status: statusFor(game, signed, institutes.some(({ hex }) => hex === signed.institute) && liveFields.length, funded),
    latest: game.reports.at(-1)?.fieldTrials ?? null,
  } : null;
  return { year: Math.min(game.year, campaignEnd(game)), deadline: fieldTrialDeadline, institute, funding, pending, bulkBid, options, record };
}

export function adoptFieldTrials(game, plan, id) {
  const choice = plan?.options.find((option) => option.id === id && !option.reason);
  if (!choice) return game;
  return { ...game, journey: { ...game.journey, fieldTrial: {
    id, institute: plan.institute.hex, fields: choice.fields.map(({ hex }) => hex), years: 0, opens: null,
  } } };
}

export function resolveFieldTrials(game, { institutes, farms, priority, weather }) {
  const record = game.journey?.fieldTrial;
  if (!record) return null;
  const { id, institute } = record;
  const { title, weather: targetWeather } = directions[id];
  const fields = retainedFields(record, farms);
  const status = statusFor(game, record, institutes.some(({ hex }) => hex === institute) && fields.length,
    priority?.id === "education" && priority.spent > 0);
  const trained = status === "preparing" && record.years < validationYears;
  const years = record.years + Number(trained);
  const opens = record.opens ?? (years === validationYears ? game.year + 1 : null);
  const gain = status === "operating" && weather === targetWeather ? foodPerField : 0;
  return {
    record: { ...record, years, opens },
    report: { id, title, institute: location(institute), year: game.year, status, years, required: validationYears, opens, trained,
      weather, targetWeather, food: gain * fields.length, fields: fields.map((hex) => ({ ...location(hex), food: gain })) },
  };
}
