document.querySelectorAll('[data-open-tab]').forEach(button => {
  button.onclick = () => {
    setMode('atlas');
    document.querySelector('[data-tab="'+button.dataset.openTab+'"]').click();
  };
});
const coverPlay = document.getElementById('coverPlay');
if(tripState.stage > 0) coverPlay.querySelector('span').textContent = '3D 여행 이어가기';
coverPlay.onclick = () => setMode('game');
document.getElementById('atlasBtn').classList.remove('selected');

document.getElementById('polarOpen').onclick=async()=>{const {openPolar}=await import('./polar.js');openPolar()};
document.getElementById('miniMap').onclick=showRecords;
if (visit === 'polar') document.getElementById('polarOpen').click();
if (visit === 'shore') import('./polar.js').then(module => module.openPolar('shore-rise'));
