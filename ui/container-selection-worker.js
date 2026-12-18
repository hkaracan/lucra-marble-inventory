importScripts('container-core.js?v=inventory-planner-2','container-selection.js?v=1');

self.onmessage = ({ data }) => {
  const { base, lots, amounts } = data;
  self.postMessage(self.LucraContainerSelection.preview(base,lots,amounts));
};
