// @ts-check



/**
 *  @typedef {{
 *  appid: number,
 *  display_name: string,
 * }} App
 * 
 * @typedef {{
 *  showcaseId: number,
 *  collectionId: string,
 *  displayName: string,
 *  element: Element,
 *  apps: App[]
 * }} UserCollection
 */

(async () => {
  const BUTTON_CLASS = "DialogDropDown _DialogInputContainer";
  const BUTTON_TEXT_CLASS = "DialogDropDown_CurrentDisplay";
  const BUTTON_MARKER = "data-pick-random";

  /**
   * The library popup is rendered by SharedJSContext, which holds the stores.
   * @type {any}
   */
  const backend = window.opener;
  if (!backend?.collectionStore || !backend?.showcaseStore) {
    console.error("Could not access collection store from content script environment.")
    return;
  }

  const browser = window.opener.MainWindowBrowserManager;
  if (!browser) console.error("Could not find the browse manager. This will cause the picker to run on every page.");

  const current = browser ? browser?.m_lastLocation?.pathname : null;

  function storesReady() {
    return !!backend.collectionStore.collectionsFromStorage
        && backend.showcaseStore.showcases?.length > 0;
  }

  /**
   * @returns {UserCollection[]}
   */
  function getParsedUserCollections() {
    const collections = backend.collectionStore?.userCollections;
    const showcases = backend.showcaseStore?.showcases;

    if (!collections || !showcases) {
      console.error("Could not find `collections` or `showcases` objects. Aborting...");
      return [];
    }

    const userCollections = []

    for(const showcase of showcases) {
      // @ts-expect-error
      const collection = collections.find((e) => e.m_strId == showcase.strCollectionId)
      if(!collection) {
        console.error("Could not find collection with id: ", showcase.strCollectionId);
        continue;
      }

      const showcaseId = showcase.nShowcaseId;
      const collectionId = collection.m_strId;
      const displayName = collection.displayName;
      const element = document.querySelector(`[data-id = "${showcaseId}"]`)
      const apps = collection.allApps;

      if (!element) {
        console.error("Could not find DOM element with data-id", showcaseId)
        continue;
      }

      userCollections.push({ showcaseId, collectionId, displayName, element, apps })
    }

    return userCollections;
  }

  function addPickRandom() {
    if (!storesReady()) return;
    
    const collections = getParsedUserCollections();
    if(!collections.length) return

    for (const collection of collections) {
      if (collection.element.querySelector(`[${BUTTON_MARKER}]`)) continue;

      const header = collection.element.children[0]?.children[0]?.children[0];
      if (!header) continue;

      const button = createButton("Pick random game");
      button.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pickRandom(collection);
      });

      header.appendChild(button);
    }
  }

  /** @param {UserCollection} collection */
  function pickRandom(collection) {
    const app = collection.apps[Math.floor(Math.random() * collection.apps.length)];
    console.log(`Random picker: ${app.display_name ?? app.appid} from "${collection.displayName}"`);

    backend.SteamClient.URL.ExecuteSteamURL(`steam://nav/games/details/${app.appid}`);
  }

  /** @param {string} name */
  function createButton(name) {
    const button = document.createElement("button");
    button.className = BUTTON_CLASS;

    const text = document.createElement("div")
    text.className = BUTTON_TEXT_CLASS;
    text.textContent = name;

    button.appendChild(text)

    button.setAttribute(BUTTON_MARKER, "");

    button.style.maxWidth = "fit-content";
    button.style.marginLeft = "1rem";
    button.style.cursor = "pointer";
    button.style.padding = "6px 8px"

    return button;
  }

  if (browser && current != "/library/home") return;

  addPickRandom();

  const pickRandomObserver = new MutationObserver(addPickRandom);
  pickRandomObserver.observe(document.body, { childList: true, subtree: true });

  console.log("Steam Library Random Picker content script running.");
})();
