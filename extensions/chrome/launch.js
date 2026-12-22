// MANNA is a full-tab packaged game; the launcher never reads browsing data.
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({url: chrome.runtime.getURL('index.html')});
});
