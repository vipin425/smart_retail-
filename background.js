
// Allows users to open the side panel by clicking on the action toolbar icon
if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));
} else {
  // Fallback for browsers/versions that might not fully support sidePanel behavior setup
  chrome.action.onClicked.addListener((tab) => {
    // Attempt to open side panel manually if API allows, or fallback to tab
    // Note: 'chrome.sidePanel.open' requires user gesture, which click provides.
    // However, usually defining default_path in manifest is enough.
  });
}
