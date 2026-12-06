import { loadSave } from './save.js';

const state = loadSave();
const stage = document.getElementById('stage');
stage.innerHTML = '<div class="title"><div><h1>The Watchmaker</h1><p>L’Atelier du Temps</p></div></div>';
export { state };
