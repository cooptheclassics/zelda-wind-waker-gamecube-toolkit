// Session adapter for The Legend of Zelda: The Wind Waker co-op kit.
// Manages party membership, ship management, treasure collection, dungeon progress, and player lifecycle.
//
// This module contains original code for coordinating a cooperative
// multiplayer session. It does not contain or depend on decompiled game
// logic, assets, or proprietary data.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';


// Load controller configuration from launcher
function loadControllerConfig() {
  try {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const configPath = join(__dirname, '..', 'controller-config.json');
    if (existsSync(configPath)) {
      const content = readFileSync(configPath, 'utf8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.warn('Could not load controller config:', error.message);
  }
  return null;
}



const MAX_PARTY_SIZE = 4;

export function createSession(options = {}) {

  // Load controller configuration
  const controllerConfig = loadControllerConfig();
  if (controllerConfig) {
    console.log('Loaded controller configuration:', controllerConfig.name);
  }
  const capacity = options.capacity ?? MAX_PARTY_SIZE;
  const players = new Map();
  let hostId = null;
  let state = "idle";

  function notify(event, data) {
    // Event hook for the game adapter layer to consume.
  }

  return {
    get state() { return state; },
    get hostId() { return hostId; },
    get playerCount() { return players.size; },
    get capacity() { return capacity; },

    start(id) {
      if (state !== "idle") return false;
      if (!id || typeof id !== "string") return false;
      state = "active";
      hostId = id;
      players.set(id, { id, joined: Date.now(), ready: false });
      notify("session-start", { hostId: id, capacity });
      return true;
    },

    end() {
      if (state !== "active") return false;
      state = "ended";
      players.clear();
      hostId = null;
      notify("session-end", {});
      return true;
    },

    join(id, name) {
      if (state !== "active") return { success: false, reason: "no-session" };
      if (!id || typeof id !== "string") return { success: false, reason: "invalid-id" };
      if (players.has(id)) return { success: false, reason: "already-joined" };
      if (players.size >= capacity) return { success: false, reason: "party-full" };
      players.set(id, { id, name: name || `Player ${players.size + 1}`, joined: Date.now(), ready: false });
      notify("player-join", { id, name, count: players.size });
      return { success: true, players: this.members() };
    },

    leave(id) {
      if (state !== "active") return { success: false, reason: "no-session" };
      if (!players.has(id)) return { success: false, reason: "not-joined" };
      players.delete(id);
      if (hostId === id) {
        hostId = players.size > 0 ? [...players.keys()][0] : null;
        if (hostId) notify("host-migration", { newHostId: hostId });
      }
      notify("player-leave", { id, count: players.size });
      return { success: true, players: this.members() };
    },

    reconnect(id, name) {
      if (state !== "active") return { success: false, reason: "no-session" };
      if (players.has(id)) {
        const player = players.get(id);
        player.reconnected = true;
        notify("player-reconnect", { id });
        return { success: true, recovered: true };
      }
      return this.join(id, name);
    },

    setReady(id) {
      if (!players.has(id)) return false;
      players.get(id).ready = true;
      return [...players.values()].every(p => p.ready);
    },

    resetReady() {
      for (const player of players.values()) {
        player.ready = false;
      }
    },

    members() {
      return [...players.values()].map(p => ({
        id: p.id,
        name: p.name,
        ready: p.ready,
        isHost: p.id === hostId
      }));
    },
    getControllerAssignment(playerId) {
      if (!controllerConfig) return null;
      const playerIndex = [...players.keys()].indexOf(playerId);
      if (playerIndex === -1) return null;
      
      const assignment = controllerConfig.players?.[playerIndex];
      if (!assignment) return null;
      
      return {
        player: assignment.player,
        controllerId: assignment.controller_id,
        controllerName: assignment.controller_name,
        keyboardMapping: assignment.keyboard_mapping
      };
    },

    getAllControllerAssignments() {
      if (!controllerConfig) return [];
      return controllerConfig.players?.map(assignment => ({
        player: assignment.player,
        controllerId: assignment.controller_id,
        controllerName: assignment.controller_name,
        keyboardMapping: assignment.keyboard_mapping
      })) || [];
    }

  };
}
