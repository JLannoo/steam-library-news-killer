(async () => {
  const backend = window.opener;
  if (!backend.libraryEventStore) {
    console.error("[NEWS KILLER] Could not find the Event store. Aborting...");
    return;
  }

  function getEventsOverride() {
    return { 
      bEventsLoaded:true,
      bInitialLoadPending:false,
      eventsToShow:[],
      takeoverEvents:[]
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    backend.libraryEventStore.GetWhatsNewEvents = getEventsOverride;
  })
  
  console.log("Steam Library News Killer content script running.");
})();
