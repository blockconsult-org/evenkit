import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RepeatableFieldGroup, type RepeatableFieldGroupProps } from "./repeatable-field-group.js";

interface Row { id: string; name: string }
function properties(overrides: Partial<RepeatableFieldGroupProps<Row>> = {}): RepeatableFieldGroupProps<Row> {
  return {
    contextKey: "project", legend: "Contacts", items: [{ id: "one", name: "Alex" }],
    getItemId: item => item.id, createItem: () => ({ id: "new", name: "" }), onItemsChange: () => undefined,
    renderRow: ({ item, idPrefix }) => createElement("input", { id: `${idPrefix}-name`, name: `contacts[${item.id}]`, defaultValue: item.name }),
    ...overrides,
  };
}

describe("repeatable field identity and server rendering", () => {
  it("rejects ambiguous row IDs before fields can acquire the wrong identity", () => {
    for (const items of [[{ id: "same", name: "Alex" }, { id: "same", name: "Sam" }], [{ id: " ", name: "Alex" }]]) {
      expect(() => renderToStaticMarkup(createElement(RepeatableFieldGroup<Row>, properties({ items })))).toThrow("unique, nonempty item IDs");
    }
  });

  it("rejects inconsistent limits rather than silently deleting or creating rows", () => {
    for (const limits of [{ minItems: -1 }, { minItems: 2, maxItems: 1 }, { maxItems: 1.5 }]) {
      expect(() => renderToStaticMarkup(createElement(RepeatableFieldGroup<Row>, properties(limits)))).toThrow("nonnegative integer limits");
    }
  });

  it("renders caller-owned values on the server without creating or changing rows", () => {
    const createItem = vi.fn(() => ({ id: "new", name: "" }));
    const onItemsChange = vi.fn();
    const props = properties({ createItem, onItemsChange });
    const html = renderToStaticMarkup(createElement(RepeatableFieldGroup<Row>, props));
    expect(html).toContain('name="contacts[one]"');
    expect(html).toContain('value="Alex"');
    expect(createItem).not.toHaveBeenCalled();
    expect(onItemsChange).not.toHaveBeenCalled();
    expect(html).toBe(renderToStaticMarkup(createElement(RepeatableFieldGroup<Row>, props)));
  });
});
