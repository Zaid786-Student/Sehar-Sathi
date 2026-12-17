/* Thin wrapper around localStorage. Everything stays on the beneficiary's
   own device — nothing here is sent to a server. */

const STORAGE_KEY = "pmjay_profile_v1";

const Storage = {
  getProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn("Could not read saved profile:", e);
      return null;
    }
  },

  saveProfile(profile) {
    try {
      const existing = this.getProfile() || {};
      const merged = Object.assign({}, existing, profile);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    } catch (e) {
      console.warn("Could not save profile:", e);
      return profile;
    }
  },

  clearProfile() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
  },

  /* Per-item checklist tick state, keyed by hospital + rule id so a fresh
     hospital pick starts with a clean list. */
  getChecklistState() {
    try {
      const raw = localStorage.getItem("pmjay_checklist_state_v1");
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  /** Untick everything (a new plan or a different hospital starts with a clean checklist). */
  clearChecklistState() {
    try { localStorage.removeItem("pmjay_checklist_state_v1"); } catch (e) { /* ignore */ }
  },

  setChecklistItemState(itemId, checked) {
    const state = this.getChecklistState();
    state[itemId] = checked;
    try {
      localStorage.setItem("pmjay_checklist_state_v1", JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  },

  /* Activity log (for the final report): a short list of what the user did, newest last. */
  logActivity(type, text) {
    try {
      const list = this.getActivity();
      const last = list[list.length - 1];
      if (last && last.type === type && last.text === text && Date.now() - last.t < 3000) return;   // ignore double-fires
      list.push({ t: Date.now(), type, text: String(text).slice(0, 300) });
      localStorage.setItem("pmjay_activity_v1", JSON.stringify(list.slice(-300)));
    } catch (e) { /* ignore */ }
  },
  getActivity() {
    try { return JSON.parse(localStorage.getItem("pmjay_activity_v1")) || []; } catch (e) { return []; }
  },
  clearActivity() {
    try { localStorage.removeItem("pmjay_activity_v1"); } catch (e) { /* ignore */ }
  }
};
