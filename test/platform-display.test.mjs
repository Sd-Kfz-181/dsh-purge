import assert from "node:assert/strict";
import test from "node:test";
import { platformDisplay, platformLabel } from "../lib/platform-display.js";

test("the panel describes the remote host or its explicit platform mode", () => {
  for (const [system, mode, label] of [
    ["darwin", "auto", "macOS"], ["win32", "auto", "Windows"], ["linux", "auto", "Linux"],
    ["darwin", "linux", "Linux"], ["darwin", "windows", "Windows"], ["freebsd", "auto", "freebsd"],
    [undefined, "auto", "未知平台"],
  ]) assert.equal(platformLabel(platformDisplay(system, mode)), label);
});