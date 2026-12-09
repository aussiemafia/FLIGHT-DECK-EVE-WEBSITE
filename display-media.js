// All displays use the same host or guest player. The invitation fragment selects the room.
window.familyTheatre='https://expanse-flight-deck-crew.markdavidwray1972.chatgpt.site/theatre';
window.mountStationPlayer=(surface,src=window.theatreInvite?window.familyTheatre+"#"+window.theatreInvite:window.familyTheatre)=>{
 const frame=document.createElement('iframe');frame.title='Screening controls and shared media';
 frame.allow='autoplay; fullscreen; clipboard-write; encrypted-media';frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';frame.src=src;surface.replaceChildren(frame);
 return frame;
};
