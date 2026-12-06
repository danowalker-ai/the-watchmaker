import { loadSave } from './save.js';

const state = loadSave();
const stage = document.getElementById('stage');
// Placeholder title until the bench scenes land (Task 9). The link lets the iPhone app reach the haptics test.
stage.innerHTML = `
  <div class="title"><div>
    <h1>The Watchmaker</h1>
    <p>L’Atelier du Temps</p>
    <p style="margin-top:40px"><a href="haptics-test.html" style="color:var(--gold);font-size:18px;display:inline-block;
      padding:14px 22px;border:1px solid var(--brass);border-radius:10px;text-decoration:none;font-style:normal">Haptics test</a></p>
  </div></div>`;
export { state };
