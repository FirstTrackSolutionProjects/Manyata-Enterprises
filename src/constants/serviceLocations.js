export const SERVICE_LOCATIONS = [
  { key: "odisha", label: "Odisha" },
  { key: "kolkata", label: "West Bengal" },
  { key: "assam", label: "Assam" },
  { key: "uttar_pradesh", label: "Uttar Pradesh" },
  { key: "maharashtra", label: "Maharashtra" },
  { key: "madhya_pradesh", label: "Madhya Pradesh" },
  { key: "chhattisgarh", label: "Chhattisgarh" },
];

export const PARTNER_LOCATIONS = SERVICE_LOCATIONS.map(({ key, label }) => ({ key: key === "kolkata" ? "west_bengal" : key, label }));
export const partnerLocationLabel = (key) => PARTNER_LOCATIONS.find((location) => location.key === key)?.label || key;

export const locationLabel = (key) => SERVICE_LOCATIONS.find((location) => location.key === key)?.label || key;
