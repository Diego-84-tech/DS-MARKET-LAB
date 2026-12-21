// Optional client guard for discrete cues. Never certifies a score for payouts.
export function inputGate() {
  const held = new Set();
  let state = "idle",
    cueAt = null;
  function reject(reason) {
    state = "invalid";
    return { invalid: reason };
  }
  return {
    arm() {
      state = "waiting";
      cueAt = null;
      if (held.size) return reject("release-first");
    },
    cue(at) {
      if (state !== "waiting" || !Number.isFinite(at))
        return reject("invalid-cue");
      state = "ready";
      cueAt = at;
    },
    down(key, at, repeat = false) {
      const duplicate = held.has(key);
      held.add(key);
      if (state === "idle" || state === "invalid" || state === "done") return;
      if (duplicate || repeat || held.size > 1)
        return reject("duplicate-input");
      if (state === "waiting" || !Number.isFinite(at) || at < cueAt)
        return reject("false-start");
      state = "done";
      return { elapsed: at - cueAt };
    },
    up(key) {
      held.delete(key);
    },
    interrupt() {
      held.clear();
      if (state === "ready" || state === "waiting")
        return reject("interrupted");
    },
    get status() {
      return state;
    },
  };
}
export function bindInputs(element, report) {
  const gate = inputGate(),
    controller = new AbortController(),
    opts = { capture: true, signal: controller.signal };
  const emit = (result) => {
    if (result) report(result);
  };
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!element.contains(e.target)) emit(gate.interrupt());
      emit(gate.down("p" + e.pointerId, e.timeStamp, !e.isPrimary));
    },
    opts,
  );
  window.addEventListener("pointerup", (e) => gate.up("p" + e.pointerId), opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "Space" || e.code === "Enter")
        emit(gate.down(e.code, e.timeStamp, e.repeat));
    },
    opts,
  );
  window.addEventListener("keyup", (e) => gate.up(e.code), opts);
  const stop = () => emit(gate.interrupt());
  window.addEventListener("blur", stop, opts);
  window.addEventListener("pointercancel", stop, opts);
  document.addEventListener("visibilitychange", stop, opts);
  return {
    arm: () => emit(gate.arm()),
    cue: () => emit(gate.cue(performance.now())),
    dispose: () => controller.abort(),
  };
}
