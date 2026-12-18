// Clic sur le bouton : la page en cours s'ouvre dans une fenêtre au format téléphone.
// Clic droit sur le bouton : choix de l'appareil.
const DEVICES = {
  android360: { label: 'Android entrée de gamme (360×780)', w: 360, h: 780 },
  android412: { label: 'Android milieu de gamme (412×915)', w: 412, h: 915 },
  iphone390: { label: 'iPhone 14 (390×844)', w: 390, h: 844 },
};
const DEFAULT = 'android360';

chrome.runtime.onInstalled.addListener(() => {
  for (const [id, d] of Object.entries(DEVICES)) {
    chrome.contextMenus.create({ id, title: d.label, type: 'radio', checked: id === DEFAULT, contexts: ['action'] });
  }
});

chrome.contextMenus.onClicked.addListener(({ menuItemId }) => {
  if (DEVICES[menuItemId]) chrome.storage.local.set({ device: menuItemId });
});

chrome.action.onClicked.addListener(async (tab) => {
  const { device = DEFAULT } = await chrome.storage.local.get('device');
  const d = DEVICES[device];
  await chrome.windows.create({ url: tab.url, type: 'popup', width: d.w + 16, height: d.h + 40, focused: true });
});
