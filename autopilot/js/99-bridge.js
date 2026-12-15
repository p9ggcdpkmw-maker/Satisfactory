// Unified cockpit bridge: keep the original planner state intact and expose safe backup hooks.
window.__satisfactoryExport = () => JSON.stringify({kind:"otoPilot",version:1,state});
window.__satisfactoryImport = (payload) => { const d=typeof payload==="string"?JSON.parse(payload):payload; if(!d || d.kind!=="otoPilot" || !d.state || typeof d.state!=="object") throw new Error("Geçersiz Oto-Pilot yedeği"); state={...state,...d.state}; saveState(); renderAll(); return true; };
