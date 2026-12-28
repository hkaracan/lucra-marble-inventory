// Packing rows, independent of the live stock snapshot. Blank identifiers continue a bundle.
function lot(code,rows) {
  const lines=rows.map(([id,pcs,heightCm,widthCm])=>({
    block:id?code+'0'+id+'02':'',pcs,widthCm,heightCm,sqm:pcs*widthCm*heightCm/10000,
    finish:'BOOKMATCHED/HONED',surfaceType:'Bookmatched · Honed'
  }));
  return {code,lines,folderId:code,pcs:lines.reduce((n,x)=>n+x.pcs,0),sqm:+lines.reduce((n,x)=>n+x.sqm,0).toFixed(2)};
}
const tundra=lot('K6136',[[1,5,285,185],[0,4,295,185],[0,2,298,187],[2,1,300,187],[0,9,298,187],[3,12,300,187],[4,12,300,187],[5,11,302,187],[0,1,300,187]]);
const roots=lot('K5080',[[1,10,295,180],[2,10,298,185],[3,4,300,190]]);
module.exports={tundra,roots,lot};
