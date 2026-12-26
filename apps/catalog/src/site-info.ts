export const projectUrl = "https://github.com/blockconsult-org/evenkit";
export const companyUrl = "https://www.blockconsult.org/";

export const policies = [
  { id: "privacy", title: "Privacy policy" },
  { id: "cookie-policy", title: "Cookie policy" },
  { id: "legal", title: "Legal notice" },
] as const;
export type Policy = typeof policies[number];
