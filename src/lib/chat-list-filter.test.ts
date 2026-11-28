import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import {
  resetChatListFilter,
  setChatListFilter,
  setChatListSearch,
  useChatListFilter,
} from "./chat-list-filter";

function Probe() {
  const state = useChatListFilter();
  return createElement("span", null, `${state.search}|${state.filter}`);
}

function rendered(): string {
  return renderToString(createElement(Probe));
}

describe("chat-list filter store", () => {
  beforeEach(() => {
    resetChatListFilter();
  });

  it("starts with an empty search and the all filter", () => {
    expect(rendered()).toContain("|all");
  });

  it("shares the search text between renders", () => {
    setChatListSearch("hamza");
    expect(rendered()).toContain("hamza|all");
    setChatListSearch("rooms");
    expect(rendered()).toContain("rooms|all");
  });

  it("shares the filter between renders", () => {
    setChatListFilter("rooms");
    expect(rendered()).toContain("|rooms");
    setChatListFilter("direct");
    expect(rendered()).toContain("|direct");
  });

  it("keeps search and filter independent", () => {
    setChatListSearch("test");
    setChatListFilter("direct");
    expect(rendered()).toContain("test|direct");
  });

  it("resets to the empty search and the all filter", () => {
    setChatListSearch("test");
    setChatListFilter("rooms");
    resetChatListFilter();
    expect(rendered()).toContain("|all");
    expect(rendered()).not.toContain("test");
  });
});
