importScripts('sizing.js?v=c92aefd88908','container-core.js?v=7a305ad84346','container-selection.js?v=43a295fbee49');

self.onmessage = ({ data }) => {
  const { base, lots, amounts, otherUse } = data;
  self.postMessage(self.LucraContainerSelection.preview(base,lots,amounts,otherUse));
};
