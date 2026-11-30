/// <reference types="node" />
import fs from "fs";
import path from "path";
import { DataChannelTransport } from "./RemoteJNbotRuntime";
import { Messenger } from "../generated/client-contract/messaging/Messenger";
import { BACKEND, clientAddress } from "../generated/client-contract/messaging/Address";
import {
  DEFAULT_REMOTE_PERMISSIONS,
  FULL_REMOTE_PERMISSIONS,
} from "../generated/client-contract/clientPermissions";
import { remoteRestriction } from "../generated/client-contract/remotePermissionPolicy";

function setup(mask: number | null) {
  const sent: { envelope: { type: string; event: string; data: any } }[] = [];
  const transport = new DataChannelTransport((_name, frame) => sent.push(frame as never), () => mask);
  const messenger = new Messenger(clientAddress(1), transport);
  return { sent, messenger };
}

describe("remote permission gate", () => {
  beforeEach(() => jest.spyOn(console, "warn").mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it("never sends a request a standard QR device may not make", async () => {
    const { sent, messenger } = setup(DEFAULT_REMOTE_PERMISSIONS);
    await expect(
      messenger.request("client:action", BACKEND, { event: "SHARE_STATE" }),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    await expect(
      messenger.request("client:action", BACKEND, { event: "MCP_STATUS" }),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    expect(sent).toHaveLength(0);
  });

  it("sends what the device may do", () => {
    const { sent, messenger } = setup(DEFAULT_REMOTE_PERMISSIONS);
    void messenger.request("client:action", BACKEND, { event: "GET_MACROS" }).catch(() => undefined);
    void messenger.request("profile:enable", BACKEND, { profileKey: "x" }).catch(() => undefined);
    expect(sent.map(({ envelope }) => envelope.data.event ?? envelope.event)).toEqual(["GET_MACROS", "profile:enable"]);
  });

  it("drops subscriptions the device may not receive", () => {
    const { sent, messenger } = setup(DEFAULT_REMOTE_PERMISSIONS);
    messenger.sub("MCP_ACTIVITY", { broadcast: "clients" }, () => undefined);
    expect(sent).toHaveLength(0);
  });

  it("sends everything for full access or before the desktop sent permissions", () => {
    for (const mask of [FULL_REMOTE_PERMISSIONS, null]) {
      const { sent, messenger } = setup(mask);
      void messenger.request("client:action", BACKEND, { event: "SHARE_STATE" }).catch(() => undefined);
      messenger.sub("MCP_ACTIVITY", { broadcast: "clients" }, () => undefined);
      expect(sent).toHaveLength(2);
    }
  });
});

describe("mobile backend calls", () => {
  const root = path.resolve(__dirname, "../..");
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === "generated" ? [] : files(file);
      return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
    });

  it("only uses actions the desktop lists, so none is denied by omission", () => {
    const patterns = [
      /\bevent:\s*["']([A-Z][A-Z0-9_]+)["']/g,
      /\.(?:clientAction|profileAction|shareAction|llm|mcp|uiExtension|runShare)(?:<[^>()]*>)?\(\s*(?:[\w.]+,\s*)?["']([A-Z][A-Z0-9_]+)["']/g,
    ];
    const events = new Set<string>();
    for (const file of [...files(path.join(root, "src")), ...files(path.join(root, "app"))]) {
      const text = fs.readFileSync(file, "utf8");
      for (const pattern of patterns) for (const match of text.matchAll(pattern)) events.add(match[1]);
    }
    expect(events.size).toBeGreaterThan(30);
    // Sent to a script worker (scriptUiResponses), not to the backend.
    const workerEvents = new Set(["DIALOG"]);
    const unlisted = [...events].filter(
      (event) =>
        !workerEvents.has(event) &&
        remoteRestriction.clientAction(event) === "not-listed" &&
        remoteRestriction.profileAction(event) === "not-listed",
    );
    expect(unlisted).toEqual([]);
  });
});
