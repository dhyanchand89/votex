let demoElectionActive = true;

function setDemoElectionActive(active) {
  demoElectionActive = !!active;
}

function getDemoElectionActive() {
  return demoElectionActive;
}

function resetDemoState() {
  demoElectionActive = true;
}

module.exports = {
  setDemoElectionActive,
  getDemoElectionActive,
  resetDemoState
};
