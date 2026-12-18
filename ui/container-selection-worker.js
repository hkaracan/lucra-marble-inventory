importScripts('container-core.js?v=floor-16','container-selection.js?v=1');

self.onmessage = ({ data }) => {
  const { base, lots, amounts } = data;
  self.postMessage(self.LucraContainerSelection.preview(base,lots,amounts));
};
