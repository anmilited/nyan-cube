
// Old individual-check links must never auto-resume a game or send pending results.
if(new URLSearchParams(location.search).get('cloud-sync-preview')==='1'&&!new URLSearchParams(location.search).has('maou-play'))location.replace('./maou-recovery.html');
