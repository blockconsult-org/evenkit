import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Badge, Button, CreditCardIcon, SearchIcon } from "@evenkit/ui";

const cases = [
  { name: "large search", icon: createElement(SearchIcon, { size: "lg" }) },
  { name: "medium card", icon: createElement(CreditCardIcon) },
  { name: "compact search", icon: createElement(Button, { size: "xs", shape: "icon", "aria-label": "Search sample" }, createElement(SearchIcon, { size: "sm" })) },
  { name: "badge card", icon: createElement(Badge, { icon: createElement(CreditCardIcon, { size: "sm" }) }, "Payment") },
];
const markup = renderToStaticMarkup(createElement("div", null, cases.map(({ name, icon }) => createElement("div", { key: name, "data-motion-case": name }, icon))));
process.stdout.write(JSON.stringify({ names: cases.map(item => item.name), markup }));
