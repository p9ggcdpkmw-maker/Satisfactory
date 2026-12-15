// Unified cockpit persistence and backup bridge (v1).
const __COCKPIT_STORE="satisfactory_unified_cockpit_v1";
function __cockpitSnapshot(){return {kind:"kokpit",version:1,currentLang,recipeMode,activeCanvasMode,targets,customRecipes,customClocks,customBiomes,inspectedItem,selectedTemplates,templateBiomes,completedTasks};}
function __cockpitSave(){try{localStorage.setItem(__COCKPIT_STORE,JSON.stringify(__cockpitSnapshot()));}catch(e){}}
function __cockpitRestore(){try{const d=JSON.parse(localStorage.getItem(__COCKPIT_STORE)||"null");if(!d||d.kind!=="kokpit")return;currentLang=d.currentLang||currentLang;recipeMode=d.recipeMode||recipeMode;activeCanvasMode=d.activeCanvasMode||activeCanvasMode;targets={...targets,...(d.targets||{})};customRecipes={...(d.customRecipes||{})};customClocks={...(d.customClocks||{})};customBiomes={...(d.customBiomes||{})};inspectedItem=d.inspectedItem||inspectedItem;selectedTemplates={...(d.selectedTemplates||{})};templateBiomes={...(d.templateBiomes||{})};completedTasks={...(d.completedTasks||{})};}catch(e){}}
__cockpitRestore();
const __cockpitRender=renderAll;renderAll=function(){__cockpitRender();__cockpitSave();};
window.__satisfactoryExport=()=>JSON.stringify(__cockpitSnapshot());
window.__satisfactoryImport=(payload)=>{const d=typeof payload==="string"?JSON.parse(payload):payload;if(!d||d.kind!=="kokpit"||!d.targets)throw new Error("Geçersiz Kokpit yedeği");currentLang=d.currentLang||"tr";recipeMode=d.recipeMode||"meta";activeCanvasMode=d.activeCanvasMode||"biomes";targets={...targets,...d.targets};customRecipes={...(d.customRecipes||{})};customClocks={...(d.customClocks||{})};customBiomes={...(d.customBiomes||{})};inspectedItem=d.inspectedItem||inspectedItem;selectedTemplates={...(d.selectedTemplates||{})};templateBiomes={...(d.templateBiomes||{})};completedTasks={...(d.completedTasks||{})};__cockpitSave();renderAll();return true;};
document.addEventListener("input",()=>{__cockpitSave();});document.addEventListener("change",()=>{__cockpitSave();});

renderAll();
